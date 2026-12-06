import { UI_STRINGS } from "@/lib/i18n";
import type { components } from "./openapi";

export type AnalyzeRequest = components["schemas"]["AnalyzeRequest"];
export type AnalyzeResponse = components["schemas"]["AnalyzeResponse"];
export type HealthResponse = components["schemas"]["HealthResponse"];
export type RedFlag = components["schemas"]["RedFlag"];
export type UrlAnalysis = components["schemas"]["UrlAnalysis"];
export type UrlFinding = components["schemas"]["UrlFinding"];
export type ScoreBreakdown = components["schemas"]["ScoreBreakdown"];
export type QuizItem = components["schemas"]["QuizItem"];

export type ApiErrorCode =
  | "validation"
  | "rate_limited"
  | "server"
  | "network"
  | "timeout"
  | "cancelled"
  | "blocked_url";

export class ApiClientError extends Error {
  readonly code: ApiErrorCode;
  readonly status?: number;

  constructor(code: ApiErrorCode, message: string, status?: number) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
  }
}

export interface RequestOptions {
  baseUrl?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}

const DEFAULT_TIMEOUT_MS = 30_000;

function isLocalHost(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1"
  );
}

function getApiBase(override?: string): string {
  const configured = (
    override ??
    process.env.NEXT_PUBLIC_API_BASE ??
    process.env.NEXT_PUBLIC_API_BASE_URL ??
    ""
  ).trim();

  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  const isDev = process.env.NODE_ENV !== "production";
  const isLocalBrowser =
    typeof window !== "undefined" && isLocalHost(window.location.hostname);

  if (isDev || isLocalBrowser) {
    return "http://localhost:8000";
  }

  throw new ApiClientError(
    "server",
    "Backend API URL (NEXT_PUBLIC_API_BASE) is not configured."
  );
}

async function requestJson<T>(
  path: string,
  init: RequestInit,
  options: RequestOptions = {}
): Promise<T> {
  const baseUrl = getApiBase(options.baseUrl);
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const fetchFn = options.fetchImpl ?? fetch;

  const controller = new AbortController();
  let timedOut = false;
  let cancelledByCaller = false;

  const onCallerAbort = () => {
    cancelledByCaller = true;
    controller.abort();
  };

  if (options.signal) {
    if (options.signal.aborted) {
      throw new ApiClientError("cancelled", UI_STRINGS.errors.cancelled);
    }
    options.signal.addEventListener("abort", onCallerAbort, { once: true });
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetchFn(`${baseUrl}${path}`, {
      ...init,
      signal: controller.signal,
    });

    if (!response.ok) {
      if (response.status === 422) {
        throw new ApiClientError("validation", UI_STRINGS.errors.validation, 422);
      }
      if (response.status === 429) {
        throw new ApiClientError("rate_limited", UI_STRINGS.errors.rateLimited, 429);
      }
      if (response.status >= 500) {
        throw new ApiClientError("server", UI_STRINGS.errors.server, response.status);
      }
      throw new ApiClientError("server", UI_STRINGS.errors.server, response.status);
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof ApiClientError) {
      throw err;
    }
    if (timedOut) {
      throw new ApiClientError("timeout", UI_STRINGS.errors.timeout);
    }
    if (cancelledByCaller || (err instanceof DOMException && err.name === "AbortError")) {
      throw new ApiClientError("cancelled", UI_STRINGS.errors.cancelled);
    }
    throw new ApiClientError("network", UI_STRINGS.errors.network);
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", onCallerAbort);
  }
}

export async function checkHealth(options?: RequestOptions): Promise<HealthResponse> {
  return requestJson<HealthResponse>(
    "/api/v1/health",
    { method: "GET" },
    { timeoutMs: 8_000, ...options }
  );
}

export type AnalyzeRequestInput = Pick<AnalyzeRequest, "content"> &
  Partial<Pick<AnalyzeRequest, "input_type" | "output_language" | "family_mode">>;

export async function analyzeContent(
  payload: AnalyzeRequestInput,
  options?: RequestOptions
): Promise<AnalyzeResponse> {
  const body: AnalyzeRequest = {
    input_type: payload.input_type ?? "text",
    content: payload.content,
    output_language: payload.output_language ?? "en",
    family_mode: payload.family_mode ?? false,
  };
  const data = await requestJson<AnalyzeResponse>(
    "/api/v1/analyze",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    options
  );

  const hasBlockedUrl = data.urls?.some((u) =>
    u.findings?.some((f) => f.signal_id === "ssrf_blocked")
  );
  if (hasBlockedUrl && payload.input_type === "url") {
    throw new ApiClientError("blocked_url", UI_STRINGS.errors.blockedUrl);
  }

  return data;
}

export async function getSamples(
  options?: RequestOptions
): Promise<Record<string, unknown>[]> {
  return requestJson<Record<string, unknown>[]>("/api/v1/samples", { method: "GET" }, options);
}
