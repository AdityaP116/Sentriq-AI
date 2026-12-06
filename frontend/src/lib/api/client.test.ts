import { describe, expect, it, vi } from "vitest";
import { ApiClientError, analyzeContent, checkHealth } from "./client";

describe("API client", () => {
  it("returns parsed response on success", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          analysis_id: "id-1",
          degraded: false,
          input_language: "en",
          risk_score: 12,
          verdict: "likely_safe",
          confidence: 0.9,
          scam_type: "safe",
          summary: "Looks safe.",
          score_breakdown: {},
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const res = await analyzeContent(
      { input_type: "text", content: "Hello" },
      { fetchImpl: mockFetch, baseUrl: "http://localhost:8000" }
    );
    expect(res.verdict).toBe("likely_safe");
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("maps 422, 429, and 5xx to friendly ApiClientError", async () => {
    for (const [status, expectedCode] of [
      [422, "validation"],
      [429, "rate_limited"],
      [503, "server"],
    ] as const) {
      const mockFetch = vi
        .fn()
        .mockResolvedValue(new Response("raw internal error", { status }));
      await expect(
        analyzeContent({ content: "test" }, { fetchImpl: mockFetch })
      ).rejects.toMatchObject({
        name: "ApiClientError",
        code: expectedCode,
        status,
      });
    }
  });

  it("maps network failure to network error", async () => {
    const mockFetch = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(checkHealth({ fetchImpl: mockFetch })).rejects.toMatchObject({
      code: "network",
    });
  });

  it("maps timeout to timeout error", async () => {
    const mockFetch = vi.fn(
      (_url: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        })
    );

    await expect(
      analyzeContent(
        { content: "slow" },
        { fetchImpl: mockFetch, timeoutMs: 10 }
      )
    ).rejects.toMatchObject({ code: "timeout" });
  });

  it("maps caller AbortController cancel to cancelled error", async () => {
    const controller = new AbortController();
    const mockFetch = vi.fn(
      (_url: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        })
    );

    const promise = analyzeContent(
      { content: "cancel me" },
      { fetchImpl: mockFetch, signal: controller.signal, timeoutMs: 5000 }
    );
    controller.abort();

    await expect(promise).rejects.toBeInstanceOf(ApiClientError);
    await expect(promise).rejects.toMatchObject({ code: "cancelled" });
  });

  it("maps ssrf_blocked on url input to blocked_url error", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          analysis_id: "id-2",
          degraded: true,
          input_language: "en",
          risk_score: 40,
          verdict: "suspicious",
          confidence: 0.6,
          scam_type: "unknown_suspicious",
          summary: "Blocked.",
          score_breakdown: {},
          urls: [
            {
              original: "http://127.0.0.1",
              normalized: "http://127.0.0.1",
              parts: {},
              findings: [
                {
                  signal_id: "ssrf_blocked",
                  part: "domain",
                  value: "127.0.0.1",
                  reason: "Blocked",
                  severity: "high",
                },
              ],
            },
          ],
        }),
        { status: 200 }
      )
    );

    await expect(
      analyzeContent(
        { input_type: "url", content: "http://127.0.0.1" },
        { fetchImpl: mockFetch }
      )
    ).rejects.toMatchObject({ code: "blocked_url" });
  });

  it("throws server ApiClientError in non-local production when NEXT_PUBLIC_API_BASE is missing", async () => {
    const origNodeEnv = process.env.NODE_ENV;
    const origBase = process.env.NEXT_PUBLIC_API_BASE;
    const origBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
    const origHostname = window.location.hostname;

    vi.stubEnv("NODE_ENV", "production");
    delete process.env.NEXT_PUBLIC_API_BASE;
    delete process.env.NEXT_PUBLIC_API_BASE_URL;
    Object.defineProperty(window, "location", {
      value: { ...window.location, hostname: "aiscamshield.example" },
      configurable: true,
    });

    try {
      await expect(
        analyzeContent({ content: "test message" }, { fetchImpl: vi.fn() })
      ).rejects.toMatchObject({
        code: "server",
        message: "Backend API URL (NEXT_PUBLIC_API_BASE) is not configured.",
      });
    } finally {
      vi.unstubAllEnvs();
      if (origNodeEnv !== undefined) vi.stubEnv("NODE_ENV", origNodeEnv);
      if (origBase !== undefined) process.env.NEXT_PUBLIC_API_BASE = origBase;
      if (origBaseUrl !== undefined) process.env.NEXT_PUBLIC_API_BASE_URL = origBaseUrl;
      Object.defineProperty(window, "location", {
        value: { ...window.location, hostname: origHostname },
        configurable: true,
      });
    }
  });
});
