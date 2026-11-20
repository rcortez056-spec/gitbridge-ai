# Steering: GitBridge AI

## Project Context
GitBridge AI is a lean, zero-dependency Node.js webhook bridge. It connects GitHub repositories to Slack channels by filtering raw webhook noise down to high-signal events only.

## Architecture Principles
- **No external dependencies** — stdlib only (http, https, crypto). Keep it that way.
- **Single entry point** — all logic lives in `index.js`. Do not split into multiple files unless the file exceeds 400 lines.
- **Environment-driven config** — all secrets and config via environment variables. Never hardcode.
- **Fail safe** — malformed payloads return 200 with `{ forwarded: false }`, never 500.

## Code Style
- Use `const` for all declarations unless mutation is required.
- Async/await for Slack forwarding, callbacks for HTTP server internals.
- All console output prefixed with `[GitBridge]`.
- Error messages are plain English, no stack traces in production output.

## What NOT to Do
- Do not add npm packages. No express, no axios, no dotenv.
- Do not store events in a database or file.
- Do not add authentication beyond HMAC signature verification.
- Do not forward events that fail schema validation — log and return 200.

## Kiro Usage Notes
- Spec-driven: all features were defined in `.kiro/specs/gitbridge.md` before implementation.
- Hooks: `.kiro/hooks/notify.md` defines the audit log pattern.
- Steering: this document guided all Kiro responses to stay within the zero-dependency constraint.
