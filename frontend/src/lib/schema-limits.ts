import openapiSpec from "../../../openapi.json";

export const MAX_INPUT_CODE_POINTS: number =
  openapiSpec.components.schemas.AnalyzeRequest.properties.content.maxLength;

export function countCodePoints(text: string): number {
  return [...text].length;
}
