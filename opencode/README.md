# BrowserPair for OpenCode

Connect OpenCode to your own paired, signed-in Chrome with BrowserPair's
hosted MCP service. No local browser bridge, new executable plugin or
embedded credentials are needed. Direct MCP configuration is the current
distribution path; an ecosystem listing is not required.

## Setup (OpenCode V2)

Choose the project that should use BrowserPair. Install the current V2 CLI
from [OpenCode's official installation guide](https://opencode.ai/docs/).
Check `opencode --version`; do not use a V1 configuration with V2.

1. Install the [BrowserPair extension](https://chromewebstore.google.com/detail/browserpair-%E2%80%93-let-ai-agen/agdomhjeahcbelohnmjmbldeldclnoof)
   and pair the intended browser at [BrowserPair](https://app.browserpair.com/).
2. In your project, add BrowserPair with the native command, then configure the
   explicit loopback redirect below. This is the verified V2 route when
   the default client metadata flow does not complete:

   ```sh
   opencode mcp add browserpair --url https://mcp.browserpair.com/mcp
   ```

   Merge the following entry into your existing `opencode.json` or
   `opencode.jsonc`, including the `oauth.redirect_uri` setting. Do not
   replace unrelated settings.

   ```json
   {
     "$schema": "https://opencode.ai/config.json",
     "mcp": {
       "servers": {
         "browserpair": {
           "type": "remote",
           "url": "https://mcp.browserpair.com/mcp",
           "oauth": {
             "redirect_uri": "http://127.0.0.1:54782/mcp/oauth/callback"
           },
           "codemode": false
         }
       }
     }
   }
   ```

3. Run `opencode mcp auth browserpair`, review the browser authorization
   request and select the intended Chrome. Port 54782 must be free on your
   own computer; choose another unused loopback port if necessary. Keep
   the redirect on loopback. The explicit `redirect_uri` selects dynamic
   client registration (DCR) rather than the Client ID Metadata Document
   (CIMD). This keeps OAuth authorization code + PKCE S256 and BrowserPair's
   normal browser consent intact. The tested configuration uses
   `codemode: false` to expose native named tools directly; Code Mode is
   not part of this acceptance test.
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

## V2 verification and OAuth troubleshooting

In a controlled test on 27 December 2026, the default OpenCode V2.6.7
CIMD authorization request reached BrowserPair but consent could not
continue because the OAuth client metadata was not verified. Do not
bypass that check or assume an unverified client is connected. The
explicit loopback `oauth.redirect_uri` above follows OpenCode's documented
DCR fallback and succeeded with the same V2 client. On BrowserPair's
consent screen, verify that the displayed return address is your own
loopback port, that you initiated the connection, and that the selected
browser is the intended one. If those checks fail, deny the request.

Actual OpenCode V2.6.7 on macOS ARM64, using an isolated Free QA account
and Chrome extension 0.5.23, passed the following end-to-end checks:

- Native OAuth consent via the explicit DCR redirect and `mcp list` connected.
- `browser_list` returned only the authorized QA Chrome; `browser_run`
  and `task_navigate` reached a local synthetic read-only fixture; observed
  text and URL matched the expected outcome, and `task_done` returned
  `completed` / `outcome_verified`.
- A separate harmless fixture click requested task-contract approval.
  The QA user denied it, `task_state` returned `user_denied`, the page
  remained unchanged and the task was ended as blocked.
- Disconnecting only the test app in BrowserPair removed its access;
  the native client could no longer list browsers and reported
  `needs authentication`. Local OAuth credentials were removed afterward.

The tests used a deterministic loopback-only model fixture driving actual
OpenCode tool calls, not external inference or a live paid model. Earlier
Linux x86_64 V2.6.7 checks verified CLI configuration, native discovery,
and authenticated synthetic MCP initialization/tool listing. The prior
V1 macOS connection test is separate. This does not claim compatibility
for untested OpenCode versions, Code Mode, or arbitrary sites.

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
needed. To end server-side authority, disconnect the corresponding app
in the BrowserPair dashboard first and confirm that the existing client
can no longer use it; then remove OpenCode's local OAuth credentials with
`opencode mcp logout browserpair`. Removing local configuration alone is
not a server-side revocation.

See [BrowserPair remote MCP](https://docs.browserpair.com/remote-mcp)
and [privacy](https://browserpair.com/privacy).
