import { expect, test } from "vitest";
import {
  normalizeURL,
  getHeadingFromHTML,
  getFirstParagraphFromHTML,
  getURLsFromHTML,
  getImagesFromHTML,
  extractPageData,
} from "./crawl.js";

test("extractPageData basic", () => {
  const inputURL = "https://crawler-test.com";
  const inputBody = `
    <html><body>
      <h1>Test Title</h1>
      <p>This is the first paragraph.</p>
      <a href="/link1">Link 1</a>
      <img src="/image1.jpg" alt="Image 1">
    </body></html>
  `;

  const actual = extractPageData(inputBody, inputURL);
  const expected = {
    url: "https://crawler-test.com",
    heading: "Test Title",
    first_paragraph: "This is the first paragraph.",
    outgoing_links: ["https://crawler-test.com/link1"],
    image_urls: ["https://crawler-test.com/image1.jpg"],
  };

  expect(actual).toEqual(expected);
});

test("extractPageData with no heading or paragraph", () => {
  const inputURL = "https://crawler-test.com";
  const inputBody = `
    <html><body>
      <a href="/link1">Link 1</a>
      <img src="/image1.jpg" alt="Image 1">
    </body></html>
  `;

  const actual = extractPageData(inputBody, inputURL);
  const expected = {
    url: "https://crawler-test.com",
    heading: "",
    first_paragraph: "",
    outgoing_links: ["https://crawler-test.com/link1"],
    image_urls: ["https://crawler-test.com/image1.jpg"],
  };

  expect(actual).toEqual(expected);
});

test("extractPageData with multiple outgoing links and images", () => {
  const inputURL = "https://crawler-test.com";
  const inputBody = `
    <html><body>
      <h1>Test Title</h1>
      <p>This is the first paragraph.</p>
      <a href="/link1">Link 1</a>
      <a href="/link2">Link 2</a>
      <img src="/image1.jpg" alt="Image 1">
      <img src="/image2.jpg" alt="Image 2">
    </body></html>
  `;

  const actual = extractPageData(inputBody, inputURL);
  const expected = {
    url: "https://crawler-test.com",
    heading: "Test Title",
    first_paragraph: "This is the first paragraph.",
    outgoing_links: [
      "https://crawler-test.com/link1",
      "https://crawler-test.com/link2",
    ],
    image_urls: [
      "https://crawler-test.com/image1.jpg",
      "https://crawler-test.com/image2.jpg",
    ],
  };

  expect(actual).toEqual(expected);
});

test("extractPageData with relative and absolute URLs", () => {
  const inputURL = "https://crawler-test.com";
  const inputBody = ` <html><body>
      <h1>Test Title</h1>
      <p>This is the first paragraph.</p>
      <a href="/link1">Link 1</a>
      <a href="https://crawler-test.com/link2">Link 2</a>
      <img src="/image1.jpg" alt="Image 1">
      <img src="https://crawler-test.com/image2.jpg" alt="Image 2">
    </body></html>
  `;

  const actual = extractPageData(inputBody, inputURL);
  const expected = {
    url: "https://crawler-test.com",
    heading: "Test Title",
    first_paragraph: "This is the first paragraph.",
    outgoing_links: [
      "https://crawler-test.com/link1",
      "https://crawler-test.com/link2",
    ],
    image_urls: [
      "https://crawler-test.com/image1.jpg",
      "https://crawler-test.com/image2.jpg",
    ],
  };

  expect(actual).toEqual(expected);
});

test("normalizes a valid URL", () => {
  expect(normalizeURL("https://example.com/dasdsadas/dsadsad")).toBe(
    "example.com",
  );
});

test("returns an empty string for an invalid URL", () => {
  expect(normalizeURL("invalid-url")).toBe("");
});

test("returns the text content of the first <h1> tag", () => {
  const html = "<html><body><h1>Hello World</h1></body></html>";
  expect(getHeadingFromHTML(html)).toBe("Hello World");
});

test("returns the text content of the first <h2> tag if no <h1> tag is present", () => {
  const html = "<html><body><h2>Hello World</h2></body></html>";
  expect(getHeadingFromHTML(html)).toBe("Hello World");
});

test("getHeadingFromHTML basic", () => {
  const inputBody = `<html><body><h1>Test Title</h1></body></html>`;
  const actual = getHeadingFromHTML(inputBody);
  const expected = "Test Title";
  expect(actual).toEqual(expected);
});

test("getFirstParagraphFromHTML main priority", () => {
  const inputBody = `
    <html><body>
      <p>Outside paragraph.</p>
      <main>
        <p>Main paragraph.</p>
      </main>
    </body></html>
  `;
  const actual = getFirstParagraphFromHTML(inputBody);
  const expected = "Main paragraph.";
  expect(actual).toEqual(expected);
});

test("getURLsFromHTML absolute", () => {
  const inputURL = "https://crawler-test.com";
  const inputBody = `<html><body><a href="/path/one"><span>Boot.dev</span></a></body></html>`;

  const actual = getURLsFromHTML(inputBody, inputURL);
  const expected = ["https://crawler-test.com/path/one"];

  expect(actual).toEqual(expected);
});

test("getURLsFromHTML relative", () => {
  const inputURL = "https://crawler-test.com";
  const inputBody = `<html><body><a href="https://crawler-test.com/path/one"><span>Boot.dev</span></a></body></html>`;

  const actual = getURLsFromHTML(inputBody, inputURL);
  const expected = ["https://crawler-test.com/path/one"];

  expect(actual).toEqual(expected);
});

test("getURLsFromHTML multiple", () => {
  const inputURL = "https://crawler-test.com";
  const inputBody = `
    <html><body>
      <a href="/path/one"><span>Boot.dev</span></a>
      <a href="/path/two"><span>Boot.dev</span></a>
    </body></html>
  `;

  const actual = getURLsFromHTML(inputBody, inputURL);
  const expected = [
    "https://crawler-test.com/path/one",
    "https://crawler-test.com/path/two",
  ];

  expect(actual).toEqual(expected);
});

test("getImagesFromHTML relative", () => {
  const inputURL = "https://crawler-test.com";
  const inputBody = `<html><body><img src="/logo.png" alt="Logo"></body></html>`;

  const actual = getImagesFromHTML(inputBody, inputURL);
  const expected = ["https://crawler-test.com/logo.png"];

  expect(actual).toEqual(expected);
});

test("getImagesFromHTML absolute", () => {
  const inputURL = "https://crawler-test.com";
  const inputBody = `<html><body><img src="https://crawler-test.com/logo.png" alt="Logo"></body></html>`;

  const actual = getImagesFromHTML(inputBody, inputURL);
  const expected = ["https://crawler-test.com/logo.png"];

  expect(actual).toEqual(expected);
});

test("getImagesFromHTML multiple", () => {
  const inputURL = "https://crawler-test.com";
  const inputBody = `
    <html><body>
      <img src="/logo.png" alt="Logo">
      <img src="/banner.png" alt="Banner">
    </body></html>
  `;

  const actual = getImagesFromHTML(inputBody, inputURL);
  const expected = [
    "https://crawler-test.com/logo.png",
    "https://crawler-test.com/banner.png",
  ];

  expect(actual).toEqual(expected);
});

test;
