import { chromium, Browser, Page } from 'playwright';
import path from 'path';
import fs from 'fs';

export interface WatchReportsOptions {
  url: string;
  outputDir: string;
  headless: boolean;
}

function timestamp(): string {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

export async function watchReports(opts: WatchReportsOptions) {
  const { url, outputDir, headless } = opts;

  fs.mkdirSync(outputDir, { recursive: true });

  console.log(`Launching browser (headless: ${headless})...`);
  const browser: Browser = await chromium.launch({ headless });
  const context = await browser.newContext({ acceptDownloads: true });
  const page: Page = await context.newPage();

  let downloadCount = 0;

  // Handle graceful shutdown
  const shutdown = async () => {
    console.log(`\nShutting down... (${downloadCount} reports saved)`);
    await browser.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  // Listen for all downloads
  page.on('download', async (download) => {
    downloadCount++;
    const suggestedName = download.suggestedFilename();
    const ext = path.extname(suggestedName);
    const base = path.basename(suggestedName, ext);
    const timestampedName = `${base}_${timestamp()}${ext}`;
    const savePath = path.join(outputDir, timestampedName);

    try {
      await download.saveAs(savePath);
      console.log(
        `[${new Date().toLocaleTimeString()}] Report #${downloadCount} saved: ${savePath}`
      );
    } catch (err) {
      console.error(`Failed to save download: ${err}`);
    }
  });

  try {
    console.log(`Navigating to ${url}...`);
    await page.goto(url, { waitUntil: 'networkidle' });

    // Wait for AG Grid to render
    console.log('Waiting for AG Grid to render...');
    await page.waitForSelector('.ag-root', { timeout: 30_000 });

    // Wait for AdapTable API to be available
    console.log('Waiting for AdapTable API...');
    await page.waitForFunction(
      () => (window as any).__adaptableApi !== undefined,
      { timeout: 30_000 }
    );

    console.log('AdapTable is ready. Watching for scheduled report downloads...');
    console.log(`Reports will be saved to: ${path.resolve(outputDir)}`);
    console.log('Press Ctrl+C to stop.\n');

    // Keep the process alive indefinitely
    await new Promise(() => {});
  } catch (err) {
    console.error('Error:', err);
    await browser.close();
    process.exitCode = 1;
  }
}
