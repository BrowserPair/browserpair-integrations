# Reproduce and verify the Activepieces package

The independent package is `@browserpair/piece-browserpair@0.0.1`, compatible with Activepieces 0.94.0 and newer. It is [published on npm](https://www.npmjs.com/package/@browserpair/piece-browserpair); the npm registry still lists 0.0.1 as latest as of 26 December 2026. Official catalogue listing is not claimed.

- Reviewed TypeScript: `source/`.
- Exact official SDK source: [activepieces/activepieces@a39965f](https://github.com/activepieces/activepieces/commit/a39965f597c0bd46a80714cf04d480168fea9950).
- Framework 0.44.0, Node 24.22.1, esbuild 0.28.1. Build inputs lock public registry dependencies with integrity hashes; npm lifecycle scripts are disabled.
- The checked-in standalone `src/index.js` is compared byte-for-byte against a fresh build using the official bundler. Accepted bundle SHA-256: `8c60efd54a0c9b147a7f2e78c3851fb085899bd9301500aad7965c04d17345bc`.
- The archive contains only its package manifest, bundle, README, LICENSE, third-party notices and DISCLOSURE; no real credentials, test account data, build tools or runtime npm dependencies.

From this directory run:

```sh
bash rebuild.sh
bash check-package.sh
```

The build also accepts the path of a local checkout that contains the exact pinned SDK commit. The tests run against the unpacked npm tarball, not a mock replacement of its exported actions.

## Acceptance

Official Community Edition 0.94.0-hotfix.1: developer loader registered six actions, invalid Agent Key rejected, valid owner-scoped key accepted, actual Schedule -> List Browsers test flow succeeded. The result contained only the authorized browser. A prior SDK-level live read-only browser task lifecycle also succeeded. Other action routes and refusal/retry behavior are covered by 12 contract tests. Live cancellation and an install directly from the npm registry are not claimed. No automatic schedule was enabled.

## Release gate

The initial npm release exists. The following gates govern future reviewed releases; do not stage a placeholder, republish an existing version or publish a new version without explicit maintainer authorization. The current policy uses a conservative dual-use declaration because browser automation can expose private page observations. Keep the declaration and DISCLOSURE on subsequent versions unless npm Trust & Safety authorizes removal.

1. Merge the reviewed source through the independent Activepieces CI, verify exact main and the packed artifact.
2. Confirm current publisher permissions for the organization and package. Create a least-privilege, short-lived, **stage-only** release credential if needed (no bypass-2FA direct publication). Store it only as the environment-scoped `ACTIVEPIECES_NPM_STAGE_TOKEN` secret. Do not reuse the n8n credential. Protect the `activepieces-npm-stage` environment so an authorized maintainer must approve the stage job and only main may deploy.
3. After the owner explicitly approves staging, dispatch `activepieces-npm-stage.yml` on exact reviewed main with `expected_commit` and `confirm_stage`. It builds without the publishing secret, uploads the verified artifact, and runs only `npm stage publish --access public --provenance` in the protected staging job. Do not change the existing production npm dist-tag before maintainer approval.
4. Review the stage contents, exact archive integrity and source provenance in npm. The maintainer performs interactive 2FA approval separately. Verify registry visibility, version, provenance and an actual installation from npm. Revoke the temporary credential and configure an exact-repository trusted publisher restricted to staging for future releases.
5. Seek official Activepieces catalogue review via the permitted contact path. The current upstream contribution policy pauses unsolicited PRs; do not open one without invitation.

No staging or publication is triggered by CI. Do not enable automatic or direct publishing.

References: [npm staged publishing](https://docs.npmjs.com/staged-publishing/), [npm provenance](https://docs.npmjs.com/generating-provenance-statements/), [npm dual-use policy](https://docs.npmjs.com/policies/dual-use/), [Activepieces community distribution](https://www.activepieces.com/docs/build-pieces/sharing-pieces/community).
