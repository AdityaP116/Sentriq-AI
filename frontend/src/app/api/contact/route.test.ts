import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";
import { _resetContactRateLimitForTests } from "@/lib/contact-rate-limit";

function makeRequest(
  body: unknown,
  opts: { contentType?: string; ip?: string } = {}
): NextRequest {
  const headers = new Headers({
    "content-type": opts.contentType ?? "application/json",
    "x-forwarded-for": opts.ip ?? "203.0.113.10",
  });
  return new NextRequest("http://localhost:3000/api/contact", {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/contact", () => {
  const origWebhook = process.env.CONTACT_WEBHOOK_URL;

  beforeEach(() => {
    _resetContactRateLimitForTests();
    delete process.env.CONTACT_WEBHOOK_URL;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (origWebhook === undefined) {
      delete process.env.CONTACT_WEBHOOK_URL;
    } else {
      process.env.CONTACT_WEBHOOK_URL = origWebhook;
    }
  });

  it("returns 503 DELIVERY_NOT_CONFIGURED when no delivery destination is configured", async () => {
    const res = await POST(
      makeRequest({
        name: "Asha Rao",
        email: "asha@example.com",
        topic: "support",
        message: "Testing contact form validation and delivery status.",
      })
    );
    expect(res.status).toBe(503);
    const json = (await res.json()) as { ok: boolean; code: string };
    expect(json.ok).toBe(false);
    expect(json.code).toBe("DELIVERY_NOT_CONFIGURED");
  });

  it("delivers sanitized payload and returns 200 when CONTACT_WEBHOOK_URL accepts it", async () => {
    process.env.CONTACT_WEBHOOK_URL = "https://hooks.example.com/contact";
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(null, { status: 202 }));

    const res = await POST(
      makeRequest({
        name: "  Asha\u0007 Rao ",
        email: "asha@example.com",
        topic: "bug",
        message: "Found a layout issue on mobile\u0000 view.",
        website: "",
      })
    );

    expect(res.status).toBe(200);
    const json = (await res.json()) as { ok: boolean };
    expect(json.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const sentBody = JSON.parse(
      String((fetchMock.mock.calls[0]?.[1] as RequestInit).body)
    ) as { name: string; message: string };
    expect(sentBody.name).toBe("Asha Rao");
    expect(sentBody.message).toBe("Found a layout issue on mobile view.");
  });

  it("returns 502 when configured webhook fails", async () => {
    process.env.CONTACT_WEBHOOK_URL = "https://hooks.example.com/contact";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(null, { status: 500 })
    );

    const res = await POST(
      makeRequest({
        name: "Asha Rao",
        email: "asha@example.com",
        topic: "support",
        message: "This should report upstream failure cleanly.",
      })
    );
    expect(res.status).toBe(502);
  });

  it("validates fields, rejects honeypot spam, and rejects non-JSON", async () => {
    const nonJson = await POST(
      makeRequest("hello", { contentType: "text/plain" })
    );
    expect(nonJson.status).toBe(415);

    const honeypotRes = await POST(
      makeRequest({
        name: "Bot",
        email: "bot@example.com",
        topic: "support",
        message: "Automated spam submission content.",
        website: "https://spam.example",
      })
    );
    expect(honeypotRes.status).toBe(400);

    const invalidRes = await POST(
      makeRequest({
        name: "A",
        email: "not-an-email",
        topic: "invalid_topic",
        message: "short",
      })
    );
    expect(invalidRes.status).toBe(400);
    const json = (await invalidRes.json()) as {
      fieldErrors: Record<string, string>;
    };
    expect(json.fieldErrors.name).toBeDefined();
    expect(json.fieldErrors.email).toBeDefined();
    expect(json.fieldErrors.topic).toBeDefined();
    expect(json.fieldErrors.message).toBeDefined();
  });

  it("enforces per-IP rate limiting with 429 and Retry-After", async () => {
    for (let i = 0; i < 5; i += 1) {
      const res = await POST(
        makeRequest(
          {
            name: "Asha Rao",
            email: "asha@example.com",
            topic: "support",
            message: "Valid contact message for rate limit check.",
          },
          { ip: "198.51.100.7" }
        )
      );
      expect(res.status).toBe(503);
    }

    const limited = await POST(
      makeRequest(
        {
          name: "Asha Rao",
          email: "asha@example.com",
          topic: "support",
          message: "Sixth request should be rate limited.",
        },
        { ip: "198.51.100.7" }
      )
    );
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBeTruthy();
  });
});
