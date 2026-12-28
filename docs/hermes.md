# BrowserPair with Hermes Agent

BrowserPair connects an AI client to a Chrome profile you have chosen and paired. Hermes now supports custom remote MCP servers directly. The old optional MCP catalog was removed by [Hermes #148223](https://github.com/NousResearch/hermes-agent/pull/148223); BrowserPair's [legacy manifest proposal](https://github.com/NousResearch/hermes-agent/pull/162677) is closed without a merge. This is a custom connection guide, not a Hermes Marketplace listing.

## Connect

1. Install the [BrowserPair Chrome extension](https://chromewebstore.google.com/detail/browserpair-%E2%80%93-let-ai-agen/agdomhjeahcbelohnmjmbldeldclnoof) and pair the intended Chrome profile in the [BrowserPair app](https://app.browserpair.com/). Keep that profile online. Use an ordinary test profile and Standard mode for initial acceptance.
2. In an interactive Hermes terminal for the agent profile you wish to connect, run:

   ```sh
   hermes mcp add browserpair --url https://mcp.browserpair.com/mcp --auth oauth
   ```

3. Sign in through the browser OAuth flow, review the client and select only the Chrome profiles you intend to authorize. Review the displayed tools and select the needed ones. Do not continue without authentication if OAuth fails.
4. Keep Hermes's own approval gate enabled, including for BrowserPair's potentially write-capable actions:

   ```sh
   hermes config set mcp_servers.browserpair.trust untrusted
   hermes mcp test browserpair
   ```

5. Start a new Hermes session or use `/reload mcp`. Tool names may be namespaced by Hermes, so inspect its advertised tools rather than guessing names.

### Manual configuration and reauthentication

Alternatively, add the following entry to the intended Hermes profile's existing `config.yaml`. Merge it into the existing map rather than replacing unrelated servers. Do not copy tokens or browser storage into config.

```yaml
mcp_servers:
  browserpair:
    url: https://mcp.browserpair.com/mcp
    auth: oauth
    trust: untrusted
```

Run `hermes mcp login browserpair` interactively, then `hermes mcp test browserpair`. Follow Hermes's [remote-host OAuth walkthrough](https://hermesagent.com/docs/user-guide/features/mcp) for local loopback or remote SSH use. A headless profile without cached OAuth tokens cannot silently acquire browser access. If authorization is rejected, keep the server disabled and inspect the server's discovery metadata and client configuration before retrying. Do not substitute an unrelated provider session, paste credentials into chat, or use an unauthenticated fallback.

### If client metadata verification fails

On the tested 27 December 2026 Hermes build, the automatic Client ID Metadata Document (CIMD) flow reached BrowserPair but returned “The app's OAuth client is unknown or its client metadata could not be verified.” In this specific case, use Hermes's documented per-server [Dynamic Client Registration (DCR) fallback](https://hermesagent.com/docs/reference/mcp-config-reference#client-identification-cimd-and-dcr). Keep OAuth and the approval gate enabled; do not fall back to unauthenticated access.

```yaml
mcp_servers:
  browserpair:
    url: https://mcp.browserpair.com/mcp
    auth: oauth
    trust: untrusted
    oauth:
      cimd: false
```

Run `hermes mcp login browserpair` in an interactive terminal and approve only the intended paired Chrome profile. On a remote/headless host, use Hermes's official paste-back prompt for the returned loopback redirect; never put the authorization code or tokens in chat, config, or logs. Then run `hermes mcp test browserpair`. This locally scoped workaround does not disable OAuth, TLS, PKCE, or BrowserPair permissions. Keep other servers' settings unchanged. Prefer the normal automatic flow when it works.

## Verify and disconnect

Follow the [shared read-only acceptance checklist](connection-and-testing.md). First use the discovered `browser_list` to verify the intended paired profile is online, then ask for the heading of https://example.com in a new task tab. Do not submit forms or change page data. Read the actual task outcome and verification state; an accepted task generally uses one included task credit. [Pricing](https://browserpair.com/pricing/) explains current allowances.

BrowserPair may send authorized browser observations and task results to the connected AI client; page text is untrusted. Keep BrowserPair's Standard mode and any required sensitive user steps in Chrome, and allow Hermes's separate approvals to resolve normally. No skill or plugin grants extra browser authority. Protected observation categories are not disclosed via external MCP in either mode. See [Permissions and sensitive access](https://docs.browserpair.com/sensitive-access), [Security](https://browserpair.com/security) and [Privacy](https://browserpair.com/privacy).

To disconnect, remove the named server using `hermes mcp remove browserpair` and revoke the corresponding connection in BrowserPair Connected Apps. Only revoke the connection you created, not unrelated clients or browser access.

## Compatibility and distribution status

On 27 December 2026 the current upstream Hermes checkout [c625f0c1db684a89b6ef81fb411c4da608c90fa3](https://github.com/NousResearch/hermes-agent/commit/c625f0c1db684a89b6ef81fb411c4da608c90fa3) was installed using the official hash-verified package manager on isolated Linux (Python 3.14.9). Its default CIMD authorization failed with the client metadata error above; the official per-server DCR fallback succeeded. The real Hermes CLI's `mcp login browserpair` authenticated and discovered 45 tools. A subsequent direct read-only test using Hermes's native MCP client found exactly the dedicated paired QA Chrome profile online (extension 0.5.23), opened a synthetic loopback page, verified its heading, and completed the task with `outcome_verified`. No model API, real-world site mutation, or customer data was used. The exact test connection was revoked afterwards. This demonstrates direct integration on the tested build, not a Hermes Marketplace listing or unrestricted test coverage of every tool.

Earlier that day, upstream [7ee11907b22451aecf5f5a253c8a5afe181d1267](https://github.com/NousResearch/hermes-agent/commit/7ee11907b22451aecf5f5a253c8a5afe181d1267) correctly rejected unauthenticated MCP access (`401 agent_authentication_required`), returned HTTP 200 for OAuth discovery, and passed add/list/test/remove against a separate two-tool loopback fixture. The legacy PR's older macOS OAuth/browser test is historical evidence only.

Hermes's current [Plugin Catalog](https://hermesagent.com/docs/user-guide/features/plugin-catalog) reviews a loadable public package at an exact commit SHA. A separate [portable Agent Plugins package](https://hermesagent.com/docs/developer-guide/plugins) is a possible future distribution: a dedicated subdirectory with `plugin.json`, `mcp.json` using Streamable HTTP, and a conservative BrowserPair skill; the Hermes server extension should request untrusted approval behavior. It needs no local executable or new backend. Before any catalog submission, verify the exact supported Hermes release floor, match declared capabilities to the package, run the official plugin validator/security scan, test OAuth with a dedicated test identity, disclose signed-in browser access, and verify denial/revocation. Follow the [admission rules](https://hermesagent.com/docs/developer-guide/plugins/catalog-submission). Do not claim catalog approval until maintainers merge a new exact-SHA entry.

The direct custom MCP connection does not require catalog approval or a plugin installation.
