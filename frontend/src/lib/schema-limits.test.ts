import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { countCodePoints, MAX_INPUT_CODE_POINTS } from "./schema-limits";

describe("schema-limits", () => {
  it("reads MAX_INPUT_CODE_POINTS from openapi.json", () => {
    const openapiPath = path.resolve(process.cwd(), "..", "openapi.json");
    const spec = JSON.parse(fs.readFileSync(openapiPath, "utf-8"));
    expect(MAX_INPUT_CODE_POINTS).toBe(
      spec.components.schemas.AnalyzeRequest.properties.content.maxLength
    );
  });

  it("counts Unicode code points instead of UTF-16 units for emoji", () => {
    const text = "🚀🔥";
    expect(text.length).toBe(4);
    expect(countCodePoints(text)).toBe(2);
  });
});
