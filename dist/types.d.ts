export interface TestFailure {
    testTitle: string;
    fullTitle: string;
    error: string;
    stack?: string;
    file?: string;
    duration?: number;
}
export interface FailureAnalysis {
    failure: TestFailure;
    category: FailureCategory;
    rootCause: string;
    suggestedFix: string;
    confidence: 'high' | 'medium' | 'low';
}
export type FailureCategory = 'TIMEOUT' | 'NOT_VISIBLE' | 'DETACHED' | 'API_ERROR' | 'AUTH_ERROR' | 'ASSERTION' | 'NETWORK' | 'SELECTOR' | 'UNKNOWN';
export interface MochawesomeReport {
    stats: {
        suites: number;
        tests: number;
        passes: number;
        failures: number;
        pending: number;
        duration: number;
    };
    results: MochawesomeResult[];
}
export interface MochawesomeResult {
    uuid: string;
    title: string;
    fullFile: string;
    file: string;
    suites: MochawesomeSuite[];
}
export interface MochawesomeSuite {
    uuid: string;
    title: string;
    fullFile: string;
    file: string;
    tests: MochawesomeTest[];
    suites: MochawesomeSuite[];
}
export interface MochawesomeTest {
    title: string;
    fullTitle: string;
    state: 'passed' | 'failed' | 'pending';
    pass: boolean;
    fail: boolean;
    pending: boolean;
    duration: number;
    err: {
        message?: string;
        estack?: string;
        diff?: string;
    };
}
