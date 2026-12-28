<p align="center"><img src="https://browserpair.com/mark.svg" width="72" alt="BrowserPair logo"></p>

# BrowserPair integrations

Connect AI agents to **your own signed-in Chrome** using [BrowserPair](https://browserpair.com). BrowserPair provides a hosted remote MCP server, OAuth sign-in, browser permissions and verified task results. This repository contains **public client integration packages and setup guides**, not the private BrowserPair application source.

[**GitHub MCP Registry**](https://github.com/mcp/com.browserpair/browserpair) · [**ChatGPT plugin**](https://chatgpt.com/plugins/plugin_asdk_app_6ac5859a310c8191b959b4cfd69b2668) · [Chrome extension](https://chromewebstore.google.com/detail/browserpair-%E2%80%93-let-ai-agen/agdomhjeahcbelohnmjmbldeldclnoof) · [Documentation](https://docs.browserpair.com/) · [BrowserPair app](https://app.browserpair.com/)

## Get started

1. Install the [Chrome extension](https://chromewebstore.google.com/detail/browserpair-%E2%80%93-let-ai-agen/agdomhjeahcbelohnmjmbldeldclnoof) and pair the Chrome profile you want to use in the [BrowserPair app](https://app.browserpair.com/).
2. Choose your client below. In ChatGPT, open the published plugin and select **Connect**; other MCP clients can use their own OAuth connection setup.
3. Sign in to BrowserPair, review the requesting client and browser, and approve the connection. Then run the [read-only acceptance test](docs/connection-and-testing.md).

## Published listings

| Listing | Link | Status |
| --- | --- | --- |
| GitHub MCP Registry | [BrowserPair MCP server](https://github.com/mcp/com.browserpair/browserpair) | Active registry version 1.1.0; links to this repository as its integration source |
| ChatGPT | [Published BrowserPair plugin](https://chatgpt.com/plugins/plugin_asdk_app_6ac5859a310c8191b959b4cfd69b2668) | Published; connect using OAuth, without manually adding an MCP server |
| Chrome Web Store | [BrowserPair extension](https://chromewebstore.google.com/detail/browserpair-%E2%80%93-let-ai-agen/agdomhjeahcbelohnmjmbldeldclnoof) | Public listing; current version and update date are shown on the verified store page |

An approved Registry listing, a published ChatGPT plugin and a client's personal MCP connection are **different distribution channels**. The Registry entry does not install the Chrome extension or authorize your browser. Registry preview pages may lag behind the latest README in this repository.

## Other client packages and connection guides

| Client | Installation or guide | Availability |
| --- | --- | --- |
| Claude / Codex / other MCP clients | [Remote MCP setup](https://docs.browserpair.com/connect-ai-app), plus [common acceptance](docs/connection-and-testing.md) | OAuth connection where supported by the client; check its current configuration syntax |
| Cursor | [`plugins/browserpair/`](plugins/browserpair/) | Package available here; Cursor Marketplace listing not independently verified |
| Gemini / Gemini CLI | [Gemini guide](docs/gemini.md) · `gemini-extension.json` | CLI package available; consumer app directory approval not verified |
| Kimi / Kimi Code | [Kimi guide](docs/kimi.md) · `kimi.plugin.json` | Personal/CLI package available; official directory approval not verified |
| Grok / Grok Build | [Grok guide](docs/grok.md) · `.grok-plugin/` | Package available; official directory approval not verified |
| Perplexity | [Perplexity guide](docs/perplexity.md) · `plugin.json` | Custom import instructions; directory approval not verified |
| Mistral Le Chat / Vibe | [Mistral guide](docs/mistral.md) | Custom MCP connection instructions; directory approval not verified |
| Manus | [Manus guide](docs/manus.md) | Custom MCP connection instructions; directory approval not verified |
| OpenClaw | [Bundle and setup guide](openclaw/README.md) · [ClawHub skill](https://clawhub.ai/browserpair-dev/skills/browserpair) | Separate declarative plugin bundle; the skill listing is not proof of plugin publication |
| Kilo Code | [MCP catalog configuration and guide](kilo/README.md) | Native OAuth tested; external PR #907 submitted |
| n8n | [REST node and MCP setup](n8n-nodes-browserpair/) | [npm 0.1.0 published](https://www.npmjs.com/package/n8n-nodes-browserpair); live n8n acceptance passed; verified-node review separate |
| Activepieces | [Independent community piece](activepieces-piece-browserpair/) | [npm 0.0.1 published](https://www.npmjs.com/package/@browserpair/piece-browserpair); Community Edition engine test passed; official catalogue approval separate |
| Hermes Agent | [Direct remote OAuth MCP setup](docs/hermes.md) | Current CLI configuration and unauthenticated discovery tested; synthetic fixture passed; authenticated live account flow not tested; legacy catalog retired |
| OpenCode | [Native V2 MCP setup and V1 guide](opencode/README.md) | Native V2 configuration and OAuth initiation tested; authenticated live BrowserPair V2 flow not tested; previous V1 OAuth evidence is separate |

A package existing here is **not** proof of an external marketplace listing or an end-to-end OAuth test. Check the linked guide and the client's current capabilities before installing.

## Integration status

Registry and store evidence was refreshed on 26 December 2026: the [official MCP registry record](https://registry.modelcontextprotocol.io/v0.1/servers?search=com.browserpair/browserpair&limit=10) marks 1.1.0 active and latest; the Chrome Web Store lists 0.5.22; the npm registry lists n8n 0.1.0 and Activepieces 0.0.1 as latest. Registry, extension and client package versions are independent. Check the installed extension version and the applicable registry for later releases; a store listing is not proof every installed browser has updated. Package publication is not official marketplace approval. The external catalogue proposals for [Kilo](https://github.com/Kilo-Org/kilo-marketplace/pull/907), [Grok Build](https://github.com/xai-org/plugin-marketplace/pull/2218), [Cline](https://github.com/cline/marketplace/pull/524) and [MiniMax Code](https://github.com/MiniMax-AI/MiniMax-Code-Plugins/pull/87) were still open on 26 December 2026. Follow the upstream PR for the current review status; these are proposals, not listings. On 27 December 2026, the legacy [Hermes Agent #162677](https://github.com/NousResearch/hermes-agent/pull/162677) and [OpenCode V1 #67638](https://github.com/anomalyco/opencode/pull/67638) proposals were closed without merge after their respective catalogue submission routes were retired. Use the current direct MCP guides for [Hermes Agent](docs/hermes.md) and [OpenCode V2](opencode/README.md) instead; these do not require catalogue acceptance.

Call `tools/list` first. OAuth-connected clients use named action tools; agent-key MCP clients use `task_respond` with an action object. ChatGPT's published plugin exposes a narrower surface (no WebMCP pass-through or batch tool); do not assume another client's tools are available. Never invent tools, refs or interaction generations. Use a fresh view for mutations and ref-scoped operations. Read-only search and unscoped extraction may answer from a newer delivered view; follow the returned guidance and use that view’s generation for subsequent actions. Use BrowserPair only when the user explicitly selects it for the current task. If the connection advertises `send_feedback`, prepare a short, scrubbed report without personal data, private page content, full URLs or secrets, show it to the user, and ask for explicit permission before sending it to BrowserPair. Never send without approval, even when scrubbed. Feedback does not use task credits or perform a browser action.

An accepted browser task normally uses one monthly credit; a task cancelled or blocked before any page action does not consume a monthly credit (see the [changelog](https://browserpair.com/changelog/)). Use the same idempotency key and identical request after a lost creation response. Individual browser actions are not separately charged by BrowserPair. Check [pricing](https://browserpair.com/pricing/) and account usage before starting a new task.

## Connect a generic MCP client

BrowserPair's remote MCP server supports OAuth. For a client that accepts an `mcpServers` configuration like the one in this repository's root `.mcp.json`:

```json
{
  "mcpServers": {
    "browserpair": {
      "type": "http",
      "url": "https://mcp.browserpair.com/mcp"
    }
  }
}
```

The service supports both this explicit resource and the root URL `https://mcp.browserpair.com` used by the MCP registry. Discovery must match the configured resource exactly. Use the configuration syntax your client documents; do not assume configuration keys are interchangeable. The [shared connection checklist](docs/connection-and-testing.md) describes the well-known OAuth metadata for each resource. For full instructions see [Remote MCP documentation](https://docs.browserpair.com/remote-mcp) and the [connection test](docs/connection-and-testing.md).

## Repository layout

| Path | Purpose |
| --- | --- |
| `plugin.json`, `.mcp.json`, `skills/` | Portable root plugin and remote MCP configuration (used by importers such as Perplexity) |
| `gemini-extension.json`, `BROWSERPAIR.md` | Gemini CLI integration and context |
| `kimi.plugin.json`, `.grok-plugin/` | Kimi and Grok Build package metadata |
| `.cursor-plugin/`, `plugins/browserpair/` | Cursor marketplace entry and bundled plugin |
| `openclaw/` | OpenClaw bundle with BrowserPair skill and remote OAuth MCP definition |
| `kilo/`, `opencode/` | Native client remote OAuth setup |
| `n8n-nodes-browserpair/`, `activepieces-piece-browserpair/` | Independent community packages with REST Agent Key credentials, tests and reproducible package checks |
| `docs/` | Platform-specific guides and the shared acceptance test |
| `scripts/validate_integrations.py` | Offline manifest, path and Skill-consistency checks |

Some files deliberately appear in more than one package: `skills/browserpair/SKILL.md` and `plugins/browserpair/skills/browserpair/SKILL.md` must stay identical. **Do not move or delete root manifests or plugin directories** without validating each client's installation format. These paths are part of the distributable packages.

## Contribute and verify

Run `python3 scripts/validate_integrations.py` before submitting changes. GitHub Actions runs the same check on pull requests and updates to `main`. The script validates JSON, referenced package files, MCP endpoint formats, both Skill copies and documentation links. It cannot prove live OAuth compatibility or marketplace publication: test those separately with the [acceptance checklist](docs/connection-and-testing.md).

**Privacy and safety:** The connected Chrome profile keeps its signed-in sessions; browser observations and results can reach the connected AI app. Respect BrowserPair Permissions, confirmations and website policies. Never commit credentials, cookies or user data. [Security](https://browserpair.com/security) · [Privacy](https://browserpair.com/privacy) · [Support](https://browserpair.com/support) · [Product hub](https://github.com/BrowserPair/browserpair)

Source updates in this repository do not automatically update versions already installed from external registries. Check the installed version and the relevant catalogue before using a packaged client.

Protected observation categories are not disclosed by the external MCP or REST APIs, in either permission mode. Complete required sensitive user steps in Chrome, not in chat. See [Sensitive access](https://docs.browserpair.com/sensitive-access).
