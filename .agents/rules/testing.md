---
trigger: always_on
---

## Testing
### Jest
- Use `describe` blocks to group tests by unit (e.g., controller or function) and `it` for individual cases.
- Set up repeatable fixtures in `beforeEach`, like instantiating subjects with mocks.
- Mock request/response objects and dependencies for isolation.
- Assert on mock interactions with `toHaveBeenCalledWith` and matchers like `expect.any()`.
- Mark async tests as `async` in `it` blocks.
- Group tests logically in `describe` to mirror production code structure and aid debugging.
- Use `beforeEach` over `beforeAll` for state reset, preventing test interference from shared setup.
- Create mocks with `jest.fn()` to return values and verify exact arguments in calls.
- Prefer `expect(res.status).toHaveBeenCalledWith(200)` for HTTP response validation in controller tests.
- Leverage `expect.any(Type)` for flexible assertions on dynamic data like arrays.

### React Testing Library
- For TypeScript: Structure tests with describe('ComponentName') and it('descriptive scenario') blocks.
- Render components via render(<ComponentName prop="value" />) and query elements using screen.getByRole('button') or screen.getByText('text').
- Simulate interactions with const user = userEvent.setup(); await user.click(screen.getByRole('button')).
- Assert presence or state with expect(screen.getByText('expected')).toBeInTheDocument().
- Create mock handler functions and verify calls with expect(mockFn).toHaveBeenCalledWith(expectedArgs).
- For TypeScript: Clear all mocks in beforeEach to ensure test isolation and consistent starting state.
- Handle async behavior with waitFor(() => expect(element).toBeInTheDocument()) for updates after interactions.
- Prefer accessible queries like getByRole over getByTestId to mimic real user behavior and improve test resilience.
- Render with required props or context to match real usage and avoid default prop issues.
- Combine multiple assertions in a single test for related user flows.

### Playwright
- Use Playwright for E2E, integration, and browser tests simulating user interactions.
- Write tests in TypeScript for type-safe selectors, actions, and assertions.
- Run tests via `npx playwright test` or npm scripts for local and CI execution.
- Test across Chromium, Firefox, and WebKit browsers for cross-browser reliability.
- Configure playwright.config.ts with baseURL, viewport sizes, and timeouts to match production environments and reduce flakiness.
- Leverage auto-waiting features and expect() assertions for robust, low-maintenance tests without manual sleeps.
- Enable tracing, screenshots, and video capture on failure for efficient debugging of intermittent issues.
- Use getByRole, getByText, or getByTestId locators prioritizing accessibility over fragile selectors.
- Use `beforeEach` for setup and `afterEach` for cleanup — avoid shared mutable state between tests.
