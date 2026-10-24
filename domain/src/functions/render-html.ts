// render-html.ts
// Render an HTML string to a PNG/JPEG image or a PDF using headless Chromium.
//
// Install:  npm i puppeteer
//           npm i -D typescript @types/node tsx
// Run demo: npx tsx render-html.ts

import puppeteer, { Browser } from "puppeteer";

export interface RenderOptions {
  format?: "png" | "jpeg" | "pdf";
  width?: number;              // viewport width in CSS px (default 800)
  height?: number;             // viewport height in CSS px (default 600)
  scale?: number;              // device scale factor, e.g. 2 for crisp images
  fullPage?: boolean;          // capture the whole scrollable page (images only)
  selector?: string;           // capture only this element (images only)
  transparent?: boolean;       // transparent background (png only)
  timeoutMs?: number;          // max wait for load (default 15000)
}

// Reuse one browser across calls — launching Chromium is the slow part.
let browserPromise: Promise<Browser> | null = null;

function getBrowser(): Promise<Browser> {
  if (!browserPromise) {
        browserPromise = puppeteer.launch({
                headless: "shell",
                args: [
                  "--no-sandbox",
                  "--disable-setuid-sandbox",
                  "--font-render-hinting=none",
                  "--disable-notifications",
                  "--no-first-run",
                ],
        });
  }
  return browserPromise;
}

export async function closeRenderer(): Promise<void> {
  if (browserPromise) {
    const browser = await browserPromise;
    browserPromise = null;
    await browser.close();
  }
}

export async function renderHtml(html: string, opts: RenderOptions = {}): Promise<Buffer> {
  const {
    format = "png",
    width = 800,
    height = 600,
    scale = 1,
    fullPage = true,
    selector,
    transparent = false,
    timeoutMs = 15_000,
  } = opts;

  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    await page.setViewport({ width: Math.round(width), height, deviceScaleFactor: scale });
    await page.setContent(html, { waitUntil: "load", timeout: timeoutMs });
        await page.waitForNetworkIdle({ idleTime: 300, timeout: timeoutMs }).catch(() => {});

    // Make sure web fonts (e.g. Arabic fonts) are loaded before capturing.
    await page.evaluate(() => (document as any).fonts?.ready);

    if (format === "pdf") {
      const pdf = await page.pdf({ printBackground: true, preferCSSPageSize: true });
      return Buffer.from(pdf);
    }

    if (selector) {
      const el = await page.$(selector);
      if (!el) throw new Error(`Selector not found: ${selector}`);
      const img = await el.screenshot({ type: format, omitBackground: transparent });
      return Buffer.from(img);
    }

    const img = await page.screenshot({
      type: format,
      fullPage,
      omitBackground: transparent && format === "png",
    });
    return Buffer.from(img);
  } finally {
    await page.close();
  }
}
