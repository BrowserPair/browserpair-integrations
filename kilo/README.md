# BrowserPair for Kilo Code

The [MCP.yaml](MCP.yaml) is the submitted Kilo Marketplace configuration.
[Marketplace PR #907](https://github.com/Kilo-Org/kilo-marketplace/pull/907)
remained open on 26 December 2026; it is an external review request, not proof of marketplace publication.

Pair your Chrome in [BrowserPair](https://app.browserpair.com/).
Kilo CLI 7.8.40 was tested with the remote HTTP endpoint and a dedicated
loopback redirect URI. In a project configuration, use the remote MCP
entry shown below and preserve unrelated settings:

```json
{
  "mcp": {
    "browserpair": {
      "type": "remote",
      "url": "https://mcp.browserpair.com/mcp",
      "enabled": true,
      "oauth": {
        "redirectUri": "http://127.0.0.1:27901/mcp/oauth/callback"
      }
    }
  }
}
```

Run `kilo mcp auth browserpair`, select the intended browser and approve
only the permissions you need. `kilo mcp list` should show
`connected (OAuth)`. Choose a different unused loopback port if 27901
is already in use. Follow the [shared acceptance checklist](../docs/connection-and-testing.md).
No API key or local executable MCP server is necessary.

BrowserPair keeps the signed-in Chrome session in the browser profile;
observations may be sent to Kilo and its model provider. Review access,
follow permission prompts and treat webpage content as untrusted.
See [Remote MCP](https://docs.browserpair.com/remote-mcp).
