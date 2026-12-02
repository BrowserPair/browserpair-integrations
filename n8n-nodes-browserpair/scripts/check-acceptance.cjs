const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = path.join(__dirname, '..');
const a = JSON.parse(fs.readFileSync(path.join(root, 'release-acceptance.json'), 'utf8'));
const packageJson = JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
assert.equal(a.status,'passed');
assert.equal(a.version,packageJson.version);
assert.equal(a.rest.status,'passed');
assert.equal(a.mcpOAuth.status,'passed');
for(const name of ['supplier-stock.json','back-office-export.json','portal-monitor.json']) {
  const r=a.workflows[name];
  assert.equal(r.status,'passed');
  assert.equal(r.record.verificationState,'outcome_verified');
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'workflows',name))).digest('hex'),r.workflowSha256,'Workflow changed after live acceptance: '+name);
}
console.log('Live acceptance and exact workflow hashes verified:',a.reference);
