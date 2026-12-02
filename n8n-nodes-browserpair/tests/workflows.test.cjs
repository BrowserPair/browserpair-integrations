const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dir = path.join(__dirname, '../workflows');
const names = ['supplier-stock.json', 'back-office-export.json', 'portal-monitor.json'];
function load(name) { return JSON.parse(fs.readFileSync(path.join(dir,name),'utf8')); }
function code(workflow,name) { return workflow.nodes.find(n=>n.name===name).parameters.jsCode; }
function run(workflow,node,data,extra={}) {
  const { config, record, runIndex=0 } = extra;
  return vm.runInNewContext('(function(){'+code(workflow,node)+'})()',{
    URL,
    $runIndex:runIndex,
    $input:{first:()=>({json:data})},
    $:name=>({first:()=>({json:name==='Configure authorized browser'?config:{record}})}),
  },{timeout:1000});
}
for(const name of names) {
  const w=load(name);
  test(name+' is inactive, portable and has bounded read-only polling',()=>{
    assert.equal(w.active,false);
    assert.equal(w.nodes.length,20);
    const ids=new Set(w.nodes.map(n=>n.id));
    const nodeNames=new Set(w.nodes.map(n=>n.name));
    assert.equal(ids.size,w.nodes.length);
    assert.equal(nodeNames.size,w.nodes.length);
    assert.equal(w.nodes.filter(n=>n.type==='n8n-nodes-browserpair.browserPair').length,6);
    assert.equal(w.nodes.filter(n=>n.parameters.operation==='respond').length,2);
    assert.equal(w.nodes.find(n=>n.parameters.operation==='create').parameters.maxSideEffects,0);
    for(const n of w.nodes){assert.ok(!n.credentials);assert.notEqual(n.retryOnFail,true);}
    for(const [from,entry] of Object.entries(w.connections)){
      assert.ok(nodeNames.has(from));
      for(const branch of entry.main)for(const e of branch)assert.ok(nodeNames.has(e.node));
    }
    assert.throws(()=>run(w,'Configure authorized browser',{}),/Configure an authorized/);
  });
  const task={id:'tsk_synthetic',status:'input_required',interactionGeneration:3,interaction:{type:'observation',snapshot:{}}};
  test(name+' waits for fresh observation and stops on uncertain effects',()=>{
    assert.equal(run(w,'Check navigation readiness',{task})[0].json.ready,true);
    assert.equal(run(w,'Check observation readiness',{task})[0].json.ready,false);
    assert.equal(run(w,'Check observation readiness',{task:{...task,effectState:'verified_success'}})[0].json.ready,true);
    assert.throws(()=>run(w,'Check observation readiness',{task:{...task,effectState:'effect_unknown'}}),/Uncertain/);
    assert.throws(()=>run(w,'Check observation readiness',{task:{...task,effectState:'verified_failure'}}),/Navigation failed/);
    assert.throws(()=>run(w,'Check navigation readiness',{task:{...task,status:'confirmation_required'}}),/Human action/);
    assert.throws(()=>run(w,'Check navigation readiness',{task:{...task,status:'queued'}},{runIndex:5}),/Timed out/);
  });
  test(name+' does not accept a needs-review result or a replay',()=>{
    assert.throws(()=>run(w,'Reject duplicate or completed task',{task:{...task,replayed:true}}),/already belongs/);
    assert.throws(()=>run(w,'Check final verification',{task:{...task,status:'completed',verificationState:'needs_review'}}),/needs review/);
    assert.equal(run(w,'Check final verification',{task:{...task,status:'completed',verificationState:'outcome_verified'}})[0].json.ready,true);
    assert.throws(()=>run(w,'Verified record only',{task:{...task,status:'completed',verificationState:'needs_review'}},{record:{}}),/Unverified/);
  });
}
test('Supplier sample parses quantity, does not transfer page text',()=>{
  const w=load(names[0]);
  const url='https://books.toscrape.com/catalogue/a-light-in-the-attic_1000/index.html';
  const config={url,expectedText:'In stock'};
  const task={id:'tsk_synthetic',interactionGeneration:4,interaction:{snapshot:{url,text:'Sample product In stock (22 available)'}}};
  const r=run(w,'Prepare verified result',{task},{config})[0].json;
  assert.equal(r.record.availableQuantity,22);
  assert.equal(r.action.kind,'done');
  assert.equal(r.action.expectedOutcome.criteria.length,2);
  assert.ok(!('text' in r.record));
  assert.throws(()=>run(w,'Prepare verified result',{task:{...task,interaction:{snapshot:{url:'https://books.toscrape.com/other',text:'In stock (22 available)'}}}},{config}),/Unexpected navigation/);
});
test('Back-office sample parses only structured product fields',()=>{
  const w=load(names[1]);const url='https://books.toscrape.com/catalogue/a-light-in-the-attic_1000/index.html';
  const config={url,expectedText:'Product Information'};
  const task={id:'tsk_synthetic',interactionGeneration:4,interaction:{snapshot:{url,text:'Product Information UPC a897fe39b1053632 Price (excl. tax) GBP51.77 In stock (22 available)'}}};
  const r=run(w,'Prepare verified result',{task},{config})[0].json;
  assert.equal(r.record.productCode,'a897fe39b1053632');
  assert.equal(r.record.netPrice,51.77);
  assert.equal(r.record.availableQuantity,22);
});
test('Portal sample reports marker status and change',()=>{
  const w=load(names[2]);const url='https://example.com/';
  const config={url,expectedText:'Example Domain',previousStatus:'unknown'};
  const task={id:'tsk_synthetic',interactionGeneration:4,interaction:{snapshot:{url,text:'Example Domain'}}};
  const r=run(w,'Prepare verified result',{task},{config})[0].json;
  assert.equal(r.record.status,'expected-marker-present');
  assert.equal(r.record.changed,true);
});
