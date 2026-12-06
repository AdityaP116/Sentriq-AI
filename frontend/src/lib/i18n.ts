export type SupportedLanguage = "en" | "hi" | "mr";

export const SUPPORTED_LANGUAGES: readonly { code: SupportedLanguage; label: string }[] = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी (Hindi)" },
  { code: "mr", label: "मराठी (Marathi)" },
] as const;

export const ROADMAP_LANGUAGES: readonly string[] = [
  "Hinglish messages (supported as input)",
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
  brandName: "Sentriq-AI",
  brandTagline: "AI Scam Shield",
  nav: {
    home: "Home",
    scanner: "Scanner",
    safetyCenter: "Safety Center",
  },
  languageLabel: "Output language",
  familyModeLabel: "Family Mode (simpler view)",
  roadmapLanguagesLabel: "Roadmap",
  footerNotice: "We never open links on your device. Never share OTPs.",
  healthWakingUp: "Waking up the server...",
  healthRetry: "Retry connection",
  healthOfflineTitle: "Server is currently unreachable",
  healthOfflineBody: "You can retry connecting or explore the recorded demo.",
  healthRecordedDemo: "Open recorded demo",
  healthConnected: "Protection engine ready",
  home: {
    heroHeadline: "Got a suspicious message? Check it before you act.",
    heroSubhead:
      "Paste an SMS, WhatsApp forward, or link to see why it looks safe or risky.",
    tabMessage: "Message",
    tabLink: "Link",
    roadmapTabsNote: "Roadmap: Screenshot OCR and .eml email upload coming soon.",
    messagePlaceholder: "Paste the suspicious SMS, WhatsApp message, or email text here...",
    linkPlaceholder: "Enter a link or domain (e.g. hdfc-kyc.xyz or example.com)",
    pasteButton: "Paste",
    clearButton: "Clear",
    submitButton: "Check if it's a scam",
    submittingButton: "Checking...",
    cancelButton: "Cancel",
    emptyError: "Please enter a message or link to check.",
    oversizeError: "Input is too long. Please shorten it to fit within the limit.",
    clipboardDenied: "Clipboard access was denied. Please paste manually (Ctrl+V / Cmd+V).",
    stillWorkingNote: "Still working, this can take a few seconds.",
    loadingStages: [
      "Reading the message",
      "Checking the link",
      "Looking for warning signs",
    ],
    samplesHeading: "Try a sample",
    samplesLoading: "Loading sample messages...",
    samplesError: "Could not load samples right now.",
    samplesRetry: "Retry samples",
    tempResultHeading: "Temporary Result (Part B preview)",
    whyHeading: "Why this exists",
    whyPoints: [
      {
        title: "Explains the why",
        body: "Highlights the exact risky phrases and tactics instead of a bare spam label.",
      },
      {
        title: "Built for Indian scams",
        body: "Covers KYC, UPI collect requests, electricity cut-offs, fake internships, and Hinglish.",
      },
      {
        title: "Safe link checks",
        body: "Links are never opened on your device and are checked through SSRF-guarded lookups.",
      },
    ],
  },
  result: {
    degradedBanner: "AI explanation is unavailable right now. Showing rule-based results.",
    confidenceLabel: "Confidence",
    scamTypeLabel: "Category",
    whyRiskyHeading: "Why it's risky",
    tapHint: "Select any highlighted phrase to see why it was flagged.",
    tacticsHeading: "Tactics detected",
    urlsHeading: "Links checked",
    doNotOpenLabel: "Do not open (inert text)",
    domainAgeLabel: "Domain age",
    reputationLabel: "Reputation",
    unknownValue: "Unknown",
    actionsHeading: "What to do now",
    legitHeading: "What a real message looks like",
    tipHeading: "Awareness tip",
    scoreBreakdownHeading: "How this score was calculated",
    feedbackHeading: "Was this helpful?",
    feedbackStubNote: "Preview only — feedback is not saved yet.",
    retryButton: "Retry check",
  },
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
