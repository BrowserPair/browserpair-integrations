const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const https = require('node:https');
const { EventEmitter } = require('node:events');
const original = https.request;
const calls = [];
const replies = [];
const BR = 'brw_' + 'a'.repeat(32);
const TASK = 'tsk_' + 'b'.repeat(32);
const key = 'synthetic-test-key-not-a-real-credential';
https.request = (options, callback) => {
  const request = new EventEmitter();
  request.destroy = () => {};
  request.end = body => {
    calls.push({ options, body: body === undefined ? undefined : JSON.parse(body) });
    const reply = replies.shift();
    assert.ok(reply, 'unexpected network request');
    process.nextTick(() => {
      if (reply.error) {
        request.emit('error', Error('synthetic transport failure'));
        return;
      }
      const res = new EventEmitter();
      res.statusCode = reply.status ?? 200;
      callback(res);
      if (reply.raw !== undefined) res.emit('data', Buffer.from(reply.raw));
      else res.emit('data', Buffer.from(JSON.stringify(reply.body)));
      res.emit('end');
    });
  };
  return request;
};
after(() => { https.request = original; });
const { browserpair }=require(process.env.BP_TEST_BUNDLE || '../src/index.js');
const browserpairAuth=browserpair.auth;
const listBrowsers=browserpair.getAction('list_browsers');
const getPresence=browserpair.getAction('get_presence');
const startTask=browserpair.getAction('start_read_only_task');
const getTask=browserpair.getAction('get_task');
const respondTask=browserpair.getAction('respond_to_read_only_task');
const cancelTask=browserpair.getAction('cancel_task');
const run = (action, propsValue = {}) => action.run({ auth: { secret_text: key }, propsValue });
const reply = (body, status=200) => replies.push({status,body});
const current = (generation=2,effectState='verified_success',status='input_required') => ({task:{id:TASK,status,interactionGeneration:generation,effectState}});
const props = {task_id:TASK,generation:2,action_json:JSON.stringify({kind:'navigate',url:'https://quotes.toscrape.com/'})};
test('real SDK registers six actions and masked credential', () => {
  const m = browserpair.metadata();
  assert.equal(m.displayName,'BrowserPair');
  assert.equal(m.minimumSupportedRelease,'0.94.0');
  assert.equal(m.auth.type,'SECRET_TEXT');
  assert.equal(Object.keys(m.actions).length,6);
  for (const a of Object.values(m.actions)) {
    assert.equal(a.audience,'both');
    assert.ok(a.classification);
    assert.equal(typeof a.aiMetadata.idempotent,'boolean');
  }
  for(const a of [startTask,respondTask,cancelTask]) {
    assert.equal(a.errorHandlingOptions.retryOnFailure.defaultValue,false);
    assert.equal(a.errorHandlingOptions.retryOnFailure.hide,true);
  }
});
test('credential validation accepts valid response and masks failure', async () => {
  reply({browsers:[]});
  assert.deepEqual(await browserpairAuth.validate({auth:key}),{valid:true});
  reply({error:'agent_authentication_required'},401);
  const a=await browserpairAuth.validate({auth:key});
  assert.equal(a.valid,false);
  assert.ok(!JSON.stringify(a).includes(key));
});
test('list and presence use fixed TLS host and correct routes', async () => {
  reply({browsers:[{id:BR,label:'synthetic'}]});
  assert.equal((await run(listBrowsers)).browsers[0].id,BR);
  const c=calls.at(-1).options;
  assert.equal(c.hostname,'api.browserpair.com');
  assert.equal(c.rejectUnauthorized,true);
  assert.equal(c.minVersion,'TLSv1.2');
  assert.equal(c.agent,false);
  assert.equal(c.headers.Authorization,'Bearer '+key);
  reply({presence:{connected:true}});
  await run(getPresence,{browser_id:BR});
  assert.equal(calls.at(-1).options.path,'/v1/browsers/'+BR+'/presence');
});
test('start task uses stable key, zero effects and immutable confirmations',async()=>{
  reply({task:{id:TASK}},202);
  await run(startTask,{browser_id:BR,goal:'Read a sample page',domains:'QUOTES.TOSCRAPE.COM,quotes.toscrape.com',idempotency_key:'test-logical-run-001'});
  const c=calls.at(-1);
  assert.equal(c.options.method,'POST');
  assert.equal(c.options.path,'/v1/tasks');
  assert.equal(c.options.headers['Idempotency-Key'],'test-logical-run-001');
  assert.equal(c.body.browserId,BR);
  assert.deepEqual(c.body.contract.domains,['quotes.toscrape.com']);
  assert.equal(c.body.contract.maxSideEffects,0);
  assert.ok(c.body.contract.confirmations.includes('authentication'));
});
test('read state and cancel routes',async()=>{
  reply(current());await run(getTask,{task_id:TASK});
  assert.equal(calls.at(-1).options.path,'/v1/tasks/'+TASK);
  reply({task:{status:'cancelled'}});
  await run(cancelTask,{task_id:TASK});
  assert.equal(calls.at(-1).options.path,'/v1/tasks/'+TASK+'/cancel');
  assert.equal(calls.at(-1).options.method,'POST');
});
test('respond reads fresh generation and sends one action',async()=>{
  reply(current());reply({task:{status:'input_required'}});
  const n=calls.length;
  await run(respondTask,props);
  assert.equal(calls.length-n,2);
  assert.equal(calls[n].options.method,'GET');
  assert.deepEqual(calls[n+1].body,{interactionGeneration:2,action:{kind:'navigate',url:'https://quotes.toscrape.com/'}});
});
test('stale generation, uncertain or executing effect and wrong state refuse POST',async()=>{
  for (const st of [current(3),current(2,'effect_unknown'),current(2,'executing'),current(2,'verified_success','completed')]) {
    reply(st);
    const n=calls.length;
    await assert.rejects(run(respondTask,props),/not ready/);
    assert.equal(calls.length-n,1);
    assert.equal(calls.at(-1).options.method,'GET');
  }
});
test('done requires actual outcome claim and bounded criteria',async()=>{
  const action={kind:'done',summary:'Verified title',expectedOutcome:{criteria:[{kind:'text_contains',value:'Tags:'}]}};
  reply(current());reply({task:{status:'completed',verificationState:'outcome_verified'}});
  const result=await run(respondTask,{...props,action_json:JSON.stringify(action)});
  assert.equal(result.task.verificationState,'outcome_verified');
  assert.deepEqual(calls.at(-1).body.action,{...action,tabs:'close'});
  for(const a of [{kind:'done',summary:'fake success'},{kind:'done',summary:'x',expectedOutcome:{criteria:[]}},{kind:'done',summary:'x',expectedOutcome:{criteria:[{kind:'element_checked',ref:'r',value:true}]}}]){
    const n=calls.length;
    await assert.rejects(run(respondTask,{...props,action_json:JSON.stringify(a)}));
    assert.equal(calls.length,n);
  }
});
test('forbidden action types and extra authority fields fail locally',async()=>{
  const actions=['click','fill','press','select','upload','resolve_effect','user_step','webmcp_call'].map(kind=>({kind}));
  actions.push({kind:'navigate',url:'https://quotes.toscrape.com/',allowDownload:true},{kind:'blocked',summary:'x',acceptDialog:true},{kind:'done',summary:'x',expectedOutcome:{criteria:[{kind:'text_contains',value:'x',extra:'bad'}]}});
  for(const a of actions){
    const n=calls.length;
    await assert.rejects(run(respondTask,{...props,action_json:JSON.stringify(a)}));
    assert.equal(calls.length,n);
  }
});
test('malformed domains, ids, URLs and idempotency keys fail locally',async()=>{
  const p={browser_id:BR,goal:'Read a sample page',domains:'quotes.toscrape.com',idempotency_key:'test-logical-run-001'};
  const n=calls.length;
  for(const domains of ['https://a.com','a.com:123','localhost','a..com','a.com/path','-a.com','127.0.0.1'])
    await assert.rejects(run(startTask,{...p,domains}));
  for(const url of ['http://a.com','https://user:pass@a.com','https://a.com:123','https://a.com/#fragment','https://127.0.0.1'])
    await assert.rejects(run(respondTask,{...props,action_json:JSON.stringify({kind:'navigate',url})}));
  for(const browser_id of ['','../secret','brw_'+'x'.repeat(32)]) await assert.rejects(run(getPresence,{browser_id}));
  await assert.rejects(run(getTask,{task_id:TASK+'/cancel'}));
  for(const idempotency_key of ['short','bad key with spaces']) await assert.rejects(run(startTask,{...p,idempotency_key}));
  assert.equal(calls.length,n);
});
test('redirects, authentication errors and transport failures never retry or expose raw secrets',async()=>{
  let n=calls.length;
  reply({error:'unexpected'},302);
  await assert.rejects(run(listBrowsers),/redirect refused/);
  assert.equal(calls.length,n+1);
  reply({error:'agent_authentication_required'},401);
  await assert.rejects(run(listBrowsers),/HTTP 401: agent_authentication_required/);
  reply({error:key},500);
  await assert.rejects(run(listBrowsers),e=>!e.message.includes(key)&&e.message.includes('HTTP 500'));
  n=calls.length;
  replies.push({error:true});
  await assert.rejects(run(respondTask,props),/HTTPS request failed/);
  assert.equal(calls.length,n+1);
});
test('rejects invalid JSON and oversized response',async()=>{
  replies.push({raw:'not-json'});await assert.rejects(run(listBrowsers),/invalid JSON/);
  replies.push({raw:'x'.repeat(2*1024*1024+1)});await assert.rejects(run(listBrowsers),/size limit/);
});
