# BrowserPair for Cursor

Let Cursor's agent work in your own signed-in Chrome. BrowserPair connects Cursor to the Chrome profile you already use, so the agent can open pages, read dashboards, fill forms and check results on the websites you are already signed in to, while you keep using your browser.

- **Your Chrome, your sessions:** no rented remote browser or exported browser profile. A website may still require you to sign in again.
- **Your approval:** Standard mode asks you in Chrome before sensitive steps such as signing in, paying, sending or deleting.
- **Evidence and review:** verified outcomes are distinguished from results that need review. A step with an uncertain outcome is never repeated automatically.

## Setup

1. Create a BrowserPair account at [app.browserpair.com](https://app.browserpair.com/).
2. Install the [BrowserPair Chrome extension](https://chromewebstore.google.com/detail/browserpair-%E2%80%93-let-ai-agen/agdomhjeahcbelohnmjmbldeldclnoof) and connect your Chrome in the app.
3. Install this plugin in Cursor, then sign in to BrowserPair when Cursor asks (OAuth).
4. Ask the agent, for example: *"Use BrowserPair to open our staging site, sign-in is already done, and check that the pricing page shows three plans."*

The plugin adds BrowserPair's hosted MCP server (see the bundled [mcp.json](mcp.json) for the exact resource and configuration), a short skill and a rule that tell the agent when and how to use it. Skills are optional workflow guidance; they do not grant browser authority. External automation schedules, where supported by another platform, are separate from BrowserPair's browser task lifecycle.

## Links

[Website](https://browserpair.com) · [Documentation](https://docs.browserpair.com/remote-mcp) · [Support](https://browserpair.com/support) · [Privacy](https://browserpair.com/privacy) · [Terms](https://browserpair.com/terms)

Protected observation categories are not disclosed by the external MCP or REST APIs, in either permission mode. Complete required sensitive user steps in Chrome, not in chat. See [Sensitive access](https://docs.browserpair.com/sensitive-access).
