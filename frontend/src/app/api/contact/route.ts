import { NextRequest, NextResponse } from "next/server";
import { checkContactRateLimit } from "@/lib/contact-rate-limit";

const ALLOWED_TOPICS = new Set([
  "support",
  "false_positive",
  "bug",
  "privacy",
  "other",
]);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

function sanitizeText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(CONTROL_CHARS_RE, "").trim();
}

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function getConfiguredWebhookUrl(): URL | null {
  const raw = process.env.CONTACT_WEBHOOK_URL?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return NextResponse.json(
      { ok: false, code: "UNSUPPORTED_MEDIA_TYPE", error: "Expected JSON body." },
      { status: 415 }
    );
  }

  const clientIp = getClientIp(request);
  const rate = checkContactRateLimit(clientIp);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "RATE_LIMITED",
        error: "Too many contact requests. Please wait before trying again.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      }
    );
  }

  let body: Record<string, unknown>;
  try {
    const rawText = await request.text();
    if (rawText.length > 8192) {
      return NextResponse.json(
        {
          ok: false,
          code: "PAYLOAD_TOO_LARGE",
          error: "Request payload exceeds maximum allowed size.",
        },
        { status: 413 }
      );
    }
    const parsed: unknown = JSON.parse(rawText);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json(
        { ok: false, code: "INVALID_JSON", error: "Invalid request payload." },
        { status: 400 }
      );
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_JSON", error: "Malformed JSON body." },
      { status: 400 }
    );
  }

  // Honeypot field: bots often fill hidden website fields
  const honeypot = sanitizeText(body.website);
  if (honeypot.length > 0) {
    return NextResponse.json(
      { ok: false, code: "VALIDATION_ERROR", error: "Invalid submission." },
      { status: 400 }
    );
  }

  const name = sanitizeText(body.name);
  const email = sanitizeText(body.email);
  const topic = sanitizeText(body.topic);
  const message = sanitizeText(body.message);

  const fieldErrors: Record<string, string> = {};
  if (name.length < 2 || name.length > 80) {
    fieldErrors.name = "Name must be between 2 and 80 characters.";
  }
  if (!EMAIL_RE.test(email) || email.length > 120) {
    fieldErrors.email = "Enter a valid email address (max 120 characters).";
  }
  if (!ALLOWED_TOPICS.has(topic)) {
    fieldErrors.topic = "Select a valid inquiry topic.";
  }
  if (message.length < 10 || message.length > 2000) {
    fieldErrors.message = "Message must be between 10 and 2000 characters.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        error: "Please correct the highlighted fields.",
        fieldErrors,
      },
      { status: 400 }
    );
  }

  const webhookUrl = getConfiguredWebhookUrl();
  if (!webhookUrl) {
    return NextResponse.json(
      {
        ok: false,
        code: "DELIVERY_NOT_CONFIGURED",
        error:
          "Contact message delivery is not configured on this server. No message was sent.",
      },
      { status: 503 }
    );
  }

  try {
    const upstream = await fetch(webhookUrl.toString(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "ai-scam-shield-contact",
        topic,
        name,
        email,
        message,
        submittedAt: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!upstream.ok) {
      return NextResponse.json(
        {
          ok: false,
          code: "DELIVERY_FAILED",
          error: "Message delivery failed at the configured destination.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        message: "Your message has been delivered.",
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        code: "DELIVERY_FAILED",
        error: "Unable to reach the configured message delivery service.",
      },
      { status: 502 }
    );
  }
}
