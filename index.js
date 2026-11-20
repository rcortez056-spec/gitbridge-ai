/**
 * GitBridge AI — Autonomous GitHub-to-Slack Event Bridge
 * Built with Kiro spec-driven development
 * Author: Ramon Cortez, AI Architect
 * License: MIT
 */

const http = require('http');
const https = require('https');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const SLACK_WEBHOOK_URL = process.env.SLACK_WEBHOOK_URL || '';
const GITHUB_SECRET = process.env.GITHUB_SECRET || '';

// ── NOISE FILTER ──────────────────────────────────────────────
const HIGH_SIGNAL_EVENTS = ['push', 'pull_request', 'issues', 'issue_comment'];
const HIGH_SIGNAL_ACTIONS = ['opened', 'closed', 'merged', 'reopened', 'created'];

function isHighSignal(eventType, payload) {
  if (!HIGH_SIGNAL_EVENTS.includes(eventType)) return false;
  if (payload.action && !HIGH_SIGNAL_ACTIONS.includes(payload.action)) return false;
  return true;
}

// ── SCHEMA VALIDATION ─────────────────────────────────────────
function validatePayload(eventType, payload) {
  if (!payload || typeof payload !== 'object') return false;
  if (!payload.repository) return false;
  if (eventType === 'push' && !Array.isArray(payload.commits)) return false;
  if (eventType === 'pull_request' && !payload.pull_request) return false;
  if (eventType === 'issues' && !payload.issue) return false;
  return true;
}

// ── SIGNATURE VERIFICATION ────────────────────────────────────
function verifySignature(body, signature) {
  if (!GITHUB_SECRET) return true;
  if (!signature) return false;
  const hmac = crypto.createHmac('sha256', GITHUB_SECRET);
  hmac.update(body, 'utf8');
  const digest = 'sha256=' + hmac.digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(signature));
  } catch {
    return false;
  }
}

// ── MESSAGE FORMATTER ─────────────────────────────────────────
function formatSlackMessage(eventType, payload) {
  const repo = payload.repository?.full_name || 'unknown';
  const sender = payload.sender?.login || 'unknown';

  if (eventType === 'push') {
    const branch = (payload.ref || '').replace('refs/heads/', '') || 'unknown';
    const count = payload.commits?.length || 0;
    const msg = payload.commits?.[0]?.message || '(no message)';
    return {
      text: `🔀 Push to ${repo}`,
      blocks: [{
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `🔀 *Push on \`${branch}\`* — <https://github.com/${repo}|${repo}>\n*${count} commit(s)* by *${sender}*\n> ${msg.split('\n')[0].slice(0, 100)}`
        }
      }]
    };
  }

  if (eventType === 'pull_request') {
    const pr = payload.pull_request;
    const action = payload.action;
    const emoji = action === 'opened' ? '🟢' : (pr.merged ? '🟣' : '🔴');
    return {
      text: `${emoji} PR ${action}: ${pr.title}`,
      blocks: [{
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `${emoji} *PR ${action}* — <https://github.com/${repo}|${repo}>\n<${pr.html_url}|${pr.title}> by *${sender}*`
        }
      }]
    };
  }

  if (eventType === 'issues') {
    const issue = payload.issue;
    const action = payload.action;
    const emoji = action === 'opened' ? '🐛' : action === 'closed' ? '✅' : '📝';
    return {
      text: `${emoji} Issue ${action}: ${issue.title}`,
      blocks: [{
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `${emoji} *Issue ${action}* — <https://github.com/${repo}|${repo}>\n<${issue.html_url}|${issue.title}> by *${sender}*`
        }
      }]
    };
  }

  if (eventType === 'issue_comment') {
    const issue = payload.issue;
    const comment = payload.comment;
    const preview = (comment.body || '').slice(0, 120);
    return {
      text: `💬 Comment on: ${issue.title}`,
      blocks: [{
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `💬 *Comment* on <${issue.html_url}|${issue.title}> — <https://github.com/${repo}|${repo}> by *${sender}*\n> ${preview}${comment.body.length > 120 ? '...' : ''}`
        }
      }]
    };
  }

  return null;
}

// ── SLACK FORWARDER ───────────────────────────────────────────
function sendToSlack(message) {
  return new Promise((resolve, reject) => {
    if (!SLACK_WEBHOOK_URL) {
      console.log('[GitBridge] No SLACK_WEBHOOK_URL — logging locally:');
      console.log(JSON.stringify(message, null, 2));
      return resolve({ status: 'logged' });
    }

    const body = JSON.stringify(message);
    const url = new URL(SLACK_WEBHOOK_URL);
    const options = {
      hostname: url.hostname,
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body)
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

// ── HTTP SERVER ───────────────────────────────────────────────
const server = http.createServer((req, res) => {

  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ status: 'ok', service: 'GitBridge AI', version: '1.0.0' }));
  }

  if (req.method !== 'POST' || req.url !== '/webhook') {
    res.writeHead(404);
    return res.end('Not found');
  }

  const eventType = req.headers['x-github-event'];
  const signature = req.headers['x-hub-signature-256'];

  if (!eventType) {
    res.writeHead(400);
    return res.end('Missing X-GitHub-Event header');
  }

  let body = '';
  req.on('data', chunk => body += chunk);
  req.on('end', async () => {

    if (!verifySignature(body, signature)) {
      console.warn('[GitBridge] Invalid signature — rejected');
      res.writeHead(401);
      return res.end('Invalid signature');
    }

    let payload;
    try {
      payload = JSON.parse(body);
    } catch {
      res.writeHead(400);
      return res.end('Invalid JSON');
    }

    if (!validatePayload(eventType, payload)) {
      console.log(`[GitBridge] Schema invalid: ${eventType}`);
      res.writeHead(200);
      return res.end(JSON.stringify({ ok: true, forwarded: false, reason: 'schema_invalid' }));
    }

    if (!isHighSignal(eventType, payload)) {
      console.log(`[GitBridge] Low signal filtered: ${eventType}/${payload.action || 'n/a'}`);
      res.writeHead(200);
      return res.end(JSON.stringify({ ok: true, forwarded: false, reason: 'low_signal' }));
    }

    const message = formatSlackMessage(eventType, payload);
    if (!message) {
      res.writeHead(200);
      return res.end(JSON.stringify({ ok: true, forwarded: false, reason: 'no_message' }));
    }

    try {
      const result = await sendToSlack(message);
      console.log(`[GitBridge] Forwarded ${eventType} → Slack (${result.status})`);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, event: eventType, forwarded: true }));
    } catch (err) {
      console.error('[GitBridge] Slack error:', err.message);
      res.writeHead(500);
      res.end('Slack forward failed');
    }
  });
});

server.listen(PORT, () => {
  console.log(`[GitBridge AI] Listening on port ${PORT}`);
  console.log(`[GitBridge AI] POST /webhook  |  GET /health`);
});
