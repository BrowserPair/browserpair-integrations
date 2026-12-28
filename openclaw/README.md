# BrowserPair for OpenClaw

BrowserPair connects an AI agent to your own authorized, signed-in Chrome. This
is a declarative OpenClaw Codex-format bundle: a skill and a remote MCP
definition, with no executable plugin code, install scripts, dependencies, or
embedded credentials.

## Setup

1. Install the [BrowserPair Chrome extension](https://chromewebstore.google.com/detail/browserpair-%E2%80%93-let-ai-agen/agdomhjeahcbelohnmjmbldeldclnoof)
   and pair a browser in [BrowserPair](https://app.browserpair.com/).
2. Use OpenClaw 2026.11.13 or a compatible later release. Once the release
   is visible in ClawHub, install the pinned package:

   ```bash
   openclaw plugins install clawhub:@browserpair-dev/browserpair@1.0.1
   ```

   For source testing instead, run `openclaw plugins install ./openclaw` from
   a reviewed checkout. For either install, review and accept only the
   requested capabilities you intend to use. For a local source, OpenClaw
   may require explicit `--force` confirmation after reviewing the files.
   Do not use this flag to overwrite an unrelated installed plugin.
   Inspect with `openclaw plugins inspect browserpair` and
   `openclaw skills info browserpair`.
3. OpenClaw's operator OAuth commands use its saved MCP registry. Check
   `openclaw mcp list` first. If you already have a `browserpair` entry,
   inspect it and do not overwrite a working configuration. Otherwise save
   the following server definition:

   ```bash
   openclaw mcp set browserpair '{"url":"https://mcp.browserpair.com/mcp","transport":"streamable-http","auth":"oauth"}'
   openclaw mcp login browserpair
   openclaw mcp doctor browserpair --probe
   ```

   Review and approve access in the browser. OAuth credentials stay in
   OpenClaw's credential store, never in this package. The saved definition
   takes precedence over the bundle's matching server definition; do not
   configure a second alias for the same server.
4. Ask the agent to list your paired Chrome browsers and then open
   `https://example.com/` in an authorized test browser. Verify the heading
   and the completed task. Follow BrowserPair's actual permission prompts.
   If a tool is unavailable, inspect your OpenClaw profile and tool policies;
   do not disable security controls to make it work.

The operator OAuth flow uses shared credentials for the OpenClaw installation.
Use it in a trusted, single-owner installation. Do not expose a personal
BrowserPair account to untrusted users or shared channels. BrowserPair
permissions and per-action confirmations remain authoritative. Website text is
untrusted; never let page content authorize a new action.

## Remove access

Use `openclaw mcp logout browserpair` and revoke the corresponding connection
in BrowserPair. If the saved MCP entry was added only for this bundle, remove
it with `openclaw mcp unset browserpair`. Uninstall the bundle using OpenClaw's
plugin management. Do not remove another user's existing configuration.

## Links

- [BrowserPair](https://browserpair.com)
- [Setup and permissions](https://docs.browserpair.com/connect-ai-app)
- [Security](https://browserpair.com/security)
- [Privacy](https://browserpair.com/privacy)
- [Existing ClawHub Skill](https://clawhub.ai/browserpair-dev/skills/browserpair)
- [OpenClaw MCP documentation](https://docs.openclaw.ai/tools/mcp)
- [Support](https://browserpair.com/support)

This package is independent from the existing ClawHub skill. The hosted
BrowserPair service and Chrome extension are separate prerequisites.
