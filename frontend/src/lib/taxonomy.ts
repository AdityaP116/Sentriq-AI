export const SCAM_TYPE_LABELS: Record<string, string> = {
  phishing_generic: "Generic Phishing",
  bank_kyc_phishing: "Bank / KYC Impersonation",
  upi_payment_fraud: "UPI / Payment Request Fraud",
  fake_job_internship: "Fake Job / Internship",
  lottery_prize: "Lottery / Prize Scam",
  utility_disconnection: "Utility Disconnection Threat",
  tech_support: "Tech Support Scam",
  investment_crypto: "Investment / Crypto Scam",
  romance_sextortion: "Romance / Sextortion",
  digital_arrest: "Digital Arrest / Fake Authority",
  delivery_courier: "Courier / Parcel Scam",
  fake_ecommerce: "Fake Shopping Site",
  unknown_suspicious: "Suspicious Message",
  safe: "No Scam Indicators",
};

export const TACTIC_LABELS: Record<string, string> = {
  urgency: "Urgency",
  fear: "Fear",
  authority_impersonation: "Authority Impersonation",
  greed: "Greed / Reward",
  scarcity: "Scarcity",
  trust_exploitation: "Trust Exploitation",
  curiosity: "Curiosity",
  isolation: "Isolation",
  sunk_cost: "Sunk Cost",
};

export function getScamTypeLabel(scamType: string): string {
  return SCAM_TYPE_LABELS[scamType] ?? scamType;
}

export function getTacticLabel(tactic: string): string {
  return TACTIC_LABELS[tactic] ?? tactic;
}
