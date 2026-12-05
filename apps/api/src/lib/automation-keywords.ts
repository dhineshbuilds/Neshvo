export function normalizeAutomationKeywords(values: string[]): string[] {
  return Array.from(new Set(values.flatMap((value) => value.split(/[,\n]/))
    .map((value) => value.trim().replace(/^["'“”]+|["'“”]+$/g, "").trim().toLowerCase())
    .filter(Boolean)));
}
