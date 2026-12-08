export function downloadJsonFile(data: any, filename: string) {
  const content = typeof data === "string"
    ? JSON.stringify(JSON.parse(data), null, 2)
    : JSON.stringify(data, null, 2);

  const link = document.createElement("a");
  
  link.href = "data:application/json;charset=utf-8," + encodeURIComponent(content);

  link.download = filename.endsWith(".json") ? filename : filename + ".json";

  link.click();
}