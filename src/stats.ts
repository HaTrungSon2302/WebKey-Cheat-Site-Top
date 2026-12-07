export type StatEventType = "visit" | "link_start" | "key_issued";

export interface DailyStat {
  date: string; // YYYY-MM-DD (UTC+7)
  visits: number;
  linkStarts: number;
  keysIssued: number;
}

export interface ActivityEvent {
  id: string;
  type: StatEventType;
  timestamp: number;
  detail: string;
  ip?: string;
  game?: string;
  keyCode?: string;
}

export interface KeyStock {
  sophia: number;
  migul: number;
  lq: number;
}

export interface StockAnchor {
  stock: KeyStock;
  restockAdd: KeyStock;
  updatedAt: number;
}

export interface LiveKeyMetrics {
  stock: KeyStock;
  claimed: KeyStock;
  restockAdd: KeyStock;
  anchorUpdatedAt: number;
  nextRestockAt: number;
  cycleDurationMs: number;
}

export interface StatsData {
  totals: {
    visits: number;
    linkStarts: number;
    keysIssued: number;
  };
  stock: KeyStock;
  stockAnchor?: StockAnchor;
  daily: Record<string, DailyStat>;
  recent: ActivityEvent[];
  updatedAt: number;
}

export interface ManualStatsInput {
  totals: {
    visits: number;
    linkStarts: number;
    keysIssued: number;
  };
  stock?: KeyStock;
  restockAdd?: KeyStock;
  updateStockAnchor?: boolean;
  last7Days: DailyStat[];
  recent?: ActivityEvent[];
}

export interface StatsStore {
  getJson<T>(key: string): Promise<T | null>;
  putJson(key: string, value: unknown): Promise<void>;
}

export function createCloudflareKvStore(kv: KVNamespace): StatsStore {
  return {
    async getJson<T>(key: string): Promise<T | null> {
      return kv.get<T>(key, "json");
    },
    async putJson(key: string, value: unknown): Promise<void> {
      await kv.put(key, JSON.stringify(value));
    },
  };
}

export function createUpstashRedisStore(restUrl: string, restToken: string): StatsStore {
  const baseUrl = restUrl.replace(/\/+$/, "");
  return {
    async getJson<T>(key: string): Promise<T | null> {
      const res = await fetch(`${baseUrl}/get/${encodeURIComponent(key)}`, {
        headers: { Authorization: `Bearer ${restToken}` },
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { result?: string | null };
      if (!data.result) return null;
      try {
        return JSON.parse(data.result) as T;
      } catch {
        return null;
      }
    },
    async putJson(key: string, value: unknown): Promise<void> {
      await fetch(`${baseUrl}/set/${encodeURIComponent(key)}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${restToken}`,
          "Content-Type": "text/plain; charset=utf-8",
        },
        body: JSON.stringify(value),
      });
    },
  };
}

let memoryStatsCache: StatsData | null = null;

export function createMemoryStore(): StatsStore {
  return {
    async getJson<T>(): Promise<T | null> {
      if (!memoryStatsCache) {
        memoryStatsCache = buildSampleStats();
      }
      return memoryStatsCache as unknown as T;
    },
    async putJson(_key: string, value: unknown): Promise<void> {
      memoryStatsCache = value as StatsData;
    },
  };
}

const STATS_KEY = "webkey:stats:v1";
const CONFIG_KEY = "webkey:config:v1";
const MAX_RECENT_EVENTS = 25;
const MAX_DAILY_DAYS = 14;

interface AppConfigData {
  sitetopApiToken?: string;
  updatedAt?: number;
}

let memoryConfigCache: AppConfigData | null = null;

export async function getSavedSiteTopToken(store: StatsStore | undefined): Promise<string | null> {
  if (!store) return memoryConfigCache?.sitetopApiToken || null;
  try {
    const cfg = await store.getJson<AppConfigData>(CONFIG_KEY);
    if (cfg && typeof cfg.sitetopApiToken === "string" && cfg.sitetopApiToken.trim()) {
      return cfg.sitetopApiToken.trim();
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveSiteTopToken(
  store: StatsStore | undefined,
  token: string,
): Promise<void> {
  const clean = token.trim();
  const payload: AppConfigData = {
    sitetopApiToken: clean,
    updatedAt: Date.now(),
  };
  memoryConfigCache = payload;
  if (store) {
    await store.putJson(CONFIG_KEY, payload);
  }
}

export function maskSecretToken(token: string): string {
  const clean = token.trim();
  if (!clean) return "";
  if (clean.length <= 8) return "••••••••";
  return `${clean.slice(0, 4)}••••••••${clean.slice(-4)}`;
}

export function getVnDateKey(timestamp = Date.now()): string {
  const vnTime = new Date(timestamp + 7 * 3600 * 1000);
  return vnTime.toISOString().slice(0, 10);
}

function toNonNegInt(v: unknown): number {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export const STOCK_CYCLE_MS = 12 * 3600 * 1000; // 12 hours
export const MAX_KEY_STOCK = 299; // Strictly under 300
export const DEFAULT_STOCK_ANCHOR_MS = Date.UTC(2025, 0, 1, 5, 0, 0); // 2025-01-01 12:00:00 UTC+7

export const DEFAULT_STOCK: KeyStock = {
  sophia: 245,
  migul: 275,
  lq: 215,
};

export const DEFAULT_RESTOCK_ADD: KeyStock = {
  sophia: 210,
  migul: 240,
  lq: 185,
};

function clampStockCount(v: unknown, fallback: number): number {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(MAX_KEY_STOCK, n));
}

function clampRestockCount(v: unknown, fallback: number): number {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.max(1, Math.min(MAX_KEY_STOCK, n));
}

function hashUnit32(a: number, b: number, c: number): number {
  let h = 2166136261 >>> 0;
  h = Math.imul(h ^ (a >>> 0), 16777619);
  h = Math.imul(h ^ (b >>> 0), 16777619);
  h = Math.imul(h ^ (c >>> 0), 16777619);
  h ^= h >>> 16;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

function computeCycleTotalDrain(startStock: number, restockAdd: number, h: number): number {
  if (startStock <= 5) {
    return Math.max(0, startStock - 2);
  }
  const maxEnd = Math.max(4, Math.min(42, MAX_KEY_STOCK - restockAdd));
  const minEnd = Math.max(2, Math.min(12, maxEnd - 4));
  const minDrain = Math.max(1, startStock - maxEnd);
  const maxDrain = Math.max(minDrain, startStock - minEnd);
  const desired = Math.round(restockAdd * (0.92 + 0.16 * h));
  return Math.min(maxDrain, Math.max(minDrain, desired));
}

function simulateGameStockAt(
  gameSeed: number,
  initialStock: number,
  restockAdd: number,
  anchorMs: number,
  nowMs: number,
): { stock: number; claimed: number } {
  const elapsedMs = Math.max(0, nowMs - anchorMs);
  const currentCycle = Math.floor(elapsedMs / STOCK_CYCLE_MS);
  const offsetMs = elapsedMs % STOCK_CYCLE_MS;
  const simStart = Math.max(0, currentCycle - 2048);

  let cycleStartStock = clampStockCount(initialStock, 240);
  const safeRestock = clampRestockCount(restockAdd, 200);

  for (let c = simStart; c < currentCycle; c++) {
    const drain = computeCycleTotalDrain(cycleStartStock, safeRestock, hashUnit32(gameSeed, c, 1));
    const endStock = Math.max(0, cycleStartStock - drain);
    cycleStartStock = Math.min(MAX_KEY_STOCK, endStock + safeRestock);
  }

  const currentTotalDrain = computeCycleTotalDrain(
    cycleStartStock,
    safeRestock,
    hashUnit32(gameSeed, currentCycle, 1),
  );

  let drainedSoFar = 0;
  if (currentTotalDrain > 0 && offsetMs > 0) {
    const slotMs = STOCK_CYCLE_MS / currentTotalDrain;
    const slot = Math.min(currentTotalDrain - 1, Math.floor(offsetMs / slotMs));
    const dropAtMs = (slot + 0.12 + 0.76 * hashUnit32(gameSeed, currentCycle, 100 + slot)) * slotMs;
    drainedSoFar = offsetMs >= dropAtMs ? slot + 1 : slot;
  }

  const stock = Math.max(0, cycleStartStock - drainedSoFar);
  const baseClaimed = 14 + Math.floor(hashUnit32(gameSeed, currentCycle, 2) * 18);
  const claimed = baseClaimed + (cycleStartStock - stock);
  return { stock, claimed };
}

export function normalizeStockAnchor(anchor?: Partial<StockAnchor> | null): StockAnchor {
  const updatedAt =
    anchor && Number.isFinite(Number(anchor.updatedAt)) && Number(anchor.updatedAt) > 0
      ? Math.floor(Number(anchor.updatedAt))
      : DEFAULT_STOCK_ANCHOR_MS;

  return {
    stock: {
      sophia: clampStockCount(anchor?.stock?.sophia, DEFAULT_STOCK.sophia),
      migul: clampStockCount(anchor?.stock?.migul, DEFAULT_STOCK.migul),
      lq: clampStockCount(anchor?.stock?.lq, DEFAULT_STOCK.lq),
    },
    restockAdd: {
      sophia: clampRestockCount(anchor?.restockAdd?.sophia, DEFAULT_RESTOCK_ADD.sophia),
      migul: clampRestockCount(anchor?.restockAdd?.migul, DEFAULT_RESTOCK_ADD.migul),
      lq: clampRestockCount(anchor?.restockAdd?.lq, DEFAULT_RESTOCK_ADD.lq),
    },
    updatedAt,
  };
}

export function computeLiveKeyMetrics(
  nowMs = Date.now(),
  rawAnchor?: Partial<StockAnchor> | null,
): LiveKeyMetrics {
  const anchor = normalizeStockAnchor(rawAnchor);
  const effectiveAnchorMs = anchor.updatedAt <= nowMs ? anchor.updatedAt : DEFAULT_STOCK_ANCHOR_MS;
  const elapsedMs = Math.max(0, nowMs - effectiveAnchorMs);
  const currentCycle = Math.floor(elapsedMs / STOCK_CYCLE_MS);
  const nextRestockAt = effectiveAnchorMs + (currentCycle + 1) * STOCK_CYCLE_MS;

  const sophia = simulateGameStockAt(
    101,
    anchor.stock.sophia,
    anchor.restockAdd.sophia,
    effectiveAnchorMs,
    nowMs,
  );
  const migul = simulateGameStockAt(
    202,
    anchor.stock.migul,
    anchor.restockAdd.migul,
    effectiveAnchorMs,
    nowMs,
  );
  const lq = simulateGameStockAt(303, anchor.stock.lq, anchor.restockAdd.lq, effectiveAnchorMs, nowMs);

  return {
    stock: {
      sophia: sophia.stock,
      migul: migul.stock,
      lq: lq.stock,
    },
    claimed: {
      sophia: sophia.claimed,
      migul: migul.claimed,
      lq: lq.claimed,
    },
    restockAdd: anchor.restockAdd,
    anchorUpdatedAt: effectiveAnchorMs,
    nextRestockAt,
    cycleDurationMs: STOCK_CYCLE_MS,
  };
}

export function createEmptyStats(): StatsData {
  const live = computeLiveKeyMetrics();
  return {
    totals: {
      visits: 0,
      linkStarts: 0,
      keysIssued: 0,
    },
    stock: live.stock,
    daily: {},
    recent: [],
    updatedAt: Date.now(),
  };
}

export async function getStats(store: StatsStore | undefined): Promise<StatsData> {
  if (!store) return buildSampleStats();
  try {
    const raw = await store.getJson<StatsData>(STATS_KEY);
    if (!raw || !raw.totals) return buildSampleStats();
    const normalizedAnchor = raw.stockAnchor ? normalizeStockAnchor(raw.stockAnchor) : undefined;
    const live = computeLiveKeyMetrics(Date.now(), normalizedAnchor);
    return {
      totals: {
        visits: toNonNegInt(raw.totals.visits),
        linkStarts: toNonNegInt(raw.totals.linkStarts),
        keysIssued: toNonNegInt(raw.totals.keysIssued),
      },
      stock: live.stock,
      stockAnchor: normalizedAnchor,
      daily: raw.daily && typeof raw.daily === "object" ? raw.daily : {},
      recent: Array.isArray(raw.recent) ? raw.recent : [],
      updatedAt: Number(raw.updatedAt) || Date.now(),
    };
  } catch {
    return buildSampleStats();
  }
}

export async function saveStats(store: StatsStore | undefined, data: StatsData): Promise<StatsData> {
  const sortedDates = Object.keys(data.daily).sort();
  if (sortedDates.length > MAX_DAILY_DAYS) {
    for (const oldDate of sortedDates.slice(0, sortedDates.length - MAX_DAILY_DAYS)) {
      delete data.daily[oldDate];
    }
  }
  data.recent = data.recent.slice(0, MAX_RECENT_EVENTS);
  data.updatedAt = Date.now();
  if (store) {
    await store.putJson(STATS_KEY, data);
  }
  return data;
}

export async function updateManualStats(
  store: StatsStore | undefined,
  input: ManualStatsInput,
): Promise<StatsData> {
  const current = await getStats(store);
  const nextDaily: Record<string, DailyStat> = {};

  if (Array.isArray(input.last7Days)) {
    for (const item of input.last7Days) {
      if (!item || typeof item.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(item.date)) {
        continue;
      }
      nextDaily[item.date] = {
        date: item.date,
        visits: toNonNegInt(item.visits),
        linkStarts: toNonNegInt(item.linkStarts),
        keysIssued: toNonNegInt(item.keysIssued),
      };
    }
  }

  let nextRecent = current.recent;
  if (Array.isArray(input.recent)) {
    nextRecent = input.recent
      .filter(
        (ev) =>
          ev &&
          (ev.type === "visit" || ev.type === "link_start" || ev.type === "key_issued") &&
          typeof ev.detail === "string" &&
          ev.detail.trim().length > 0,
      )
      .map((ev) => ({
        id: typeof ev.id === "string" && ev.id ? ev.id : crypto.randomUUID(),
        type: ev.type,
        timestamp: Number(ev.timestamp) || Date.now(),
        detail: ev.detail.trim().slice(0, 140),
        ip: typeof ev.ip === "string" && ev.ip.trim() ? ev.ip.trim().slice(0, 45) : undefined,
        game: typeof ev.game === "string" && ev.game.trim() ? ev.game.trim().slice(0, 40) : undefined,
        keyCode:
          typeof ev.keyCode === "string" && ev.keyCode.trim()
            ? ev.keyCode.trim().slice(0, 60)
            : undefined,
      }))
      .slice(0, MAX_RECENT_EVENTS);
  }

  let nextAnchor = current.stockAnchor;
  if (input.updateStockAnchor === true || (input.updateStockAnchor === undefined && Boolean(input.stock))) {
    const prevRestock = current.stockAnchor?.restockAdd ?? DEFAULT_RESTOCK_ADD;
    nextAnchor = normalizeStockAnchor({
      stock: input.stock
        ? {
            sophia: clampStockCount(input.stock.sophia, current.stock.sophia),
            migul: clampStockCount(input.stock.migul, current.stock.migul),
            lq: clampStockCount(input.stock.lq, current.stock.lq),
          }
        : current.stock,
      restockAdd: input.restockAdd
        ? {
            sophia: clampRestockCount(input.restockAdd.sophia, prevRestock.sophia),
            migul: clampRestockCount(input.restockAdd.migul, prevRestock.migul),
            lq: clampRestockCount(input.restockAdd.lq, prevRestock.lq),
          }
        : prevRestock,
      updatedAt: Date.now(),
    });
  }

  const live = computeLiveKeyMetrics(Date.now(), nextAnchor);

  const next: StatsData = {
    totals: {
      visits: toNonNegInt(input.totals?.visits),
      linkStarts: toNonNegInt(input.totals?.linkStarts),
      keysIssued: toNonNegInt(input.totals?.keysIssued),
    },
    stock: live.stock,
    stockAnchor: nextAnchor,
    daily: nextDaily,
    recent: nextRecent,
    updatedAt: Date.now(),
  };

  return saveStats(store, next);
}

export function buildSampleStats(): StatsData {
  const stats = createEmptyStats();
  const now = Date.now();

  const sampleDays = [
    { visits: 142, linkStarts: 89, keysIssued: 64 },
    { visits: 186, linkStarts: 118, keysIssued: 87 },
    { visits: 165, linkStarts: 102, keysIssued: 76 },
    { visits: 234, linkStarts: 158, keysIssued: 119 },
    { visits: 278, linkStarts: 190, keysIssued: 148 },
    { visits: 312, linkStarts: 215, keysIssued: 171 },
    { visits: 249, linkStarts: 174, keysIssued: 136 },
  ];

  for (let i = 0; i < sampleDays.length; i++) {
    const dayOffset = sampleDays.length - 1 - i;
    const dateKey = getVnDateKey(now - dayOffset * 24 * 3600 * 1000);
    const d = sampleDays[i];
    stats.daily[dateKey] = {
      date: dateKey,
      visits: d.visits,
      linkStarts: d.linkStarts,
      keysIssued: d.keysIssued,
    };
    stats.totals.visits += d.visits;
    stats.totals.linkStarts += d.linkStarts;
    stats.totals.keysIssued += d.keysIssued;
  }

  stats.recent = [
    {
      id: crypto.randomUUID(),
      type: "key_issued",
      timestamp: now - 35_000,
      ip: "113.161.74.128",
      game: "MiGul FF",
      keyCode: "AHFKSMCJSJ",
      detail: "113.161.74.128 lấy Key MiGul FF: AHFKSMCJSJ",
    },
    {
      id: crypto.randomUUID(),
      type: "key_issued",
      timestamp: now - 95_000,
      ip: "14.232.189.45",
      game: "Sophia Cheat",
      keyCode: "Sophia-Key-HSNCKANIJJS",
      detail: "14.232.189.45 lấy Key Sophia Cheat: Sophia-Key-HSNCKANIJJS",
    },
    {
      id: crypto.randomUUID(),
      type: "key_issued",
      timestamp: now - 170_000,
      ip: "171.244.62.19",
      game: "LQ Chấp Tố",
      keyCode: "ChapTo-csso23kcnsca",
      detail: "171.244.62.19 lấy Key LQ Chấp Tố: ChapTo-csso23kcnsca",
    },
    {
      id: crypto.randomUUID(),
      type: "key_issued",
      timestamp: now - 260_000,
      ip: "27.72.104.88",
      game: "MiGul FF",
      keyCode: "KMPQWRXTVN",
      detail: "27.72.104.88 lấy Key MiGul FF: KMPQWRXTVN",
    },
    {
      id: crypto.randomUUID(),
      type: "key_issued",
      timestamp: now - 380_000,
      ip: "42.114.203.51",
      game: "Sophia Cheat",
      keyCode: "Sophia-Key-KLPQMXZRTWV",
      detail: "42.114.203.51 lấy Key Sophia Cheat: Sophia-Key-KLPQMXZRTWV",
    },
    {
      id: crypto.randomUUID(),
      type: "key_issued",
      timestamp: now - 510_000,
      ip: "115.79.38.164",
      game: "LQ Chấp Tố",
      keyCode: "ChapTo-9xk2m7pq4vna",
      detail: "115.79.38.164 lấy Key LQ Chấp Tố: ChapTo-9xk2m7pq4vna",
    },
    {
      id: crypto.randomUUID(),
      type: "key_issued",
      timestamp: now - 690_000,
      ip: "118.70.145.92",
      game: "MiGul FF",
      keyCode: "BZXCVNLKJH",
      detail: "118.70.145.92 lấy Key MiGul FF: BZXCVNLKJH",
    },
    {
      id: crypto.randomUUID(),
      type: "key_issued",
      timestamp: now - 860_000,
      ip: "125.235.211.37",
      game: "Sophia Cheat",
      keyCode: "Sophia-Key-VNBDHJKQWPL",
      detail: "125.235.211.37 lấy Key Sophia Cheat: Sophia-Key-VNBDHJKQWPL",
    },
    {
      id: crypto.randomUUID(),
      type: "key_issued",
      timestamp: now - 1_040_000,
      ip: "103.199.18.64",
      game: "LQ Chấp Tố",
      keyCode: "ChapTo-m8v4k2js9qwe",
      detail: "103.199.18.64 lấy Key LQ Chấp Tố: ChapTo-m8v4k2js9qwe",
    },
    {
      id: crypto.randomUUID(),
      type: "key_issued",
      timestamp: now - 1_290_000,
      ip: "116.108.92.143",
      game: "MiGul FF",
      keyCode: "QWRTYPLMNB",
      detail: "116.108.92.143 lấy Key MiGul FF: QWRTYPLMNB",
    },
  ];

  return stats;
}

export async function seedSampleStats(store: StatsStore | undefined): Promise<StatsData> {
  return saveStats(store, buildSampleStats());
}

export async function resetStats(store: StatsStore | undefined): Promise<StatsData> {
  return saveStats(store, createEmptyStats());
}

export function getLast7DaysSeries(stats: StatsData): DailyStat[] {
  const now = Date.now();
  const series: DailyStat[] = [];
  for (let i = 6; i >= 0; i--) {
    const dateKey = getVnDateKey(now - i * 24 * 3600 * 1000);
    series.push(
      stats.daily[dateKey] ?? {
        date: dateKey,
        visits: 0,
        linkStarts: 0,
        keysIssued: 0,
      },
    );
  }
  return series;
}
