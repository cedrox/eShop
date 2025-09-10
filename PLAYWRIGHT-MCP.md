
# MCP for playwright

## Usefull links
https://playwright.dev/dotnet/agents/playwright-mcp-explore-and-test

https://playwright.dev/agents/playwright-mcp-browser-automation

https://playwright.dev/agents/playwright-mcp-generating-tests

https://github.com/microsoft/playwright-mcp



## how to run the tests

### Demo 1: workflow base on Scenario 
1. Create a file called BrowseItemTest.spec.ts in the e2e directory
2. Add the following header comments to the file as a comment. Ideally using GHERKIN syntax for the scenario
```
/**
 * @file BrowseItemTest.spec.ts
 * @description This test verifies that a user can browse items on the eShop application.
 * 
 * Scenario: User browses items on the eShop application
 * Given the user is on the home page
 * When the user navigates to the "Electronics" category
 * Then the user should see a list of electronic items
 * When the user selects an item from the list
 * Then the user should see the item details page
 */
```
3. Start the MCP server
4. Use the context file generate_tests.prompt.md and the file you created before.5. Use the prompt:
Follow instructions in generate_tests.prompt.md.
Generate a Playwright test for the following scenario
FilterItems
6. Once the test is generated, update the file playwright.config.ts to include the new test file in the testMatch "e2e tests logged in" or "e2e tests without logged in" section


### Demo 2: exploratory and edge case testing

1. Use the context file explore_tests.prompt.md
2. Start the MCP server and the aspire application
3. Use the prompt: 
         Explore https://localhost:7298/
4. test in your browser and continue to iterate to discover new scenarios and edge cases not covered by existing tests.