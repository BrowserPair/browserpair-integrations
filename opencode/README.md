# BrowserPair for OpenCode

Connect OpenCode to your own paired, signed-in Chrome with BrowserPair's
hosted MCP service. No local browser bridge, new executable plugin or
embedded credentials are needed. Direct MCP configuration is the current
distribution path; an ecosystem listing is not required.

## Setup (OpenCode V2)

Choose the project that should use BrowserPair. Install the current V2 CLI
from [OpenCode's official installation guide](https://opencode.ai/docs/).
Check `opencode --version`; do not use a V1 configuration with V2.

1. Install the [BrowserPair extension](https://chromewebstore.google.com/detail/agdomhjeahcbelohnmjmbldeldclnoof)
   and pair the intended browser at [BrowserPair](https://app.browserpair.com/).
2. In your project, add BrowserPair with the native command:

   ```sh
   opencode mcp add browserpair --url https://mcp.browserpair.com/mcp
   ```

   Alternatively, merge the following entry into your existing
   `opencode.json` or `opencode.jsonc`. Do not replace unrelated settings.

   ```json
   {
     "$schema": "https://opencode.ai/config.json",
     "mcp": {
       "servers": {
         "browserpair": {
           "type": "remote",
           "url": "https://mcp.browserpair.com/mcp"
         }
       }
     }
   }
   ```

3. Run `opencode mcp auth browserpair`, review the browser authorization
   request and select the intended Chrome. V2 discovers the authorization
   server, uses PKCE and can use OpenCode's Client ID Metadata Document
   automatically. Keep the loopback redirect; never expose it publicly.
4. Run `opencode mcp list`. An initial `No MCP servers configured`
   result can occur while OpenCode's MCP registry starts. Confirm the
   configuration with `opencode debug config`, wait briefly and retry
   `opencode mcp list` in the same project. Do not treat
   `needs authentication` as a completed connection.
5. Once connected, ask OpenCode to list paired browsers and run a read-only
   task on a public page, using the [shared acceptance checklist](../docs/connection-and-testing.md).
   Follow BrowserPair's prompts and do not bypass denied actions.

For remote/SSH use, follow the
[official native MCP OAuth guide](https://opencode.ai/docs/mcp-servers/#browser-on-another-machine).
Keep the authorization flow local or use OpenCode's callback paste
mechanism; never paste credentials or a callback URL into a public issue.

Verified on 27 December 2026 using OpenCode V2.6.7 on Linux x86_64:
the actual CLI wrote the native V2 configuration, discovered BrowserPair
and reported `needs authentication`. OAuth initiation generated an
authorization request using PKCE S256, state, a loopback redirect, and
OpenCode's client metadata document. An isolated synthetic authenticated
MCP fixture also reached `connected` and served `initialize` and
`tools/list`. The real OAuth flow was deliberately stopped before login
and consent; no live account or paired browser was used.
This does **not** establish authenticated BrowserPair tool execution on V2.
The earlier V1 connection test below remains separate.

See [OpenCode MCP servers](https://opencode.ai/docs/mcp-servers/),
[V1-to-V2 migration](https://opencode.ai/docs/migrate-v1/), and
[OpenCode startup status issue #54192](https://github.com/anomalyco/opencode/issues/54192)
for upstream behavior.

## Setup (OpenCode V1)

Tested with the stable OpenCode CLI 1.19.6 on macOS ARM64.

1. Install the extension and pair the intended browser as above.
2. Merge the reviewed [V1 opencode.json](opencode.json) MCP entry into your
   project configuration. Do not overwrite unrelated settings.
3. Run `opencode mcp auth browserpair`, review the browser authorization
   request and select the intended Chrome. Run `opencode mcp list`
   to verify that BrowserPair is connected.
4. Ask OpenCode to list paired browsers, then perform a read-only
   task on a public page using the shared acceptance checklist.

The explicit loopback redirect URI in the V1 configuration selects dynamic client
registration rather than the client's metadata document. Port 27902 must
be free on your own computer; choose a different unused loopback port if
needed. Never change the hostname to a public listener. OAuth credentials
stay in OpenCode's credential storage. No credentials belong in this file.

The [external V1 catalog PR #67638](https://github.com/anomalyco/opencode/pull/67638)
is an obsolete listing proposal. OpenCode [confirmed V1 ecosystem
submissions are no longer accepted](https://github.com/anomalyco/opencode/pull/76585#issuecomment-8116342542)
on 27 December 2026. Use direct MCP instead; there is no claim of official
marketplace acceptance.

## Permissions and disconnect

Browser observations may expose signed-in page content to your AI
provider. Follow BrowserPair's permission prompts, avoid untrusted
instructions from websites, and revoke the connection when no longer
needed. Remove OpenCode's local OAuth credentials with
`opencode mcp logout browserpair`, then revoke the corresponding access
in the BrowserPair dashboard when you want to end server-side authority.
Removing the local configuration alone is not a server-side revocation.

See [BrowserPair remote MCP](https://docs.browserpair.com/remote-mcp)
and [privacy](https://browserpair.com/privacy).
