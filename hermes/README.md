# BrowserPair for Hermes Agent

A declarative portable Agent Plugins v1 package exposing the hosted BrowserPair MCP endpoint and a conservative browser-task skill. Use the BrowserPair skill and tools only when the user explicitly selects BrowserPair for the current task; a signed-in-browser requirement or an available connection is not consent. If BrowserPair would help but was not selected, ask before invoking it, even for read-only access. Work in a Chrome profile you explicitly select and pair, rather than a new headless browser. This package has no local executable code, Python dependencies, shell commands, background process, updater, or credential-store access.

## Setup

1. Install the [BrowserPair Chrome extension](https://chromewebstore.google.com/detail/browserpair-%E2%80%93-let-ai-agen/agdomhjeahcbelohnmjmbldeldclnoof) and connect a dedicated test Chrome profile in the [BrowserPair app](https://app.browserpair.com/). Keep the selected profile online and use Standard mode.
2. Install this package from the catalog only after a maintainer has accepted its exact source pin; `hermes plugins install browserpair --no-enable`, then `hermes plugins enable browserpair`. Until then use the [direct custom MCP connection guide](https://github.com/BrowserPair/browserpair-integrations/blob/main/docs/hermes.md) or inspect this portable package in its public source repository.
3. The portable `mcp.json` does not itself configure OAuth. Merge the following native server definition into the existing configuration of the intended Hermes profile, preserving other servers:

   ```yaml
   mcp_servers:
     browserpair:
       url: https://mcp.browserpair.com/mcp
       auth: oauth
       trust: untrusted
   ```

4. Run `hermes mcp login browserpair` interactively and grant access only to the Chrome profile you intend to use. If the authorization endpoint rejects Hermes's Client ID Metadata Document (CIMD), the [documented DCR fallback](https://hermesagent.com/docs/reference/mcp-config-reference#client-identification-cimd-and-dcr) is to add `oauth: {cimd: false}` under this server entry and repeat login. This keeps OAuth, PKCE, TLS and both approval systems intact. If unattended or authorization fails, stop instead of copying credentials or choosing a different account.
5. Run `hermes mcp test browserpair`, start a new session or `/reload mcp`, and inspect the advertised tools. Ask Hermes to list the intended paired Chrome, then read the heading of a harmless test page in a new tab; avoid real-world writes. Verify the terminal task outcome. For disconnect, remove the named MCP server and revoke only its corresponding BrowserPair Connected Apps authorization.

## Security and disclosures

- The only package-defined network endpoint is `https://mcp.browserpair.com/mcp`. OAuth uses BrowserPair's official discovery and authorization endpoints; Hermes stores and refreshes the tokens through its own native MCP client. There are no embedded credentials, custom token handlers, shell scripts or reads of local account files.
- BrowserPair can access authorized signed-in Chrome pages and send observations, text, screenshots, page/task results and authorized file data to Hermes, whose model provider can receive that information. The remote tool inventory can change independently of this package pin. Protected observation categories are not exposed through external MCP. See [Privacy](https://browserpair.com/privacy), [Security](https://browserpair.com/security) and [Permissions and sensitive access](https://docs.browserpair.com/sensitive-access).
- Browser tools can navigate, interact with forms, upload requested files or perform actions on connected sites. These actions can affect an account, communications or purchases; check the user's exact intent, inspect live evidence and obtain explicit approval before consequential actions. This package requests Hermes `trust: untrusted` so tool calls are gated. Keep it configured in the native OAuth entry, retain BrowserPair Standard mode, and honor any required user steps. Do not retry an uncertain effect without fresh evidence. No skill or installation grants blanket authority.
- Optional failure reporting (`send_feedback`, when advertised) sends a summary to BrowserPair. Show the short, scrubbed draft to the user and ask for explicit permission before sending, even if scrubbed; never send without approval. Exclude personal data, page content, full URLs and secrets.
- An accepted BrowserPair task generally consumes one included task credit; current free and paid allowances are listed at [Pricing](https://browserpair.com/pricing/). No subscriptions or purchases are required by the package itself; never upgrade or spend money without explicit user authorization. The package does not add telemetry.

## Verification

The direct Hermes native client was tested against the live BrowserPair MCP on 27 December 2026 on Linux with [Hermes upstream c625f0c1db684a89b6ef81fb411c4da608c90fa3](https://github.com/NousResearch/hermes-agent/commit/c625f0c1db684a89b6ef81fb411c4da608c90fa3). Automatic CIMD was rejected; the official DCR fallback succeeded. Hermes discovered 45 tools, listed exactly one dedicated test Chrome profile (extension 0.5.23), opened a synthetic loopback page, verified its heading and completed the task with `outcome_verified`. The dedicated connection was revoked and native authentication rejection after revocation was verified. No paid model calls, customer data or real-site changes. This demonstrates the underlying direct OAuth and native streamable-HTTP path, not Marketplace approval or exhaustive test coverage. The portable package is a separate declarative adapter; see the catalog PR for its exact-pin validator evidence.

[BrowserPair](https://browserpair.com/) · [Documentation](https://docs.browserpair.com/) · [Support](https://browserpair.com/support)
