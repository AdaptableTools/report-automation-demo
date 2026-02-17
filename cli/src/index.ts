import { program } from 'commander';
import { downloadReport } from './download-report.js';
import { watchReports } from './watch-reports.js';

program
  .name('report-automation')
  .description('Automate AdapTable report downloads using Playwright');

program
  .command('download-report')
  .description('Visit a page, trigger a report export, save the file, and exit')
  .requiredOption('--url <url>', 'URL of the page with an AdapTable instance')
  .option('--report <name>', 'Report name to export', 'All Data')
  .option('--format <format>', 'Export format: CSV, Excel, JSON', 'CSV')
  .option('--output <dir>', 'Directory to save the downloaded file', './downloads')
  .option('--headless', 'Run browser in headless mode', true)
  .option('--no-headless', 'Run browser in headed mode (visible)')
  .action(async (opts) => {
    await downloadReport({
      url: opts.url,
      reportName: opts.report,
      format: opts.format,
      outputDir: opts.output,
      headless: opts.headless,
    });
  });

program
  .command('watch-reports')
  .description(
    'Visit a page and keep it running, saving any scheduled report downloads'
  )
  .requiredOption('--url <url>', 'URL of the page with an AdapTable instance')
  .option('--output <dir>', 'Directory to save downloaded files', './downloads')
  .option('--headless', 'Run browser in headless mode')
  .option('--no-headless', 'Run browser in headed mode (visible, default)')
  .action(async (opts) => {
    await watchReports({
      url: opts.url,
      outputDir: opts.output,
      headless: opts.headless ?? false,
    });
  });

program.parse();
