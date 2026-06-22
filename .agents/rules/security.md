---
trigger: always_on
---

## Security
### Security Guidelines
- Validate and sanitize all user inputs from external sources.
- NEVER hardcode secrets (API keys, passwords) in the codebase. Use environment variables.
- Use parameterized queries for all database access — never concatenate user input into SQL, command strings, or template expressions.
- If you detect a hardcoded secret, stop immediately and prompt the user to remove it.
- Use parameterized queries or ORMs to prevent SQL injection.
- Ensure code handles edge cases and failures gracefully, not just the happy path.

### Node.js Security
- Use `node:crypto` for secure random values and hashing — never roll your own.
- Never use `eval()`, `Function()`, or `vm.runInNewContext()` with untrusted input.
- Sanitize file paths with `path.resolve()` and `path.normalize()` to prevent directory traversal.
- Set HTTP security headers (`Content-Security-Policy`, `X-Frame-Options`, `Strict-Transport-Security`) on all responses.
- Use `node:crypto` for secure random values and hashing — never implement custom cryptography.
- Prevent prototype pollution by using `Object.create(null)` for lookup maps or freezing objects.
- Use the `--permission` flag (Node 20+) for filesystem and network access restrictions.
- Never use `eval()`, `Function()`, or `vm.runInNewContext()` with untrusted input — these enable code injection.
- Set `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, and `Strict-Transport-Security` headers on all HTTP responses.
