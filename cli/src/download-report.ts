import { chromium, Download, Page } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';

export interface DownloadReportOptions {
  url: string;
  reportName: string;
  format: string;
  outputDir: string;
  headless: boolean;
}

async function hasAdaptableApi(page: Page): Promise<boolean> {
  return page.evaluate(() => (window as any).__adaptableApi !== undefined);
}

async function exportViaApi(
  page: Page,
  reportName: string,
  format: string
): Promise<Download> {
  console.log('Using AdapTable API to trigger export...');

  const downloadPromise = page.waitForEvent('download', { timeout: 30_000 });

  await page.evaluate(
    ({ reportName, format }) => {
      const api = (window as any).__adaptableApi;
      return api.exportApi.exportReport(reportName, format, 'Download');
    },
    { reportName, format }
  );

  return downloadPromise;
}

async function selectFromDropdown(
  page: Page,
  containerLocator: ReturnType<Page['locator']>,
  selectorDataName: string,
  value: string
): Promise<void> {
  // Click the selector within the scoped container
  const selector = containerLocator.locator(
    `[data-name="${selectorDataName}"]`
  );
  await selector.first().click();

  // Wait for the menu container to appear (it renders at the document level, not inside the container)
  const menu = page.locator('[data-name="menu-container"]');
  await menu.waitFor({ state: 'visible', timeout: 5_000 });

  // Click the matching item inside the menu
  const item = menu.locator('.InfiniteColumnCell', { hasText: value });
  await item.first().click();

  // Wait for menu to close
  await menu.waitFor({ state: 'hidden', timeout: 3_000 }).catch(() => {});
}

function isDropdownExportFormat(format: string): boolean {
  const lower = format.toLowerCase();
  return lower === 'csv' || lower === 'json';
}

async function exportViaUI(
  page: Page,
  reportName: string,
  format: string
): Promise<Download> {
  console.log('AdapTable API not found. Falling back to UI automation...');

  // Scope to the Dashboard Export container to avoid matching status bar / tool panel duplicates
  const toolbar = page.locator('.ab-Dashboard__container--Export').first();
  await toolbar.waitFor({ state: 'visible', timeout: 10_000 });

  // Select the report
  console.log(`  Selecting report: "${reportName}"...`);
  await selectFromDropdown(page, toolbar, 'report-name-selector', reportName);

  // Select the format
  console.log(`  Selecting format: "${format}"...`);
  await selectFromDropdown(page, toolbar, 'report-format-selector', format);

  // Register the download listener before clicking
  const downloadPromise = page.waitForEvent('download', { timeout: 30_000 });

  if (isDropdownExportFormat(format)) {
    // CSV and JSON use a dropdown button — open it, then click "Download"
    console.log('  Opening export dropdown...');
    const exportSelector = toolbar.locator(
      '[data-name="report-export-selector"]'
    );
    await exportSelector.waitFor({ state: 'visible', timeout: 5_000 });
    await exportSelector.click();

    console.log('  Clicking Download...');
    const downloadItem = page.locator('[data-name="Download"]');
    await downloadItem.waitFor({ state: 'visible', timeout: 5_000 });
    await downloadItem.click();
  } else {
    // Excel and Visual Excel use a simple button — click it to download directly
    console.log('  Clicking export button...');
    const exportButton = toolbar.locator(
      'button[data-name="export"]'
    );
    await exportButton.waitFor({ state: 'visible', timeout: 5_000 });
    await exportButton.click();
  }

  return downloadPromise;
}

export async function downloadReport(opts: DownloadReportOptions) {
  const { url, reportName, format, outputDir, headless } = opts;

  fs.mkdirSync(outputDir, { recursive: true });

  console.log(`Launching browser (headless: ${headless})...`);
  const browser = await chromium.launch({ headless });
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();

  try {
    console.log(`Navigating to ${url}...`);
    await page.goto(url, { waitUntil: 'networkidle' });

    // Wait for AG Grid to render
    console.log('Waiting for AG Grid to render...');
    await page.waitForSelector('.ag-root', { timeout: 30_000 });

    // Give AdapTable a moment to initialize
    await page.waitForTimeout(2_000);

    console.log(
      `Triggering export: report="${reportName}", format="${format}"...`
    );

    // Try the API path first, fall back to UI automation
    const apiAvailable = await hasAdaptableApi(page);

    console.log(`API available: ${apiAvailable}`);

    const download = apiAvailable
      ? await exportViaApi(page, reportName, format)
      : await exportViaUI(page, reportName, format);
    const suggestedName = download.suggestedFilename();
    const savePath = path.join(outputDir, suggestedName);

    await download.saveAs(savePath);
    console.log(`Report saved to: ${savePath}`);
  } catch (err) {
    console.error('Error downloading report:', err);
    process.exitCode = 1;
  } finally {
    await browser.close();
    console.log('Browser closed.');
  }
}
