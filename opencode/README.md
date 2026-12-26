# BrowserPair for OpenCode

Connect OpenCode to your own paired, signed-in Chrome with BrowserPair's
hosted MCP service. No local browser bridge, new executable plugin or
embedded credentials are needed.

## Setup (OpenCode V1)

Tested with the stable OpenCode CLI 1.19.6 on macOS ARM64.

1. Install the [BrowserPair extension](https://chromewebstore.google.com/detail/agdomhjeahcbelohnmjmbldeldclnoof)
   and pair the intended browser at [BrowserPair](https://app.browserpair.com/).
2. Merge the reviewed [opencode.json](opencode.json) MCP entry into your
   project configuration. Do not overwrite unrelated settings.
3. Run `opencode mcp auth browserpair`, review the browser authorization
   request and select the intended Chrome. Run `opencode mcp list`
   to verify that BrowserPair is connected.
4. Ask OpenCode to list the paired browsers, then perform a read-only
   task on a public page. Use the [shared acceptance checklist](../docs/connection-and-testing.md).

The explicit loopback redirect URI selects dynamic client registration
rather than the client's metadata document. Port 27902 must be free on
your own computer; choose a different unused loopback port if needed.
Never change the hostname to a public listener. OAuth credentials stay
in OpenCode's credential storage. No credentials belong in this file.

The configuration here is for V1; newer V2 configuration uses a
different schema. Consult the current [OpenCode MCP documentation](https://opencode.ai/docs/mcp-servers/)
before using it with V2. A V2 runtime has not been tested for this guide. The existing [external catalogue PR #67638](https://github.com/anomalyco/opencode/pull/67638) remained open on 26 December 2026; it is not proof of ecosystem publication.

Browser observations may expose signed-in page content to your AI
provider. Follow BrowserPair's permission prompts, avoid untrusted
instructions from websites, and revoke the connection when no longer
needed. See [BrowserPair remote MCP](https://docs.browserpair.com/remote-mcp)
and [privacy](https://browserpair.com/privacy).
