import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ROADMAP_LANGUAGES, SUPPORTED_LANGUAGES, VERDICT_LABELS } from "./i18n";

describe("i18n and OpenAPI contract", () => {
  const openapiPath = path.resolve(process.cwd(), "..", "openapi.json");
  const spec = JSON.parse(fs.readFileSync(openapiPath, "utf-8"));

  it("VERDICT_LABELS keys match backend OpenAPI verdict enum", () => {
    const backendVerdicts: string[] =
      spec.components.schemas.AnalyzeResponse.properties.verdict.enum;
    expect(Object.keys(VERDICT_LABELS).sort()).toEqual([...backendVerdicts].sort());
  });

  it("SUPPORTED_LANGUAGES only exposes en and is a subset of backend output_language enum", () => {
    const backendLangs: string[] =
      spec.components.schemas.AnalyzeRequest.properties.output_language.enum;
    const exposed = SUPPORTED_LANGUAGES.map((l) => l.code);
    expect(exposed).toEqual(["en"]);
    for (const code of exposed) {
      expect(backendLangs).toContain(code);
    }
    expect(ROADMAP_LANGUAGES).toContain("Hinglish messages (supported as input)");
    expect(ROADMAP_LANGUAGES).toContain("Hindi (hi)");
    expect(ROADMAP_LANGUAGES).toContain("Marathi (mr)");
  });
});
