import { argv } from "node:process";
import { ConcurrentCrawler, ExtractedPageData } from "./crawl";
import { writeJSONReport } from "./report";

async function main() {
  const args = argv.slice(2);
  if (args.length < 1) {
    console.error("please provide a URL as an argument");
    process.exit(1);
  }
  let concurrencyLimit: number = 5;
  if (args.length > 1) {
    concurrencyLimit = parseInt(args[1], 10);
    if (isNaN(concurrencyLimit) || concurrencyLimit <= 0) {
      console.error("concurrency limit must be a positive integer");
      process.exit(1);
    }
  }
  let maxpages: number = 100;
  if (args.length > 2) {
    maxpages = parseInt(args[2], 10);
    if (isNaN(maxpages) || maxpages <= 0) {
      console.error("max pages must be a positive integer");
      process.exit(1);
    }
  }
  const url = args[0];

  console.log(`Crawling ${url}...`);
  const pages = await crawlSiteAsync(url, concurrencyLimit, maxpages);
  console.log("Finished crawling.");
  const firstPage = Object.values(pages)[0];
  if (firstPage) {
    console.log(
      `First page record: ${firstPage["url"]} - ${firstPage["heading"]}`,
    );
  }
  writeJSONReport(pages, "report.json");
  process.exit(0);
}

await main();

function crawlSiteAsync(
  url: string,
  concurrencyLimit: number = 5,
  maxpages: number = 100,
): Promise<Record<string, ExtractedPageData>> {
  const crawler = new ConcurrentCrawler(url, concurrencyLimit, maxpages);
  return crawler.crawl();
}
