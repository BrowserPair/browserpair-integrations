const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const examples = [
  {
    file: 'supplier-stock.json',
    name: 'Check supplier stock in your signed-in Chrome with BrowserPair',
    url: 'https://books.toscrape.com/catalogue/a-light-in-the-attic_1000/index.html',
    expectedText: 'In stock',
    logicalRunId: 'demo-stock-001',
    goal: 'Read only the product availability and report the available quantity. Do not change any page or account data.',
    parse: `const m = text.match(/In stock\\s*\\(\\s*(\\d+)\\s+available\\s*\\)/i);
if (!m) throw new Error('Expected stock quantity not present in the observation');
const record = { availableQuantity: Number(m[1]), sourceUrl: url };`,
  },
  {
    file: 'back-office-export.json',
    name: 'Extract a product record from a back-office portal with BrowserPair',
    url: 'https://books.toscrape.com/catalogue/a-light-in-the-attic_1000/index.html',
    expectedText: 'Product Information',
    logicalRunId: 'demo-backoffice-001',
    goal: 'Read the synthetic product record for a downstream data import. Do not submit or edit anything.',
    parse: `const upc = text.match(/\\bUPC\\s+([a-f0-9]{16})\\b/i);
const stock = text.match(/In stock\\s*\\(\\s*(\\d+)\\s+available\\s*\\)/i);
const price = text.match(/Price\\s*\\(excl\\.\\s*tax\\)\\s*[^0-9]*(\\d+(?:\\.\\d{2})?)/i);
if (!upc || !stock || !price) throw new Error('Expected sample product fields not found');
const record = { productCode: upc[1], netPrice: Number(price[1]), currency: 'GBP', availableQuantity: Number(stock[1]), sourceUrl: url };`,
  },
  {
    file: 'portal-monitor.json',
    name: 'Check an authorized portal status and report changes with BrowserPair',
    url: 'https://quotes.toscrape.com/',
    expectedText: 'The world as we have created it',
    evidenceText: 'Tags:',
    logicalRunId: 'demo-portal-001',
    goal: 'Check the public scraping sandbox for an expected marker without changing the page.',
    parse: `const present = text.toLowerCase().includes(config.expectedText.toLowerCase());
const status = present ? 'expected-marker-present' : 'unexpected';
const record = { status, previousStatus: config.previousStatus, changed: config.previousStatus !== status, sourceUrl: url };
const criteria = [{kind:'url_equals',value:url},{kind:'text_contains',value:config.evidenceText},{kind:present?'text_contains':'text_absent',value:config.expectedText}];`,
  },
];

const bpType = 'n8n-nodes-browserpair.browserPair';
const uid = (seed) => {
  const h = crypto.createHash('sha256').update(seed).digest('hex');
  return [h.slice(0,8),h.slice(8,12),'4'+h.slice(13,16),'8'+h.slice(17,20),h.slice(20,32)].join('-');
};

function workflow(example) {
  const nodes = [], connections = {};
  const node = (name, type, typeVersion, parameters, x, y=0) => {
    nodes.push({parameters,id:uid(example.file+':'+name),name,type,typeVersion,position:[x,y]});
    return name;
  };
  const bp = (name, parameters, x,y=0) => node(name,bpType,1,parameters,x,y);
  const code = (name,jsCode,x,y=0) => node(name,'n8n-nodes-base.code',2,{jsCode},x,y);
  const connect = (from,to,branch=0) => {
    connections[from] ??= {main:[]};
    connections[from].main[branch] ??= [];
    connections[from].main[branch].push({node:to,type:'main',index:0});
  };
  const wait = (name,x,y=0) => node(name,'n8n-nodes-base.wait',1.1,{resume:'timeInterval',amount:3,unit:'seconds'},x,y);
  const gate = (name,x,y=0) => node(name,'n8n-nodes-base.if',2.2,{
    conditions:{options:{caseSensitive:true,leftValue:'',typeValidation:'strict',version:2},conditions:[{id:uid(example.file+name+'condition'),leftValue:'={{ $json.ready }}',rightValue:'',operator:{type:'boolean',operation:'true',singleValue:true}}],combinator:'and'},options:{}
  },x,y);
  const pollCode = (phase) => `const t = $input.first().json.task;
if (!t || !t.id) throw new Error('BrowserPair returned no task');
if (t.effectState === 'effect_unknown' || t.status === 'effect_unknown') throw new Error('Uncertain browser effect: inspect task ' + t.id + ' manually; do not retry an action');
if (t.status === 'failed' || t.status === 'cancelled') throw new Error('BrowserPair task stopped: ' + t.id + ' (' + t.status + ')');
if (t.status === 'confirmation_required' || t.status === 'user_step_required' || t.status === 'blocked') throw new Error('Human action required: inspect ' + t.id + ' in BrowserPair; do not bypass approval');
const phase = ${JSON.stringify(phase)};
if (phase === 'finish' && t.status === 'completed') {
  if (t.verificationState !== 'outcome_verified') throw new Error('Result needs review: ' + t.id);
  return [{json:{task:t,ready:true}}];
}
if (phase === 'observe' && t.effectState === 'verified_failure') throw new Error('Navigation failed: '+t.id);
if (phase !== 'finish' && t.status === 'input_required' && t.interaction?.type === 'observation' && Number.isSafeInteger(t.interactionGeneration) && t.interactionGeneration > 0 && !['prepared','executing'].includes(t.effectState) && (phase !== 'observe' || t.effectState === 'verified_success')) return [{json:{task:t,ready:true}}];
if (!['queued','dispatched','accepted','running','active','action_pending','input_required','completed'].includes(t.status)) throw new Error('Unexpected task state: '+t.id);
if (t.status === 'completed') throw new Error('Task ended before expected action: ' + t.id);
if ($runIndex >= 5) throw new Error('Timed out waiting for BrowserPair task ' + t.id + '; inspect or cancel it; do not create a duplicate');
return [{json:{task:t,ready:false}}];`;
  const start = node('When clicking Execute workflow','n8n-nodes-base.manualTrigger',1,{},0);
  const config = code('Configure authorized browser', `// Replace the placeholder browser ID using BrowserPair > Browser > Get Many.
// Keep the run ID for retries of the same logical task; change for a new task.
const config = ${JSON.stringify({browserId:'brw_REPLACE_ME',url:example.url,expectedText:example.expectedText,logicalRunId:example.logicalRunId,previousStatus:'unknown',goal:example.goal,...(example.evidenceText ? {evidenceText:example.evidenceText}: {})},null,2)};
if (config.browserId === 'brw_REPLACE_ME') throw new Error('Configure an authorized BrowserPair browser ID first');
// n8n Code nodes do not expose the WHATWG URL global. Accept ordinary HTTPS
// DNS hostnames only, without credentials, custom ports, fragments or backslashes.
const match = typeof config.url === 'string' && config.url.match(/^https:\\/\\/([A-Za-z0-9.-]+)(?:[/?][^\\s\\\\#]*)?$/);
const hostname = match ? match[1].toLowerCase() : '';
if (!match || !hostname.includes('.') || hostname.length > 253 || !hostname.split('.').every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) || !config.expectedText) throw new Error('Configure an HTTPS URL with a DNS hostname and an expected page marker');
return [{json:{...config,domains:hostname}}];`,240);
  const create = bp('Create read-only task',{resource:'task',operation:'create',browserId:'={{ $json.browserId }}',goal:'={{ $json.goal }}',domains:'={{ $json.domains }}',idempotencyKey:'={{ $json.logicalRunId }}',maxSideEffects:0},480);
  const checkCreate = code('Reject duplicate or completed task',`const t=$input.first().json.task;
if(!t || !t.id) throw new Error('No task ID returned');
if(t.replayed) throw new Error('This run ID already belongs to task '+t.id+'; inspect it before starting a new logical run');
return [{json:{task:t}}];`,720);
  const w1=wait('Wait before navigation',960);
  const g1=bp('Read state before navigation',{resource:'task',operation:'get',taskId:'={{ $("Create read-only task").first().json.task.id }}'},1200);
  const c1=code('Check navigation readiness',pollCode('navigate'),1440);
  const i1=gate('Ready to navigate',1680);
  const nav=bp('Navigate once',{resource:'task',operation:'respond',taskId:'={{ $json.task.id }}',interactionGeneration:'={{ $json.task.interactionGeneration }}',action:'={{ JSON.stringify({kind:"navigate",url:$("Configure authorized browser").first().json.url}) }}'},1920);
  const w2=wait('Wait for observation',2160);
  const g2=bp('Read page observation',{resource:'task',operation:'get',taskId:'={{ $("Create read-only task").first().json.task.id }}'},2400);
  const c2=code('Check observation readiness',pollCode('observe'),2640);
  const i2=gate('Observation ready',2880);
  const parse=code('Prepare verified result',`const t=$input.first().json.task;
const config=$("Configure authorized browser").first().json;
const snapshot=t.interaction?.snapshot;
const text=typeof snapshot?.text === 'string' ? snapshot.text : '';
const url=snapshot?.url;
if (typeof url !== 'string' || url !== config.url) throw new Error('Unexpected navigation URL; inspect task '+t.id);
${example.evidenceText ? "if (typeof config.evidenceText !== 'string' || !config.evidenceText.trim() || config.evidenceText.toLowerCase() === config.expectedText.toLowerCase() || !text.toLowerCase().includes(config.evidenceText.toLowerCase())) throw new Error('Stable page evidence not present; inspect task '+t.id);" : "if (!text.includes(config.expectedText)) throw new Error('Expected marker not present; inspect task '+t.id);"}
${example.parse}
return [{json:{taskId:t.id,interactionGeneration:t.interactionGeneration,record,action:{kind:'done',summary:'Read-only observation validated',expectedOutcome:{${example.evidenceText ? 'criteria' : "criteria:[{kind:'url_equals',value:url},{kind:'text_contains',value:config.expectedText}]"}},tabs:'close'}}}];`,3120);
  const done=bp('Finish with independent evidence',{resource:'task',operation:'respond',taskId:'={{ $json.taskId }}',interactionGeneration:'={{ $json.interactionGeneration }}',action:'={{ JSON.stringify($json.action) }}'},3360);
  const w3=wait('Wait for verification',3600);
  const g3=bp('Read final task',{resource:'task',operation:'get',taskId:'={{ $("Create read-only task").first().json.task.id }}'},3840);
  const c3=code('Check final verification',pollCode('finish'),4080);
  const i3=gate('Result verified',4320);
  const output=code('Verified record only',`const task=$input.first().json.task;
if (task.status !== 'completed' || task.verificationState !== 'outcome_verified') throw new Error('Unverified task result');
const record=$("Prepare verified result").first().json.record;
return [{json:{...record,taskId:task.id,verificationState:task.verificationState}}];`,4560);
  [start,config,create,checkCreate,w1,g1,c1,i1].reduce((a,b)=>(connect(a,b),b));
  connect(i1,nav,0);connect(i1,w1,1);
  [nav,w2,g2,c2,i2].reduce((a,b)=>(connect(a,b),b));
  connect(i2,parse,0);connect(i2,w2,1);
  [parse,done,w3,g3,c3,i3].reduce((a,b)=>(connect(a,b),b));
  connect(i3,output,0);connect(i3,w3,1);
  return {name:example.name,nodes,connections,active:false,settings:{executionOrder:'v1',saveManualExecutions:false,saveDataSuccessExecution:'none',saveDataErrorExecution:'none'},pinData:{},tags:[]};
}

for (const example of examples) {
  fs.writeFileSync(path.join(__dirname,'..','workflows',example.file),JSON.stringify(workflow(example),null,2)+'\n');
}
