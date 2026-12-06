export type SupportedLanguage = "en" | "hi" | "mr";

export const SUPPORTED_LANGUAGES: readonly { code: SupportedLanguage; label: string }[] = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी (Hindi)" },
  { code: "mr", label: "मराठी (Marathi)" },
] as const;

export const ROADMAP_LANGUAGES: readonly string[] = [
  "Hinglish UI",
  "Tamil",
  "Telugu",
  "Bengali",
];

export type VerdictKey = "likely_safe" | "suspicious" | "high_risk";

export const VERDICT_LABELS: Record<VerdictKey, string> = {
  likely_safe: "Likely Safe",
  suspicious: "Suspicious",
  high_risk: "High Risk",
};

export const UI_STRINGS = {
  brandName: "AI Scam Shield",
  languageLabel: "Output language",
  roadmapLanguagesLabel: "Roadmap languages",
  footerNotice: "We never open links on your device. Never share OTPs.",
  healthWakingUp: "Waking up the server...",
  healthRetry: "Retry connection",
  healthOfflineTitle: "Server is currently unreachable",
  healthOfflineBody: "You can retry connecting or explore the recorded demo.",
  healthRecordedDemo: "Open recorded demo",
  healthConnected: "Protection engine ready",
  errors: {
    validation: "Please check your input and try again.",
    rateLimited: "Too many checks right now. Please wait a minute and try again.",
    server: "Something went wrong on our server. Please try again.",
    network: "Could not reach the server. Check your connection and try again.",
    timeout: "The check took too long and timed out. Please try again.",
    cancelled: "Check cancelled.",
    blockedUrl: "Can't analyse this link safely.",
  },
} as const;
