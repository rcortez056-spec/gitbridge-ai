# Spec: GitBridge AI

## Overview
GitBridge AI is an autonomous event bridge that ingests raw GitHub webhook payloads, applies strict schema validation and noise filtering, and forwards only high-signal telemetry to Slack channels — with zero backend overhead.

## Problem
Traditional webhook integrations require brittle, heavyweight backend servers to handle simple notifications. Teams drown in low-signal events (branch creations, label changes, status pings) while missing the high-signal ones that actually require attention.

## Solution
A lean Node.js HTTP server that:
1. Receives all GitHub webhook events at `POST /webhook`
2. Verifies HMAC-SHA256 signatures to prevent spoofing
3. Validates payload schemas per event type
4. Filters out low-signal noise (only push, pull_request, issues, issue_comment pass)
5. Formats clean, actionable Slack Block Kit messages
6. Forwards to Slack Incoming Webhook URL

## Requirements

### Functional
- [ ] Accept POST requests at `/webhook` with GitHub event headers
- [ ] Verify `X-Hub-Signature-256` HMAC signature when `GITHUB_SECRET` is set
- [ ] Validate payload schema per event type (push, pull_request, issues, issue_comment)
- [ ] Filter events by type and action — only high-signal events forwarded
- [ ] Format Slack Block Kit messages with repo link, actor, and event summary
- [ ] POST formatted message to `SLACK_WEBHOOK_URL`
- [ ] Log all filtered and forwarded events to stdout
- [ ] Expose `GET /health` endpoint returning `{ status: "ok" }`

### Non-Functional
- [ ] No external dependencies (stdlib only)
- [ ] Response time under 500ms for all requests
- [ ] Handle malformed JSON without crashing
- [ ] Support `PORT`, `SLACK_WEBHOOK_URL`, `GITHUB_SECRET` via environment variables

## Data Flow
```
GitHub → POST /webhook
  → verify signature
  → validate schema
  → noise filter
  → format Slack message
  → POST to Slack webhook
  → log result
```

## Environment Variables
| Variable | Required | Description |
|---|---|---|
| `PORT` | No | Server port (default: 3000) |
| `SLACK_WEBHOOK_URL` | Yes (for Slack) | Slack Incoming Webhook URL |
| `GITHUB_SECRET` | Recommended | Webhook secret for signature verification |

## High-Signal Event Matrix
| Event | Actions forwarded |
|---|---|
| `push` | all pushes |
| `pull_request` | opened, closed, reopened, merged |
| `issues` | opened, closed, reopened |
| `issue_comment` | created |
