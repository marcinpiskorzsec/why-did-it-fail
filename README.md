# 🔍 Why Did It Fail

AI-powered test failure diagnosis using GitHub Copilot. Automatically analyzes Cypress test failures and provides root cause analysis with suggested fixes.

## Features

- 🤖 **AI-Powered Analysis** - Uses GitHub Copilot to understand failure patterns
- 📊 **Smart Categorization** - Groups failures by type (Timeout, Auth, API, etc.)
- 💡 **Actionable Suggestions** - Provides specific fix recommendations
- 📝 **Markdown Reports** - Generates readable failure analysis reports
- 🔄 **Fallback Mode** - Pattern-based analysis when AI is unavailable

## Usage

Add to your GitHub Actions workflow:

```yaml
- name: Analyze Test Failures
  uses: secuis/why-did-it-fail@v1
  with:
    reports-dir: 'cypress/reports'
    github-token: ${{ secrets.GITHUB_TOKEN }}
```

### Inputs

| Input | Description | Required | Default |
|-------|-------------|----------|---------|
| `reports-dir` | Directory containing Mochawesome JSON reports | No | `cypress/reports` |
| `github-token` | GitHub token for Copilot API access | Yes | - |
| `output-file` | Path to write the analysis markdown file | No | `failure-analysis.md` |
| `use-fallback` | Use pattern-based fallback if AI is unavailable | No | `true` |

### Outputs

| Output | Description |
|--------|-------------|
| `analysis` | The failure analysis in markdown format |
| `failures-count` | Number of failures detected |
| `has-failures` | Whether any failures were detected (`true`/`false`) |

## Example Workflow

```yaml
name: Tests with Failure Analysis

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Run Cypress Tests
        uses: cypress-io/github-action@v6
        continue-on-error: true
        with:
          record: false

      - name: Analyze Failures
        if: always()
        uses: secuis/why-did-it-fail@v1
        id: analysis
        with:
          reports-dir: 'cypress/reports'
          github-token: ${{ secrets.GITHUB_TOKEN }}

      - name: Comment on PR
        if: steps.analysis.outputs.has-failures == 'true' && github.event_name == 'pull_request'
        uses: actions/github-script@v7
        with:
          script: |
            github.rest.issues.createComment({
              issue_number: context.issue.number,
              owner: context.repo.owner,
              repo: context.repo.repo,
              body: `${{ steps.analysis.outputs.analysis }}`
            })
```

## Failure Categories

| Category | Description |
|----------|-------------|
| ⏱️ TIMEOUT | Element or operation took too long |
| 👁️ NOT_VISIBLE | Element exists but isn't visible |
| 🔌 DETACHED | Element removed from DOM during test |
| 🌐 API_ERROR | Backend API returned an error |
| 🔐 AUTH_ERROR | Authentication/authorization failure |
| ❌ ASSERTION | Test assertion didn't match |
| 📡 NETWORK | Network request failed |
| 🎯 SELECTOR | Element selector didn't match |
| ❓ UNKNOWN | Couldn't categorize automatically |

## Development

```bash
# Install dependencies
npm install

# Build the action
npm run build

# Run locally (for testing)
npm run dev
```

## Requirements

- Node.js 20+
- Mochawesome report format (JSON)
- GitHub Copilot access (for AI analysis)

## License

MIT
