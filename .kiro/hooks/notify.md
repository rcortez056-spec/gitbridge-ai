# Hook: notify

## Trigger
Fires after every successful Slack forward.

## Purpose
Logs a structured audit entry to stdout so the event history is inspectable without a database. Future versions can pipe this to a file or external log sink.

## Hook Logic
```
on: webhook_forwarded
  log: { timestamp, event_type, repo, action, forwarded, slack_status }
```

## Example Output
```json
{
  "timestamp": "2026-11-20T21:00:00.000Z",
  "event_type": "pull_request",
  "repo": "rcortez056-spec/gitbridge-ai",
  "action": "opened",
  "forwarded": true,
  "slack_status": 200
}
```

## Configuration
No additional configuration required. Hook is active by default.
