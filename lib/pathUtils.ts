export function normalizePath(inputPath: string): string {
  let cleaned = inputPath.trim();
  if (!cleaned.startsWith("/")) {
    cleaned = "/" + cleaned;
  }
  if (cleaned.length > 1 && cleaned.endsWith("/")) {
    cleaned = cleaned.replace(/\/+$/, "");
  }
  return cleaned;
}
