const test = require('node:test');
const assert = require('node:assert/strict');
const { createTask, respondToTask } = require('../dist/nodes/BrowserPair/requests.js');
const { BrowserPair } = require('../dist/nodes/BrowserPair/BrowserPair.node.js');
const { BrowserPairApi } = require('../dist/credentials/BrowserPairApi.credentials.js');
function context(parameters) {
	return {
		getNodeParameter: (key, fallback) => parameters[key] ?? fallback,
		getNode: () => ({ name: 'BrowserPair', type: 'n8n-nodes-browserpair.browserPair', typeVersion: 1, position: [0,0], parameters: {} }),
		getItemIndex: () => 0,
	};
}
const base = { browserId: 'brw_synthetic', goal: 'Read example', domains: 'Example.com, example.com', idempotencyKey: 'n8n-test-001', maxSideEffects: 0 };
test('Create sends stable idempotency and immutable sensitive-action confirmations', async () => {
	const request = await createTask.call(context(base), { url: '/v1/tasks' });
	assert.equal(request.headers['Idempotency-Key'], base.idempotencyKey);
	assert.deepEqual(request.body.contract.domains, ['example.com']);
	assert.equal(request.body.contract.maxSideEffects, 0);
	assert.ok(request.body.contract.confirmations.includes('payment'));
	assert.ok(request.body.contract.confirmations.includes('authentication'));
});
for (const [label, extra] of [
	['empty goal',{goal:''}], ['bad browser',{browserId:'../../me'}],
	['bad idempotency',{idempotencyKey:'short'}], ['empty host',{domains:''}],
	['URL not host',{domains:'https://example.com'}], ['wildcard host',{domains:'*.example.com'}],
	['empty scope entry',{domains:'example.com,'}], ['negative limit',{maxSideEffects:-1}],
	['fractional limit',{maxSideEffects:1.5}], ['over-limit',{maxSideEffects:1001}]
]) test('Create rejects '+label, async () => {
	await assert.rejects(createTask.call(context({...base,...extra}), { url:'/v1/tasks' }));
});
test('Respond maps current generation without changing action', async () => {
	const action={kind:'navigate',url:'https://example.com'};
	const r=await respondToTask.call(context({interactionGeneration:7,action}),{url:'/v1/tasks/tsk_synthetic/respond'});
	assert.deepEqual(r.body,{interactionGeneration:7,action});
});
test('Respond accepts JSON action and evidence-based done', async () => {
	const action={kind:'done',expectedOutcome:{criteria:[{kind:'text_contains',value:'Example Domain'}]}};
	const r=await respondToTask.call(context({interactionGeneration:8,action:JSON.stringify(action)}),{url:'/v1/tasks/tsk_synthetic/respond'});
	assert.deepEqual(r.body.action,action);
});
for (const [label, parameters] of [
	['invalid generation',{interactionGeneration:0,action:{kind:'blocked'}}],
	['fractional generation',{interactionGeneration:1.1,action:{kind:'blocked'}}],
	['invalid JSON',{interactionGeneration:1,action:'{'}],
	['non-object',{interactionGeneration:1,action:'[]'}],
	['unknown action',{interactionGeneration:1,action:{kind:'delete_everything'}}],
	['uncertain-effect resolution',{interactionGeneration:1,action:{kind:'resolve_effect'}}],
	['insecure navigation',{interactionGeneration:1,action:{kind:'navigate',url:'http://example.com'}}],
	['unverified done',{interactionGeneration:1,action:{kind:'done'}}],
	['empty evidence',{interactionGeneration:1,action:{kind:'done',expectedOutcome:{criteria:[]}}}]
]) test('Respond rejects '+label, async () => {
	await assert.rejects(respondToTask.call(context(parameters),{url:'/v1/tasks/tsk_synthetic/respond'}));
});
test('Credential is masked and its test is scoped', () => {
	const c=new BrowserPairApi();
	assert.equal(c.properties[0].typeOptions.password,true);
	assert.equal(c.test.request.baseURL,'https://api.browserpair.com');
	assert.equal(c.test.request.url,'/v1/browsers');
	assert.equal(c.test.request.disableFollowRedirect,true);
});
test('All six routes have a fixed service origin and safe path expressions', () => {
	const d=new BrowserPair().description;
	assert.equal(d.requestDefaults.baseURL,'https://api.browserpair.com');
	assert.equal(d.requestDefaults.disableFollowRedirect,true);
	const operations=d.properties.filter(p=>p.name==='operation').flatMap(p=>p.options);
	assert.equal(operations.length,6);
	for(const o of operations) {
		assert.ok(o.routing.request.url.startsWith('/v1/') || o.routing.request.url.startsWith('=/v1/'));
		if(o.routing.request.url.includes('$parameter.')) assert.ok(o.routing.request.url.includes('toPathSegment('));
	}
});
