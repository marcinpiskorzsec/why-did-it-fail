import type { TestFailure, FailureAnalysis } from './types.js';
interface AnalyzerOptions {
    useFallback: boolean;
}
export declare function analyzeFailures(failures: TestFailure[], options?: AnalyzerOptions): Promise<FailureAnalysis[]>;
export declare function fallbackAnalysis(failure: TestFailure): FailureAnalysis;
export {};
