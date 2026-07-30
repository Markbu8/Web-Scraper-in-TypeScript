import path from "path";
import fs from "fs";
import { ExtractedPageData } from "./crawl";

export function writeJSONReport(
  pageData: Record<string, ExtractedPageData>,
  filename = "report.json",
): void {
  const sorted = Object.values(pageData).sort((a, b) =>
    a.url.localeCompare(b.url),
  );
  const json = JSON.stringify(sorted, null, 2);
  const p = path.resolve(process.cwd(), filename);
  fs.writeFileSync(p, json);
  console.log(`Report written to ${p}`);
}
