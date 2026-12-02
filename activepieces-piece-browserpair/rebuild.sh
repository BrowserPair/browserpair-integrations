#!/usr/bin/env bash
set -euo pipefail
umask 077
HERE="$(cd "$(dirname "$0")" && pwd -P)"
SDK_SHA=a39965f597c0bd46a80714cf04d480168fea9950
WORK="$(mktemp -d)"
trap 'rm -rf -- "$WORK"' EXIT
UPSTREAM="${1:-}"
if [ -z "$UPSTREAM" ]; then
  UPSTREAM="$WORK/upstream"
  git -c core.hooksPath=/dev/null init -q "$UPSTREAM"
  git -C "$UPSTREAM" remote add origin https://github.com/activepieces/activepieces.git
  git -C "$UPSTREAM" -c core.hooksPath=/dev/null fetch --depth=1 --filter=blob:none --no-tags origin "$SDK_SHA"
  test "$(git -C "$UPSTREAM" rev-parse FETCH_HEAD)" = "$SDK_SHA"
fi
mkdir "$WORK/sdk"
git -C "$UPSTREAM" archive "$SDK_SHA" packages/core/utils packages/core/piece-types packages/pieces/framework packages/cli/src/lib/utils/bundle-piece-utils.ts tsconfig.base.json | tar -xf - -C "$WORK/sdk"
cd "$WORK/sdk"
mkdir -p official-bundler packages/pieces/community/browserpair-stable-qa
cp packages/cli/src/lib/utils/bundle-piece-utils.ts official-bundler/
cp "$HERE/build-inputs/workspace-package.json" package.json
cp "$HERE/build-inputs/package-lock.json" package-lock.json
for d in core/utils core/piece-types pieces/framework; do
  cp "$HERE/build-inputs/packages/$d/package.json" "packages/$d/package.json"
done
P=packages/pieces/community/browserpair-stable-qa
cp -R "$HERE/source" "$P/src"
cp "$HERE/build-inputs/piece-manifest.json" "$P/package.json"
cp "$HERE/build-inputs/tsconfig.json" "$HERE/build-inputs/tsconfig.lib.json" "$P/"
cp "$HERE/build-inputs/rebuild-bundle.cjs" .
# Public-only, locked dependency installation with lifecycle scripts disabled.
npm ci --ignore-scripts --no-audit --no-fund --registry=https://registry.npmjs.org/
node rebuild-bundle.cjs
cmp "$HERE/src/index.js" bundle-result/src/index.js
(cd "$HERE" && sha256sum --check build-inputs/bundle.sha256)
