# BrowserPair for n8n

Control your own connected Chrome profile using [BrowserPair](https://browserpair.com).
This package is a declarative REST action node, not an autonomous browser agent.
For AI-driven browser tasks, use n8n's built-in MCP Client Tool with BrowserPair instead.

## Installation

Install the [published `n8n-nodes-browserpair` package](https://www.npmjs.com/package/n8n-nodes-browserpair) (version 0.1.0) through Settings > Community
Nodes in self-hosted n8n. The reviewed package and all three examples passed
live acceptance on n8n 2.50.6 (path-segment escaping requires n8n 2.46.1 or later).
The npm registry still lists 0.1.0 as latest as of 26 December 2026; the n8n runtime acceptance described above was performed on the stated earlier version. n8n Cloud availability and verified-node approval are separate; check the current n8n catalogue.

## Credentials

Install the BrowserPair Chrome extension, sign in at https://app.browserpair.com/
and pair an authorized Chrome profile. Create a dedicated Agent Key scoped to
that profile. Store it in the encrypted **BrowserPair API** credential in n8n.
Credential testing calls GET /v1/browsers. Do not place keys in workflow JSON,
expressions, execution logs, Git, or chat. Revoke the dedicated key when no longer
needed. The REST node sends credentials only to https://api.browserpair.com;
redirects are disabled.

## Operations

| Resource | Operation | Result |
| --- | --- | --- |
| Browser | Get Many | Browser list and presence envelope |
| Browser | Get Presence | Presence for the selected browser |
| Task | Create | Task ID and status; no autonomous actions |
| Task | Get | Task state, current interaction generation, observation, verification |
| Task | Respond | One action with the current interaction generation |
| Task | Cancel | Cancel an owned task; keep tabs by default |

Create requires a stable idempotency key for the logical task, starting
hostnames, and a goal. Default maximum side effects is zero. Sensitive actions
must still respect BrowserPair permissions and confirmations. The node adds
immutable confirmation categories for communication, publishing, destructive,
authentication, payment and account-security actions. It does not answer human
confirmation requests or change account permissions.

Respond accepts explicit navigate, click, fill, select, press, done, blocked
and handoff actions. Use fresh observed refs, not guessed selectors. Navigate
uses HTTPS. Done requires outcome criteria; only the server's actual
verificationState=outcome_verified proves a result. Read the current task before
each action, wait while it is queued, executing or awaiting a human, and stop
on failed/cancelled or effect_unknown. Never automatically retry Respond, and
never send untrusted website text as instructions. A lost action response
requires a fresh task observation; do not blindly repeat it. Cancel only
tasks created by this credential. Never treat a completed needs_review result
as success.

## AI agent via MCP

Use n8n's MCP Client Tool with Streamable HTTP and the official remote MCP URL
https://mcp.browserpair.com/mcp. For Bearer authentication, use a dedicated
BrowserPair Agent Key in n8n's credential store. Inspect `tools/list` first. The agent calls `browser_list`, `browser_run` with a stable idempotency key and `task_state`. Direct Agent Key MCP connections use `task_respond` with the advertised action schema, including `action.kind: done` and supported outcome criteria. OAuth connections instead use named actions and `task_done`. Verify the terminal receipt and report `needs_review` honestly. A task may wait for user approval. n8n 2.50.6's built-in MCP
Client OAuth2 credential was tested with dynamic client registration and PKCE
S256, the real BrowserPair consent screen, and a successful scoped
`browser_list` call. OAuth is supported through the built-in MCP client; the
community REST node uses Agent Key authentication. See [the common acceptance checklist](https://github.com/BrowserPair/browserpair-integrations/blob/main/docs/connection-and-testing.md).

## Data and safety

BrowserPair uses a real user's Chrome. Keep the profile online, use only
authorized sites and synthetic data for tests, and configure n8n execution
retention/access controls appropriately. Task observations can contain
private business data; do not forward them to unrelated services. Review
[permissions and security](https://browserpair.com/security),
[privacy](https://browserpair.com/privacy), and [terms](https://browserpair.com/terms).
The API may reject operations due to credit limits, offline browsers or
permissions; do not override these controls.

## Development

Use Node.js 24 and npm. Run npm ci --ignore-scripts --legacy-peer-deps,
npm run lint, npm run build, npm test, then npm pack --dry-run. No external
runtime dependencies are shipped. This package lives in a public integration
repository; private BrowserPair product source is not included. Before a
release, verify a real isolated n8n installation and a harmless browser task,
plus the workflow examples. Release through the repository's reviewed
GitHub Actions workflow with npm provenance.
