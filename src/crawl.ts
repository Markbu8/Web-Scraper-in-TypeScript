import { JSDOM } from "jsdom";
import pLimit from "p-limit";

export class ConcurrentCrawler {
  private baseURL: string;
  private urlBaseURL: URL;
  private pages: Record<string, ExtractedPageData>;
  private limit: ReturnType<typeof pLimit>;
  private maxpages: number;
  private shouldStopCrawling: boolean = false;
  private allTasks: Set<Promise<void>> = new Set();

  constructor(
    baseURL: string,
    concurrencyLimit: number = 5,
    maxpages: number = 100,
  ) {
    this.baseURL = baseURL;
    this.pages = {};
    this.urlBaseURL = new URL(baseURL);
    this.limit = pLimit(concurrencyLimit);
    this.maxpages = maxpages;
  }

  public async crawl(): Promise<Record<string, ExtractedPageData>> {
    await this.crawlPage();
    return this.pages;
  }

  private async crawlPage(currentURL: string = this.baseURL) {
    const urlCurrentURL = new URL(currentURL);
    const normalizedCurrentURL = normalizeURL(urlCurrentURL);
    if (!isSameDomain(this.urlBaseURL, urlCurrentURL)) {
      return;
    }
    if (this.addPageVisit(normalizedCurrentURL) === false) {
      return;
    }
    let html = "";
    try {
      html = await this.getHTML(currentURL);
    } catch (error) {
      console.error(`Error fetching ${currentURL}: ${error}`);
      return;
    }
    const pageData = extractPageData(html, this.baseURL);
    this.pages[normalizedCurrentURL] = pageData;
    const crawlPromises = [];
    for (const link of pageData.outgoing_links) {
      if (this.shouldStopCrawling) {
        break;
      }
      const task = this.crawlPage(link);
      this.allTasks.add(task);
      crawlPromises.push(task);
      task.finally(() => this.allTasks.delete(task));
    }
    await Promise.all(crawlPromises);
    return;
  }

  private addPageVisit(normalizedURL: string): boolean {
    if (this.shouldStopCrawling) {
      return false;
    }
    if (Object.keys(this.pages).length >= this.maxpages) {
      console.log(
        `Reached maximum number of pages (${this.maxpages}). Stopping crawl.`,
      );
      this.shouldStopCrawling = true;
      return false;
    }
    if (this.pages[normalizedURL] !== undefined) {
      return false;
    }
    this.pages[normalizedURL] = {
      url: normalizedURL,
      heading: "",
      first_paragraph: "",
      outgoing_links: [],
      image_urls: [],
    };
    return true;
  }

  private async getHTML(url: string): Promise<string> {
    return await this.limit(async () => {
      console.log(`crawling ${url}...`);
      const response = await fetch(url, {
        method: "GET",
        headers: {
          "User-Agent": "BootCrawler/1.0",
        },
      });
      if (response.status >= 400) {
        throw new Error(
          `Error fetching ${url}: ${response.status} ${response.statusText}`,
        );
      }
      if (!response.headers.get("content-type")?.includes("text/html")) {
        throw new Error(`Error fetching ${url}: Not an HTML page`);
      }
      return response.text();
    });
  }
}

export type ExtractedPageData = {
  url: string;
  heading: string;
  first_paragraph: string;
  outgoing_links: string[];
  image_urls: string[];
};

export function extractPageData(
  html: string,
  baseURL: string,
): ExtractedPageData {
  return {
    url: baseURL,
    heading: getHeadingFromHTML(html),
    first_paragraph: getFirstParagraphFromHTML(html),
    outgoing_links: getURLsFromHTML(html, baseURL),
    image_urls: getImagesFromHTML(html, baseURL),
  };
}

export function normalizeURL(parsedURL: URL): string {
  let fullPath = `${parsedURL.host}${parsedURL.pathname}`;
  if (fullPath.slice(-1) === "/") {
    fullPath = fullPath.slice(0, -1);
  }
  return fullPath;
}

export function isSameDomain(parsedURL: URL, otherURL: URL): boolean {
  return parsedURL.hostname === otherURL.hostname;
}

export function getHeadingFromHTML(html: string): string {
  const dom = new JSDOM(html);
  const h1 = dom.window.document.querySelector("h1");
  if (h1) {
    return h1.textContent;
  }
  const h2 = dom.window.document.querySelector("h2");
  if (h2) {
    return h2.textContent;
  }
  return "";
}

export function getFirstParagraphFromHTML(html: string): string {
  const dom = new JSDOM(html);
  const main = dom.window.document.querySelector("main");
  if (main) {
    const p = main.querySelector("p");
    if (p) {
      return p.textContent;
    }
  }
  const p = dom.window.document.querySelector("p");
  if (p) {
    return p.textContent;
  }
  return "";
}

export function getURLsFromHTML(html: string, baseURL: string): string[] {
  const dom = new JSDOM(html);
  const links = dom.window.document.querySelectorAll("a");
  const urls: string[] = [];
  links.forEach((link) => {
    const href = link.getAttribute("href");
    if (href) {
      try {
        const url = new URL(href, baseURL);
        urls.push(url.href);
      } catch (error) {
        console.error(`Invalid URL: ${href}`);
      }
    }
  });
  return urls;
}

export function getImagesFromHTML(html: string, baseURL: string): string[] {
  const dom = new JSDOM(html);
  const images = dom.window.document.querySelectorAll("img");
  const imageUrls: string[] = [];
  images.forEach((img) => {
    const src = img.getAttribute("src");
    if (src) {
      try {
        const url = new URL(src, baseURL);
        imageUrls.push(url.href);
      } catch (error) {
        console.error(`Invalid image URL: ${src}`);
      }
    }
  });
  return imageUrls;
}
