import { AppEnv, handleRequest } from "../src/index";

declare const process: {
  env: Record<string, string | undefined>;
};

function getVercelEnv(): AppEnv {
  return {
    SITE_NAME: process.env.SITE_NAME,
    KEY_DURATION_HOURS: process.env.KEY_DURATION_HOURS,
    MIN_BYPASS_SECONDS: process.env.MIN_BYPASS_SECONDS,
    PUBLIC_BASE_URL: process.env.PUBLIC_BASE_URL,
    HIDDEN_ADMIN_PATH: process.env.HIDDEN_ADMIN_PATH,
    SITETOP_API_TOKEN: process.env.SITETOP_API_TOKEN,
    SIGNING_SECRET: process.env.SIGNING_SECRET,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    KV_REST_API_URL: process.env.KV_REST_API_URL,
    KV_REST_API_TOKEN: process.env.KV_REST_API_TOKEN,
    UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
  };
}

export async function GET(request: Request): Promise<Response> {
  return handleRequest(request, getVercelEnv());
}

export async function POST(request: Request): Promise<Response> {
  return handleRequest(request, getVercelEnv());
}

export async function HEAD(request: Request): Promise<Response> {
  return handleRequest(request, getVercelEnv());
}

export async function OPTIONS(request: Request): Promise<Response> {
  return handleRequest(request, getVercelEnv());
}
