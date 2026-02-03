import type { TestFailure, FailureAnalysis, FailureCategory } from './types.js';

interface AnalyzerOptions {
  useFallback: boolean;
}

export async function analyzeFailures(
  failures: TestFailure[],
  options: AnalyzerOptions = { useFallback: true }
): Promise<FailureAnalysis[]> {
  const analyses: FailureAnalysis[] = [];

  for (const failure of failures) {
    try {
      const analysis = await analyzeWithAI(failure);
      analyses.push(analysis);
    } catch (error) {
      console.error('AI analysis failed:', error);
      if (options.useFallback) {
        analyses.push(fallbackAnalysis(failure));
      }
    }
  }

  return analyses;
}

async function analyzeWithAI(failure: TestFailure): Promise<FailureAnalysis> {
  // Dynamic import for Copilot SDK
  const { CopilotClient } = await import('@github/copilot-sdk');

  const client = new CopilotClient();

  const session = await client.createSession({
    model: 'claude-sonnet-4',
    systemMessage: {
      mode: 'replace',
      content: `You are a test failure analysis expert. Analyze Cypress test failures and provide:
1. Category (TIMEOUT, NOT_VISIBLE, DETACHED, API_ERROR, AUTH_ERROR, ASSERTION, NETWORK, SELECTOR, UNKNOWN)
2. Root cause explanation
3. Suggested fix
4. Confidence level (high, medium, low)

Respond ONLY with JSON, no other text:
{
  "category": "CATEGORY",
  "rootCause": "explanation",
  "suggestedFix": "fix steps",
  "confidence": "level"
}`,
    },
  });

  const prompt = buildPrompt(failure);

  let content = '';
  session.on((event) => {
    if (event.type === 'assistant.message' && event.data?.content) {
      content += event.data.content;
    }
  });

  await session.send({ prompt });
  await session.destroy();
  await client.stop();

  if (!content) {
    throw new Error('No response from AI');
  }

  return parseAIResponse(failure, content);
}

function buildPrompt(failure: TestFailure): string {
  return `Analyze this Cypress test failure:

**Test:** ${failure.fullTitle}
**File:** ${failure.file || 'Unknown'}
**Duration:** ${failure.duration || 'Unknown'}ms

**Error:**
${failure.error}

**Stack Trace:**
${failure.stack || 'No stack trace available'}

Provide analysis in JSON format.`;
}

function parseAIResponse(failure: TestFailure, response: string): FailureAnalysis {
  try {
    // Extract JSON from response (might be wrapped in markdown)
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('No JSON found in response');
    }

    const parsed = JSON.parse(jsonMatch[0]);

    return {
      failure,
      category: parsed.category as FailureCategory,
      rootCause: parsed.rootCause,
      suggestedFix: parsed.suggestedFix,
      confidence: parsed.confidence,
    };
  } catch {
    // If parsing fails, return a basic analysis
    return fallbackAnalysis(failure);
  }
}

export function fallbackAnalysis(failure: TestFailure): FailureAnalysis {
  const error = failure.error.toLowerCase();
  const stack = (failure.stack || '').toLowerCase();

  // Pattern matching for common failures
  if (error.includes('timed out') || error.includes('timeout')) {
    return {
      failure,
      category: 'TIMEOUT',
      rootCause: 'Element or operation took too long to complete',
      suggestedFix: 'Increase timeout, check for slow network, or verify element exists',
      confidence: 'high',
    };
  }

  if (error.includes('not visible') || error.includes('visibility')) {
    return {
      failure,
      category: 'NOT_VISIBLE',
      rootCause: 'Element exists but is not visible in the viewport',
      suggestedFix: 'Use { force: true } or scroll element into view before interaction',
      confidence: 'high',
    };
  }

  if (error.includes('detached') || error.includes('no longer attached')) {
    return {
      failure,
      category: 'DETACHED',
      rootCause: 'Element was removed from DOM during test execution',
      suggestedFix: 'Re-query element after DOM changes or wait for stable state',
      confidence: 'high',
    };
  }

  if (error.includes('401') || error.includes('403') || error.includes('unauthorized') || error.includes('forbidden')) {
    return {
      failure,
      category: 'AUTH_ERROR',
      rootCause: 'Authentication or authorization failure',
      suggestedFix: 'Check login state, tokens, or API credentials',
      confidence: 'high',
    };
  }

  if (error.includes('500') || error.includes('502') || error.includes('503') || error.includes('api') || error.includes('request failed')) {
    return {
      failure,
      category: 'API_ERROR',
      rootCause: 'Backend API returned an error',
      suggestedFix: 'Check API health, mock responses, or verify test data',
      confidence: 'medium',
    };
  }

  if (error.includes('expected') || error.includes('assert') || error.includes('should')) {
    return {
      failure,
      category: 'ASSERTION',
      rootCause: 'Test assertion did not match expected value',
      suggestedFix: 'Verify expected values or check if application behavior changed',
      confidence: 'medium',
    };
  }

  if (error.includes('network') || error.includes('fetch') || error.includes('xhr')) {
    return {
      failure,
      category: 'NETWORK',
      rootCause: 'Network request failed',
      suggestedFix: 'Check network connectivity, CORS, or mock network requests',
      confidence: 'medium',
    };
  }

  if (error.includes('element') && (error.includes('found') || error.includes('exist'))) {
    return {
      failure,
      category: 'SELECTOR',
      rootCause: 'Element selector did not match any elements',
      suggestedFix: 'Update selector or verify element exists in DOM',
      confidence: 'medium',
    };
  }

  return {
    failure,
    category: 'UNKNOWN',
    rootCause: 'Unable to categorize this failure automatically',
    suggestedFix: 'Review error message and stack trace manually',
    confidence: 'low',
  };
}
