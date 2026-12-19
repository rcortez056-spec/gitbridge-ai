# GitBridge AI

> An autonomous, low-overhead event bridge that stitches together GitHub repositories and Slack communication channels using Kiro's spec-driven development environment.

Built for **Kiroween 2026** — Frankenstein category.

[Live demo (simulated, runs in the browser)](https://ramoncortezai-demos.vercel.app/gitbridge-demo.html)

---

## What It Does

GitBridge AI eliminates the fragmentation between code repositories and team collaboration tools. Traditional webhook integrations require brittle, heavyweight backend servers just to handle simple notifications. GitBridge AI leverages spec-driven agent logic to ingest raw JSON webhook payloads, execute strict schema validation, filter out event noise, and forward high-signal telemetry (pull requests, issues, and commit events) to Slack — with zero latency and zero dependencies.

## Architecture

```
GitHub Webhook → POST /webhook
  ├── HMAC-SHA256 Signature Verification
  ├── Payload Schema Validation
  ├── Noise Filter (high-signal events only)
  ├── Slack Block Kit Message Formatter
  └── Slack Incoming Webhook → Your Channel
```

## High-Signal Events

| Event | Actions |
|---|---|
| `push` | All commits |
| `pull_request` | opened, closed, merged, reopened |
| `issues` | opened, closed, reopened |
| `issue_comment` | created |

Everything else is filtered and logged — not forwarded.

## Tech Stack

- **Core Logic:** Kiro Spec-Driven Environment, Node.js (stdlib only — no npm packages)
- **Integrations:** GitHub Webhooks API, Slack Incoming Webhooks API
- **Version Control:** GitHub (`rcortez056-spec/gitbridge-ai`)

## Getting Started

### Prerequisites
- Node.js 18+
- A Slack Incoming Webhook URL ([create one here](https://api.slack.com/messaging/webhooks))
- A GitHub repository with webhook access

### Installation

```bash
git clone https://github.com/rcortez056-spec/gitbridge-ai.git
cd gitbridge-ai
```

No `npm install` needed — zero external dependencies.

### Configuration

Set environment variables before running (`.env.example` lists them):

```bash
export PORT=3000
export SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
export GITHUB_SECRET=your_github_webhook_secret
```

### Run

```bash
node index.js
```

You should see:
```
[GitBridge AI] Listening on port 3000
[GitBridge AI] POST /webhook  |  GET /health
```

### Health Check

```bash
curl http://localhost:3000/health
# → {"status":"ok","service":"GitBridge AI","version":"1.0.0"}
```

### Configure GitHub Webhook

1. Go to your GitHub repo → Settings → Webhooks → Add webhook
2. Set Payload URL to `https://your-server.com/webhook`
3. Set Content type to `application/json`
4. Set Secret to match your `GITHUB_SECRET`
5. Select: Push, Pull requests, Issues, Issue comments

### Deploy (Render.com — free tier)

1. Fork or push this repo to GitHub
2. Create a new Web Service on [render.com](https://render.com)
3. Connect your repo, set runtime to Node, start command `node index.js`
4. Add environment variables in Render dashboard
5. Use the generated `.onrender.com` URL as your GitHub webhook URL

## Kiro Usage

This project was built entirely using Kiro's spec-driven development workflow:

- **Spec** (`.kiro/specs/gitbridge.md`): Defined all functional and non-functional requirements before writing a single line of code. Kiro used the spec to scaffold the initial implementation and suggest the noise-filtering architecture.
- **Hooks** (`.kiro/hooks/notify.md`): Defined the audit log pattern. Kiro automated the structured logging format consistently across all forwarding paths.
- **Steering** (`.kiro/steering.md`): Kept Kiro within the zero-dependency constraint. Without steering, Kiro suggested adding Express and Axios — the steering doc locked it to stdlib only across all sessions.

## License

MIT — see [LICENSE](LICENSE)

---

*Built by Ramon Cortez, AI Architect — San Diego*  
*"Building structured, scalable systems today to power the autonomous transformations of tomorrow."*
