import type { AnalyzeResponse } from "@/lib/api/client";
import electricityFixture from "../../fixtures/sample_electricity_disconnection.json";
import internshipFixture from "../../fixtures/sample_fake_internship_fee.json";
import kycFixture from "../../fixtures/sample_kyc_bank_phishing.json";
import upiFixture from "../../fixtures/sample_upi_collect_scam.json";
import digitalArrestFixture from "../../fixtures/sample_digital_arrest_script.json";
import genuineBankFixture from "../../fixtures/sample_genuine_bank_alert.json";

export interface RecordedDemoItem {
  id: string;
  label: string;
  originalText: string;
  response: AnalyzeResponse;
}

export const RECORDED_DEMO_ITEMS: readonly RecordedDemoItem[] = [
  {
    id: "electricity_disconnection",
    label: "Electricity Disconnection SMS",
    originalText:
      "URGENT: Your electricity power will be disconnected tonight at 9:30 PM because your previous bill was not updated. Immediately call our electricity board officer at +91-9876543210.",
    response: electricityFixture.body as unknown as AnalyzeResponse,
  },
  {
    id: "fake_internship_fee",
    label: "Fake Internship Registration Fee",
    originalText:
      "Congratulations! You are selected for an internship with Rs. 25,000 stipend. Pay a refundable registration fee of Rs. 999 to hr@okicici within 24 hours to confirm your seat.",
    response: internshipFixture.body as unknown as AnalyzeResponse,
  },
  {
    id: "kyc_bank_phishing",
    label: "KYC Bank Phishing",
    originalText:
      "Dear HDFC Bank customer, your account will be blocked within 24 hours due to expired KYC. Update immediately at hxxp://hdfc-kyc[.]xyz/login and share OTP.",
    response: kycFixture.body as unknown as AnalyzeResponse,
  },
  {
    id: "upi_collect_scam",
    label: "UPI Collect-Request Scam",
    originalText:
      "You won Rs. 5,000 cashback reward! To receive the amount in your bank, accept the UPI request and enter PIN to receive money.",
    response: upiFixture.body as unknown as AnalyzeResponse,
  },
  {
    id: "digital_arrest_script",
    label: "Digital Arrest Call Script",
    originalText:
      "This is CBI Cyber Cell. Your Aadhaar is linked to a parcel held by customs. You are under digital arrest. Stay on the call, do not tell anyone, and transfer Rs. 50,000 to avoid arrest warrant.",
    response: digitalArrestFixture.body as unknown as AnalyzeResponse,
  },
  {
    id: "genuine_bank_alert",
    label: "Genuine Bank Debit Alert",
    originalText:
      "Rs. 1,250.00 debited from A/C XX4321 on 06-Dec-26. Avl Bal: Rs. 18,420.50. If not you, call 1800-202-6161.",
    response: genuineBankFixture.body as unknown as AnalyzeResponse,
  },
];
