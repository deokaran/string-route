/**
 * Exports a JSON payload as a downloadable `.json` file using Blob and Object URLs.
 */
export function downloadJsonFile(data: unknown, filename: string) {
  let formattedContent: string;

  if (typeof data === "string") {
    try {
      formattedContent = JSON.stringify(JSON.parse(data), null, 2);
    } catch {
      formattedContent = JSON.stringify({ data }, null, 2);
    }
  } else {
    formattedContent = JSON.stringify(data, null, 2);
  }

  const blob = new Blob([formattedContent], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const safeName = filename
    .trim()
    .replace(/^\/+/, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "export";

  const link = document.createElement("a");
  link.href = url;
  link.download = safeName.endsWith(".json") ? safeName : `${safeName}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
