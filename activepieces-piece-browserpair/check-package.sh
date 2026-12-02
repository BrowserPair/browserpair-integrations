#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")"
sha256sum --check build-inputs/bundle.sha256
OUT="${1:-$(mktemp -d)}"
mkdir -p "$OUT"
OUT="$(cd "$OUT" && pwd -P)"
npm pack --dry-run --ignore-scripts --json > "$OUT/dry-run.json"
npm pack --ignore-scripts --json --pack-destination "$OUT" > "$OUT/pack.json"
mkdir -p "$OUT/unpacked"
tar -xzf "$OUT/browserpair-piece-browserpair-0.0.1.tgz" -C "$OUT/unpacked"
python3 - "$OUT" <<'PY'
import base64,hashlib,json,sys,tarfile
from pathlib import Path
r=Path(sys.argv[1]); f=r/'browserpair-piece-browserpair-0.0.1.tgz'
d=json.loads((r/'pack.json').read_text())[0]
assert d['name']=='@browserpair/piece-browserpair' and d['version']=='0.0.1'
assert d['integrity']=='sha512-'+base64.b64encode(hashlib.sha512(f.read_bytes()).digest()).decode()
with tarfile.open(f) as t:
 files={m.name for m in t.getmembers() if m.isfile()}
 assert files=={'package/package.json','package/src/index.js','package/README.md','package/LICENSE','package/THIRD_PARTY_NOTICES.txt','package/DISCLOSURE'},files
p=json.loads((r/'unpacked/package/package.json').read_text())
assert p['dependencies']=={} and p['contentPolicy']=={'class':'dual-use'}
assert hashlib.sha256((r/'unpacked/package/src/index.js').read_bytes()).hexdigest()=='8c60efd54a0c9b147a7f2e78c3851fb085899bd9301500aad7965c04d17345bc'
print('Validated archive:',f.name,'sha256',hashlib.sha256(f.read_bytes()).hexdigest(),'bytes',f.stat().st_size)
PY
BP_TEST_BUNDLE="$OUT/unpacked/package/src/index.js" node --test test/contract.test.cjs
