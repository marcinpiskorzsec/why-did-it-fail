import type { MochawesomeReport, TestFailure } from './types.js';
export declare function findReports(reportsDir: string): string[];
export declare function parseReport(reportPath: string): MochawesomeReport | null;
export declare function extractFailures(report: MochawesomeReport): TestFailure[];
export declare function parseAllReports(reportsDir: string): TestFailure[];
