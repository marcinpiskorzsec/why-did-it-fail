import * as fs from 'fs';
import * as path from 'path';
import type { MochawesomeReport, MochawesomeSuite, TestFailure } from './types.js';

export function findReports(reportsDir: string): string[] {
  if (!fs.existsSync(reportsDir)) {
    return [];
  }

  return fs
    .readdirSync(reportsDir)
    .filter((file) => file.endsWith('.json') && file.startsWith('mochawesome'))
    .map((file) => path.join(reportsDir, file));
}

export function parseReport(reportPath: string): MochawesomeReport | null {
  try {
    const content = fs.readFileSync(reportPath, 'utf-8');
    return JSON.parse(content) as MochawesomeReport;
  } catch (error) {
    console.error(`Failed to parse report: ${reportPath}`, error);
    return null;
  }
}

function extractFailuresFromSuite(suite: MochawesomeSuite, file: string): TestFailure[] {
  const failures: TestFailure[] = [];

  for (const test of suite.tests) {
    if (test.fail && test.err) {
      failures.push({
        testTitle: test.title,
        fullTitle: test.fullTitle,
        error: test.err.message || 'Unknown error',
        stack: test.err.estack,
        file: file,
        duration: test.duration,
      });
    }
  }

  for (const nestedSuite of suite.suites) {
    failures.push(...extractFailuresFromSuite(nestedSuite, file));
  }

  return failures;
}

export function extractFailures(report: MochawesomeReport): TestFailure[] {
  const failures: TestFailure[] = [];

  for (const result of report.results) {
    for (const suite of result.suites) {
      failures.push(...extractFailuresFromSuite(suite, result.file));
    }
  }

  return failures;
}

export function parseAllReports(reportsDir: string): TestFailure[] {
  const reportFiles = findReports(reportsDir);
  const allFailures: TestFailure[] = [];

  for (const reportFile of reportFiles) {
    const report = parseReport(reportFile);
    if (report) {
      allFailures.push(...extractFailures(report));
    }
  }

  return allFailures;
}
