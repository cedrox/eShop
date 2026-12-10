---
name: explore-tests
description: Explore one key eShop website functionality and create a novel exploratory Playwright test. Use when asked to explore the site or discover and test an uncovered scenario.
---

# Explore and Test Website Functionality

Explore a business-critical eShop journey in the real UI with Playwright MCP.
Collect evidence for reproducible defects and use the generated Playwright code to propose or implement regression tests.

## Before opening the browser

1. Read `playwright.config.ts` for the configured `baseURL` and review `e2e/` for existing coverage.
2. Check for running local AppHosts with `aspire ps --non-interactive` or Aspire MCP `list_apphosts`. If eShop is already running, reuse it without restarting or stopping it. If detection fails, verify the instance status before deciding to start anything.
3. Only if eShop is not running, start its AppHost with `aspire start --non-interactive --apphost .\src\eShop.AppHost\eShop.AppHost.csproj` (add `--isolated` in a Git worktree). Wait for `webapp` with `aspire wait webapp --non-interactive --apphost .\src\eShop.AppHost\eShop.AppHost.csproj` and use the storefront endpoint reported by Aspire. Check for port conflicts instead of stopping unrelated instances.

## Explore and reproduce

1. Use Playwright MCP to inspect the accessibility snapshot, choose an uncovered journey or edge case, and interact with the actual UI. Respect any interaction limit, reserving calls to reproduce findings, capture evidence, and close the browser.
2. Avoid destructive actions and application source changes. Reproduce each suspected defect from a known starting state before reporting it as confirmed.
3. Record the URL, steps, expected and actual behavior, severity, and evidence (such as a screenshot or paired accessibility snapshots). Distinguish confirmed findings from untested scenarios and environment issues.
4. Close the exploration browser. Stop only an Aspire AppHost started for this task, after any requested test run.

## Generate regressions

Reuse the Playwright code and semantic locators emitted by MCP interactions. If the Playwright [Test Agent Generator](https://playwright.dev/docs/test-agents) is available and executable tests are requested, give it the confirmed steps and expected outcomes. Otherwise use the MCP-generated actions or [Playwright codegen](https://playwright.dev/docs/codegen); do not repeat browser actions solely for recording if that would exceed the interaction budget.

When asked only for proposals, report test steps and assertions without adding or executing tests. For requested test files, write TypeScript tests in `e2e/exploratory/`, use relative URLs and auto-retrying assertions, and verify the configured test project will reuse the running storefront rather than launch a second AppHost. Run only the new tests. A regression exposing an unfixed defect should fail on the expected assertion; do not change the assertion to accept the defect.
