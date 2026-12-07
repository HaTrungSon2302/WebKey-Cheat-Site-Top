import { renderAdminLoginPage } from "./admin-login-ui";
import { renderAdminPage } from "./admin-ui";
import {
  GameKeyId,
  generateGameKeyByType,
  generateSessionId,
  parseCookies,
  serializeCookie,
  signPayload,
  timingSafeStringEqual,
  verifyPayload,
} from "./crypto";
import { renderHiddenAdminPage } from "./hidden-admin-ui";
import { createSiteTopLink } from "./sitetop";
import {
  createCloudflareKvStore,
  createMemoryStore,
  createUpstashRedisStore,
  getLast7DaysSeries,
  getSavedSiteTopToken,
  getStats,
  ManualStatsInput,
  maskSecretToken,
  resetStats,
  saveSiteTopToken,
  seedSampleStats,
  StatsStore,
  updateManualStats,
} from "./stats";
import { ActiveKeyView, renderHomePage } from "./ui";

const SESSION_COOKIE = "gk_sid";
const ACTIVE_KEY_COOKIE = "gk_active_key";
const ADMIN_AUTH_COOKIE = "gk_admin_auth";
const CLAIM_TTL_SECONDS = 15 * 60; // 15 minutes
const ADMIN_SESSION_TTL_SECONDS = 12 * 3600; // 12 hours

interface AdminAuthCookiePayload {
  role: "admin";
  exp: number;
}

interface ClaimTokenPayload {
  sid: string;
  gameId: GameKeyId;
  tool?: boolean;
  iat: number;
  exp: number;
}

interface SessionCookiePayload {
  sid: string;
}

interface ActiveKeyCookiePayload {
  key: string;
  gameName?: string;
  createdAt: number;
  expiresAt: number;
}

const GAME_LABELS: Record<GameKeyId, string> = {
  sophia: "SophiaCheat",
  migul: "Key MiGul 1Day",
  lq: "Key Liên Quân Chấp Tố",
};

function normalizeGameId(value: unknown): GameKeyId {
  if (value === "sophia" || value === "migul" || value === "lq") {
    return value;
  }
  return "sophia";
}

function getPositiveNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function isHttpsRequest(request: Request): boolean {
  const url = new URL(request.url);
  return url.protocol === "https:";
}

function jsonResponse(body: unknown, status = 200, extraHeaders?: HeadersInit): Response {
  const headers = new Headers(extraHeaders);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  return new Response(JSON.stringify(body), { status, headers });
}

function redirectResponse(location: string, cookies: string[] = []): Response {
  const headers = new Headers({
    Location: location,
    "Cache-Control": "no-store",
  });
  for (const cookie of cookies) {
    headers.append("Set-Cookie", cookie);
  }
  return new Response(null, { status: 302, headers });
}

async function readActiveKey(request: Request, secret: string): Promise<ActiveKeyView | null> {
  if (!secret) return null;
  const cookies = parseCookies(request.headers.get("Cookie"));
  const raw = cookies[ACTIVE_KEY_COOKIE];
  if (!raw) return null;

  const payload = await verifyPayload<ActiveKeyCookiePayload>(raw, secret);
  if (!payload || typeof payload.key !== "string" || typeof payload.expiresAt !== "number") {
    return null;
  }

  if (Date.now() >= payload.expiresAt) {
    return null;
  }

  return {
    key: payload.key,
    gameName: payload.gameName,
    createdAt: payload.createdAt,
    expiresAt: payload.expiresAt,
  };
}

async function isAdminAuthenticated(request: Request, secret: string): Promise<boolean> {
  if (!secret) return false;
  const cookies = parseCookies(request.headers.get("Cookie"));
  const raw = cookies[ADMIN_AUTH_COOKIE];
  if (!raw) return false;

  const payload = await verifyPayload<AdminAuthCookiePayload>(raw, secret);
  if (!payload || payload.role !== "admin" || typeof payload.exp !== "number") {
    return false;
  }
  return Date.now() < payload.exp;
}

export interface AppEnv {
  SITE_NAME?: string;
  KEY_DURATION_HOURS?: string;
  MIN_BYPASS_SECONDS?: string;
  PUBLIC_BASE_URL?: string;
  HIDDEN_ADMIN_PATH?: string;
  SITETOP_API_TOKEN?: string;
  SIGNING_SECRET?: string;
  ADMIN_PASSWORD?: string;
  STATS_KV?: KVNamespace;
  KV_REST_API_URL?: string;
  KV_REST_API_TOKEN?: string;
  UPSTASH_REDIS_REST_URL?: string;
  UPSTASH_REDIS_REST_TOKEN?: string;
}

function resolveStatsStore(env: AppEnv): StatsStore {
  if (env.STATS_KV) {
    return createCloudflareKvStore(env.STATS_KV);
  }
  const redisUrl = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
  const redisToken = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
  if (redisUrl && redisToken) {
    return createUpstashRedisStore(redisUrl, redisToken);
  }
  return createMemoryStore();
}

export async function handleRequest(request: Request, env: AppEnv): Promise<Response> {
  try {
    const url = new URL(request.url);
    const { pathname } = url;
    const secure = isHttpsRequest(request);
    const statsStore = resolveStatsStore(env);

      const siteName = env.SITE_NAME || "Get Key Game";
      const durationHours = getPositiveNumber(env.KEY_DURATION_HOURS, 24) || 24;
      const minBypassSeconds = getPositiveNumber(env.MIN_BYPASS_SECONDS, 5);
      const hiddenAdminPath = (env.HIDDEN_ADMIN_PATH || "/quantri-an").trim() || "/quantri-an";
      const signingSecret = env.SIGNING_SECRET || "";
      const sitetopToken = env.SITETOP_API_TOKEN || "";

      // Health check
      if (pathname === "/health" && request.method === "GET") {
        return jsonResponse({ ok: true });
      }

      // External Tool API: GET/POST /api/create
      if (pathname === "/api/create") {
        const corsHeaders: Record<string, string> = {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization",
        };

        if (request.method === "OPTIONS") {
          return new Response(null, { status: 204, headers: corsHeaders });
        }

        if (request.method !== "GET" && request.method !== "POST") {
          return jsonResponse({ status: "error", ok: false, message: "Method Not Allowed" }, 405, corsHeaders);
        }

        const savedToken = await getSavedSiteTopToken(statsStore);
        const activeSiteTopToken = savedToken || sitetopToken;
        if (!activeSiteTopToken) {
          return jsonResponse(
            { status: "error", ok: false, message: "Chưa cấu hình API Token SiteTop." },
            500,
            corsHeaders,
          );
        }

        let customUrl =
          url.searchParams.get("url") ||
          url.searchParams.get("target") ||
          url.searchParams.get("link") ||
          url.searchParams.get("destination") ||
          "";
        let requestedGame: unknown = url.searchParams.get("game") || url.searchParams.get("gameId");
        let format = (url.searchParams.get("format") || "json").toLowerCase();

        if (request.method === "POST") {
          const contentType = (request.headers.get("Content-Type") || "").toLowerCase();
          try {
            if (contentType.includes("application/json")) {
              const body = (await request.json()) as Record<string, unknown>;
              const bodyUrl = body.url ?? body.target ?? body.link ?? body.destination;
              if (typeof bodyUrl === "string" && bodyUrl.trim()) customUrl = bodyUrl.trim();
              if (body.game !== undefined || body.gameId !== undefined) {
                requestedGame = body.game ?? body.gameId;
              }
              if (typeof body.format === "string") format = body.format.toLowerCase();
            } else if (contentType.includes("application/x-www-form-urlencoded")) {
              const formText = await request.text();
              const params = new URLSearchParams(formText);
              const formUrl =
                params.get("url") || params.get("target") || params.get("link") || params.get("destination");
              if (formUrl) customUrl = formUrl.trim();
              const formGame = params.get("game") || params.get("gameId");
              if (formGame) requestedGame = formGame;
              const formFmt = params.get("format");
              if (formFmt) format = formFmt.toLowerCase();
            }
          } catch {
            // Ignore malformed optional body and fall back to query/defaults
          }
        }

        let targetUrl = customUrl.trim();
        if (targetUrl) {
          try {
            const parsed = new URL(targetUrl);
            if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
              return jsonResponse(
                { status: "error", ok: false, message: "URL đích phải bắt đầu bằng http:// hoặc https://" },
                400,
                corsHeaders,
              );
            }
          } catch {
            return jsonResponse(
              { status: "error", ok: false, message: "URL đích không hợp lệ." },
              400,
              corsHeaders,
            );
          }
        } else {
          if (!signingSecret) {
            return jsonResponse(
              { status: "error", ok: false, message: "Chưa cấu hình SIGNING_SECRET trên server." },
              500,
              corsHeaders,
            );
          }
          const gameId = normalizeGameId(requestedGame);
          const now = Date.now();
          const claimToken = await signPayload<ClaimTokenPayload>(
            {
              sid: generateSessionId(),
              gameId,
              tool: true,
              iat: now,
              exp: now + CLAIM_TTL_SECONDS * 1000,
            },
            signingSecret,
          );
          const baseUrl = (env.PUBLIC_BASE_URL || "").trim().replace(/\/+$/, "") || url.origin;
          targetUrl = `${baseUrl}/claim?t=${encodeURIComponent(claimToken)}`;
        }

        const siteTopResult = await createSiteTopLink(targetUrl, activeSiteTopToken);
        if (!siteTopResult.ok) {
          return jsonResponse(
            { status: "error", ok: false, message: siteTopResult.message },
            502,
            corsHeaders,
          );
        }

        if (format === "text" || format === "txt") {
          return new Response(siteTopResult.shortenedUrl, {
            status: 200,
            headers: {
              ...corsHeaders,
              "Content-Type": "text/plain; charset=utf-8",
              "Cache-Control": "no-store",
            },
          });
        }

        return jsonResponse(
          {
            status: "success",
            ok: true,
            url: siteTopResult.shortenedUrl,
            shortUrl: siteTopResult.shortenedUrl,
            shortenedUrl: siteTopResult.shortenedUrl,
            link: siteTopResult.shortenedUrl,
            targetUrl,
          },
          200,
          corsHeaders,
        );
      }

      // Preview destination key screen (localhost or authenticated Admin only)
      if (pathname === "/preview-key" && request.method === "GET") {
        const isLocal = url.hostname === "localhost" || url.hostname === "127.0.0.1";
        const authed = isLocal || (await isAdminAuthenticated(request, signingSecret));
        if (!authed) {
          return new Response("Not Found", { status: 404 });
        }

        const gameId = normalizeGameId(url.searchParams.get("game"));
        const gameName = GAME_LABELS[gameId];
        const key = generateGameKeyByType(gameId);
        const now = Date.now();
        const stats = await getStats(statsStore);

        const html = renderHomePage({
          siteName,
          durationHours,
          activeKey: {
            key,
            gameName,
            createdAt: now,
            expiresAt: now + Math.round(durationHours * 3600) * 1000,
          },
          stock: stats.stock,
          stockAnchor: stats.stockAnchor,
          errorCode: null,
          justClaimed: true,
        });

        return new Response(html, {
          status: 200,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
          },
        });
      }

      // Home page (fixed stats mode: does not auto-modify stats)
      if ((pathname === "/" || pathname === "/api/index") && request.method === "GET") {
        const [activeKey, stats] = await Promise.all([
          readActiveKey(request, signingSecret),
          getStats(statsStore),
        ]);
        const errorCode = url.searchParams.get("err");
        const justClaimed = url.searchParams.get("claimed") === "1";

        const html = renderHomePage({
          siteName,
          durationHours,
          activeKey,
          stock: stats.stock,
          stockAnchor: stats.stockAnchor,
          errorCode,
          justClaimed,
        });

        return new Response(html, {
          status: 200,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options": "DENY",
            "Referrer-Policy": "no-referrer",
          },
        });
      }

      // Admin login / logout APIs
      if (pathname === "/api/admin/login" && request.method === "POST") {
        const expectedPassword = env.ADMIN_PASSWORD || "";
        if (!expectedPassword || !signingSecret) {
          return jsonResponse(
            { ok: false, message: "Chưa cấu hình ADMIN_PASSWORD hoặc SIGNING_SECRET trên server." },
            500,
          );
        }

        let inputPassword = "";
        try {
          const body = (await request.json()) as { password?: unknown };
          inputPassword = typeof body?.password === "string" ? body.password : "";
        } catch {
          inputPassword = "";
        }

        if (!inputPassword) {
          return jsonResponse({ ok: false, message: "Vui lòng nhập mật khẩu." }, 400);
        }

        const matched = await timingSafeStringEqual(inputPassword, expectedPassword);
        if (!matched) {
          return jsonResponse({ ok: false, message: "Mật khẩu không chính xác." }, 401);
        }

        const authCookieValue = await signPayload<AdminAuthCookiePayload>(
          { role: "admin", exp: Date.now() + ADMIN_SESSION_TTL_SECONDS * 1000 },
          signingSecret,
        );

        const headers = new Headers();
        headers.append(
          "Set-Cookie",
          serializeCookie(ADMIN_AUTH_COOKIE, authCookieValue, {
            maxAge: ADMIN_SESSION_TTL_SECONDS,
            httpOnly: true,
            secure,
            sameSite: "Lax",
          }),
        );

        return jsonResponse({ ok: true }, 200, headers);
      }

      if (pathname === "/api/admin/logout" && request.method === "POST") {
        const headers = new Headers();
        headers.append(
          "Set-Cookie",
          serializeCookie(ADMIN_AUTH_COOKIE, "", {
            maxAge: 0,
            httpOnly: true,
            secure,
            sameSite: "Lax",
          }),
        );
        return jsonResponse({ ok: true }, 200, headers);
      }

      // Admin Statistics Dashboard (protected by password)
      if (pathname === "/admin" && request.method === "GET") {
        const authed = await isAdminAuthenticated(request, signingSecret);
        if (!authed) {
          const loginHtml = renderAdminLoginPage({ siteName, redirectTo: "/admin" });
          return new Response(loginHtml, {
            status: 200,
            headers: {
              "Content-Type": "text/html; charset=utf-8",
              "Cache-Control": "no-store",
              "X-Content-Type-Options": "nosniff",
              "X-Frame-Options": "DENY",
            },
          });
        }

        const [stats, savedToken] = await Promise.all([
          getStats(statsStore),
          getSavedSiteTopToken(statsStore),
        ]);
        const effectiveToken = savedToken || sitetopToken;
        const sitetopTokenSource = savedToken ? "admin" : sitetopToken ? "env" : "none";
        const last7Days = getLast7DaysSeries(stats);
        const html = renderAdminPage({
          siteName,
          stats,
          last7Days,
          sitetopTokenMasked: maskSecretToken(effectiveToken),
          sitetopTokenSource,
        });

        return new Response(html, {
          status: 200,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options": "DENY",
          },
        });
      }

      if (pathname === "/api/admin/sitetop-token" && request.method === "POST") {
        if (!(await isAdminAuthenticated(request, signingSecret))) {
          return jsonResponse({ ok: false, message: "Chưa đăng nhập Admin." }, 401);
        }
        let newToken = "";
        try {
          const body = (await request.json()) as { token?: unknown };
          newToken = typeof body?.token === "string" ? body.token.trim() : "";
        } catch {
          newToken = "";
        }
        if (newToken.length < 8) {
          return jsonResponse({ ok: false, message: "API Token không hợp lệ (quá ngắn)." }, 400);
        }
        await saveSiteTopToken(statsStore, newToken);
        return jsonResponse({
          ok: true,
          maskedToken: maskSecretToken(newToken),
          source: "admin",
        });
      }

      if (pathname === "/api/admin/sitetop-test" && request.method === "POST") {
        if (!(await isAdminAuthenticated(request, signingSecret))) {
          return jsonResponse({ ok: false, message: "Chưa đăng nhập Admin." }, 401);
        }
        const savedToken = await getSavedSiteTopToken(statsStore);
        const effectiveToken = savedToken || sitetopToken;
        if (!effectiveToken) {
          return jsonResponse({ ok: false, message: "Chưa cấu hình API Token SiteTop." }, 400);
        }
        const testTarget = `${(env.PUBLIC_BASE_URL || "").trim().replace(/\/+$/, "") || url.origin}/`;
        const res = await createSiteTopLink(testTarget, effectiveToken);
        if (!res.ok) {
          return jsonResponse({ ok: false, message: res.message }, 502);
        }
        return jsonResponse({ ok: true, shortUrl: res.shortenedUrl });
      }

      if (pathname === "/api/admin/stats" && request.method === "GET") {
        if (!(await isAdminAuthenticated(request, signingSecret))) {
          return jsonResponse({ ok: false, message: "Chưa đăng nhập Admin." }, 401);
        }
        const stats = await getStats(statsStore);
        return jsonResponse({ ok: true, stats, last7Days: getLast7DaysSeries(stats) });
      }

      // Hidden Admin Panel for manually editing fixed statistics (protected by password)
      if (pathname === hiddenAdminPath && request.method === "GET") {
        const authed = await isAdminAuthenticated(request, signingSecret);
        if (!authed) {
          const loginHtml = renderAdminLoginPage({ siteName, redirectTo: hiddenAdminPath });
          return new Response(loginHtml, {
            status: 200,
            headers: {
              "Content-Type": "text/html; charset=utf-8",
              "Cache-Control": "no-store",
              "X-Content-Type-Options": "nosniff",
              "X-Frame-Options": "DENY",
              "X-Robots-Tag": "noindex, nofollow",
            },
          });
        }

        const stats = await getStats(statsStore);
        const last7Days = getLast7DaysSeries(stats);
        const html = renderHiddenAdminPage({ siteName, stats, last7Days });

        return new Response(html, {
          status: 200,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options": "DENY",
            "X-Robots-Tag": "noindex, nofollow",
          },
        });
      }

      if (pathname === "/api/admin-hidden/save" && request.method === "POST") {
        if (!(await isAdminAuthenticated(request, signingSecret))) {
          return jsonResponse({ ok: false, message: "Chưa đăng nhập Admin." }, 401);
        }
        const body = (await request.json()) as ManualStatsInput;
        const stats = await updateManualStats(statsStore, body);
        return jsonResponse({ ok: true, stats, last7Days: getLast7DaysSeries(stats) });
      }

      if (pathname === "/api/admin-hidden/seed" && request.method === "POST") {
        if (!(await isAdminAuthenticated(request, signingSecret))) {
          return jsonResponse({ ok: false, message: "Chưa đăng nhập Admin." }, 401);
        }
        const stats = await seedSampleStats(statsStore);
        return jsonResponse({ ok: true, stats, last7Days: getLast7DaysSeries(stats) });
      }

      if (pathname === "/api/admin-hidden/reset" && request.method === "POST") {
        if (!(await isAdminAuthenticated(request, signingSecret))) {
          return jsonResponse({ ok: false, message: "Chưa đăng nhập Admin." }, 401);
        }
        const stats = await resetStats(statsStore);
        return jsonResponse({ ok: true, stats, last7Days: getLast7DaysSeries(stats) });
      }

      // Start link-shortening flow
      if (pathname === "/api/start" && request.method === "POST") {
        const savedToken = await getSavedSiteTopToken(statsStore);
        const activeSiteTopToken = savedToken || sitetopToken;
        if (!activeSiteTopToken || !signingSecret) {
          return jsonResponse(
            {
              ok: false,
              message: "Chưa cấu hình SITETOP_API_TOKEN hoặc SIGNING_SECRET trên server.",
            },
            500,
          );
        }

        let requestedGameId: unknown = "sophia";
        try {
          const body = (await request.json()) as { gameId?: unknown };
          requestedGameId = body?.gameId;
        } catch {
          // Allow empty POST body (defaults to sophia)
        }
        const gameId = normalizeGameId(requestedGameId);

        const sid = generateSessionId();
        const now = Date.now();
        const claimPayload: ClaimTokenPayload = {
          sid,
          gameId,
          iat: now,
          exp: now + CLAIM_TTL_SECONDS * 1000,
        };

        const [claimToken, sessionCookieValue] = await Promise.all([
          signPayload(claimPayload, signingSecret),
          signPayload<SessionCookiePayload>({ sid }, signingSecret),
        ]);

        const baseUrl = (env.PUBLIC_BASE_URL || "").trim().replace(/\/+$/, "") || url.origin;
        const callbackUrl = `${baseUrl}/claim?t=${encodeURIComponent(claimToken)}`;

        const siteTopResult = await createSiteTopLink(callbackUrl, activeSiteTopToken);
        if (!siteTopResult.ok) {
          return jsonResponse({ ok: false, message: siteTopResult.message }, 502);
        }

        const headers = new Headers();
        headers.append(
          "Set-Cookie",
          serializeCookie(SESSION_COOKIE, sessionCookieValue, {
            maxAge: CLAIM_TTL_SECONDS,
            httpOnly: true,
            secure,
            sameSite: "Lax",
          }),
        );

        return jsonResponse({ ok: true, shortUrl: siteTopResult.shortenedUrl }, 200, headers);
      }

      // Claim key after passing SiteTop link
      if (pathname === "/claim" && request.method === "GET") {
        if (!signingSecret) {
          return redirectResponse("/?err=config");
        }

        const token = url.searchParams.get("t");
        if (!token) {
          return redirectResponse("/?err=missing");
        }

        const claimPayload = await verifyPayload<ClaimTokenPayload>(token, signingSecret);
        if (!claimPayload || !claimPayload.sid || !claimPayload.iat || !claimPayload.exp) {
          return redirectResponse("/?err=invalid");
        }

        const now = Date.now();
        if (now > claimPayload.exp) {
          return redirectResponse("/?err=expired");
        }

        if (!claimPayload.tool) {
          const cookies = parseCookies(request.headers.get("Cookie"));
          const rawSession = cookies[SESSION_COOKIE];
          const sessionPayload = rawSession
            ? await verifyPayload<SessionCookiePayload>(rawSession, signingSecret)
            : null;

          if (!sessionPayload || sessionPayload.sid !== claimPayload.sid) {
            return redirectResponse("/?err=session");
          }
        }

        if (now - claimPayload.iat < minBypassSeconds * 1000) {
          return redirectResponse("/?err=too_fast");
        }

        const gameId = normalizeGameId(claimPayload.gameId);
        const gameName = GAME_LABELS[gameId];
        const key = generateGameKeyByType(gameId);
        const durationSeconds = Math.round(durationHours * 3600);
        const expiresAt = now + durationSeconds * 1000;

        const keyCookieValue = await signPayload<ActiveKeyCookiePayload>(
          { key, gameName, createdAt: now, expiresAt },
          signingSecret,
        );

        const clearSessionCookie = serializeCookie(SESSION_COOKIE, "", {
          maxAge: 0,
          httpOnly: true,
          secure,
          sameSite: "Lax",
        });

        const setKeyCookie = serializeCookie(ACTIVE_KEY_COOKIE, keyCookieValue, {
          maxAge: durationSeconds,
          httpOnly: true,
          secure,
          sameSite: "Lax",
        });

        return redirectResponse("/?claimed=1", [clearSessionCookie, setKeyCookie]);
      }

      // Clear active key cookie so user can get a new key
      if (pathname === "/api/reset" && request.method === "POST") {
        const headers = new Headers();
        headers.append(
          "Set-Cookie",
          serializeCookie(ACTIVE_KEY_COOKIE, "", {
            maxAge: 0,
            httpOnly: true,
            secure,
            sameSite: "Lax",
          }),
        );
        return jsonResponse({ ok: true }, 200, headers);
      }

      return new Response("Not Found", { status: 404 });
    } catch (err) {
      console.error("Worker error:", err);
      return jsonResponse({ ok: false, message: "Lỗi hệ thống nội bộ." }, 500);
    }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return handleRequest(request, env);
  },
} satisfies ExportedHandler<Env>;
