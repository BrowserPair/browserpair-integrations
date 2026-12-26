# BrowserPair for Activepieces
Independent community piece, [published on npm as version 0.0.1](https://www.npmjs.com/package/@browserpair/piece-browserpair). Minimum supported Activepieces release: 0.94.0. The npm registry still lists 0.0.1 as latest as of 26 December 2026; official catalogue listing is not claimed.

Connect an authorized Chrome profile to an Activepieces workflow or AI agent using a scoped BrowserPair Agent Key. The key is sent only to https://api.browserpair.com over certificate-validated TLS. Do not put keys in flow notes or shared examples.

Actions: List Browsers, Get Browser Presence, Start Read-only Task, Get Task State, Respond to Read-only Task, Cancel Task.

Use one stable idempotency key for each logical run. Read task state and its current interaction generation before responding. If an effect is uncertain, stop rather than replaying. Read-only navigation, verified completion, blocking and handoff are supported; page-changing actions are not supported. The BrowserPair server enforces browser scope, the account's permission mode, task intent and immutable confirmations. Initial domains describe where the task starts; they are not an account website allowlist.

Built from the Activepieces official SDK 0.44.0, with its official self-contained bundling helper. The source candidate is based on upstream a39965f597c0bd46a80714cf04d480168fea9950. The same bundle was loaded by the official 0.94.0-hotfix.1 Community Edition developer loader. The real editor, invalid and valid Agent Key validation, a scoped List Browsers action, and a complete unpublished Schedule → List Browsers engine test passed. The returned browser matched the one authorized by the owner. Prior SDK-level live read-only task lifecycle and standalone contract tests passed. Live cancellation and an official catalogue acceptance are not claimed.

Official community distribution instructions:
https://www.activepieces.com/docs/build-pieces/sharing-pieces/community

BrowserPair: https://browserpair.com/

## Build and verification

See BUILD.md for the pinned SDK source, lockfile, bundle reproduction, archive verification and maintainer-approved staged npm release. This is an independent piece, not an official Activepieces catalogue listing.
