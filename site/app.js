import { t, evidenceText, usd, syncLinks } from './i18n.js';
const $ = id => document.getElementById(id);
const el = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
};
const actors = ['API', 'Worker', 'Database', 'Provider', 'Recovery'];
const invariantNames = {
  singleEffect: 'At most one external effect',
  singleLedger: 'At most one ledger entry',
  safeUnknown: 'If uncertain, protect durable intent',
  consistentCompletion: 'If completed, effect and ledger agree',
};
const data = {};
let protocol = 'vulnerable', cursor = 0, timer;
const source = () => $('source').value;
const scenario = () => $('scenario').value;
const selection = () => (data[source()]?.runs ?? []).filter(run =>
  run.scenario === scenario() && (protocol === 'compare' || run.protocol === protocol))
  .sort((a,b) => b.protocol.localeCompare(a.protocol));
const maxCursor = runs => Math.max(0, ...runs.map(run => run.steps.length - 1));
const showValue = value => value === undefined ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value);
const formatState = value => {
  if(value && !Array.isArray(value) && typeof value==='object' && Object.values(value).every(v=>typeof v!=='object'))
    return Object.entries(value).map(([k,v])=>k+': '+String(v)).join('\n');
  return showValue(value);
};
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
function renderRun(run) {
  const stepIndex = Math.min(cursor, run.steps.length - 1);
  const now = run.steps[stepIndex];
  const before = stepIndex > 0 ? run.steps[stepIndex - 1].state : {};
  const root = el('div', undefined, 'run');
  root.append(el('div', undefined, 'run-title'));
  const traceLabel = run.traceKind === 'counterexample' ? 'TLC counterexample' :
    run.traceKind === 'reachability-witness' ? 'TLC reachability witness' :
    (run.kind ?? run.source) === 'integration' ? 'PostgreSQL execution' : (run.kind ?? run.source ?? data[source()].kind);
  root.lastChild.append(el('strong', t(run.protocol)), el('span', t(traceLabel) + ' / ' + t('{n} of {total}',{n:stepIndex+1,total:run.steps.length}) + (cursor>stepIndex?t(' · held at end'):'')));
  const metrics = el('div',undefined,'trace-metrics');
  for(const [label,value,failed] of [
    ['EXTERNAL EFFECT (USD)', usd(100*now.state.transfers),now.invariants?.singleEffect===false],
    ['LEDGER ENTRIES', String(now.state.ledger),now.invariants?.singleLedger===false],
    ['LOCAL STATUS', t(String(now.state.status).replaceAll('_',' ')),now.invariants?.consistentCompletion===false],
  ]){
    const metric=el('div',undefined,failed?'metric fail':'metric');
    metric.append(el('span',t(label),'micro'),el('strong',value));metrics.append(metric);
  }
  root.append(metrics);
  const wrap = el('div', undefined, 'timeline-wrap');
  const timeline = el('div', undefined, 'timeline');
  timeline.setAttribute('role', 'group');
  timeline.setAttribute('aria-label', t('Execution order; select an event to inspect it'));
  const ns='http://www.w3.org/2000/svg', svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 500 '+run.steps.length*28);
  svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
  svg.classList.add('chronology');
  const point=(s,i)=>[(actors.findIndex(a=>a.toLowerCase()===String(s.actor).toLowerCase())+.5)*100,(i+.5)*28];
  for(let i=1;i<run.steps.length;i++){
    const a=point(run.steps[i-1],i-1),b=point(run.steps[i],i);
    if(a[0]<0||b[0]<0)continue;
    const line=document.createElementNS(ns,'line');
    line.setAttribute('x1',a[0]);line.setAttribute('y1',a[1]);line.setAttribute('x2',b[0]);line.setAttribute('y2',b[1]);
    line.setAttribute('vector-effect','non-scaling-stroke');
    line.classList.add(i===stepIndex?'active-segment':i>stepIndex?'future-segment':'past-segment');
    svg.append(line);
  }
  timeline.append(svg);
  // Show the complete sequence, with the cursor highlighted; future events are pale.
  for (const actor of actors) {
    const lane = el('div', undefined, 'lane');
    lane.append(el('span', t(actor), 'lane-name'));
    run.steps.forEach((s,i) => {
      const slot = el('div', undefined, 'event-slot');
      if (String(s.actor).toLowerCase() === actor.toLowerCase()) {
        const dot = el('button', String(i+1), 'event-dot' + (i === stepIndex ? ' current' : ''));
        dot.type='button';
        dot.title = evidenceText(s.action);
        dot.setAttribute('aria-label',t('Step {n}: {actor} — {action}',{n:i+1,actor:t(s.actor),action:evidenceText(s.action)}));
        if(i===stepIndex)dot.setAttribute('aria-current','step');
        dot.addEventListener('click',()=>{stop();cursor=i;render();$('scrub').focus({preventScroll:true});});
        if (i > stepIndex) dot.classList.add('future');
        slot.append(dot);
      }
      lane.append(slot);
    });
    timeline.append(lane);
  }
  wrap.append(timeline); root.append(wrap);
  const action = el('div', undefined, 'step-action');
  action.append(el('strong', t('STEP {n} / {actor}',{n:String(stepIndex+1).padStart(2,'0'),actor:t(now.actor)})), el('span', evidenceText(now.action)));
  root.append(action);
  const table = el('table', undefined, 'state-table');
  table.append(el('caption', t('STATE BEFORE → AFTER · ORIGINAL VALUES')));
  const head = el('thead'), header = el('tr');
  ['Variable','Before','After'].forEach(key => header.append(Object.assign(el('th',t(key)),{scope:'col'})));
  head.append(header); table.append(head);
  const body = el('tbody');
  const keys = [...new Set([...Object.keys(before), ...Object.keys(now.state)])];
  const primary = new Set(['status','transfers','ledger']);
  const important = keys.filter(key => primary.has(key) || (stepIndex > 0 && !same(before[key],now.state[key])));
  const extras = keys.filter(key => !important.includes(key));
  function addRow(target,key) {
    const row = el('tr', undefined, same(before[key],now.state[key]) ? '' : 'changed');
    row.append(...[key,formatState(before[key]),formatState(now.state[key])].map(value=>Object.assign(el('td',value),{lang:'en'})));
    target.append(row);
  }
  important.forEach(key=>addRow(body,key));
  table.append(body); root.append(table);
  if(extras.length){
    const details=el('details',undefined,'state-details');
    details.append(el('summary',t('Inspect {n} additional state variables',{n:extras.length})));
    const extraTable=el('table',undefined,'state-table');
    const extraHead=head.cloneNode(true), extraBody=el('tbody');
    extras.forEach(key=>addRow(extraBody,key));
    extraTable.append(extraHead,extraBody); details.append(extraTable); root.append(details);
  }
  const invs = el('div',undefined,'invariants');
  for (const [key,name] of Object.entries(invariantNames)) {
    const value = now.invariants?.[key];
    const line = el('div',undefined,'inv ' + (value === false ? 'fail' : value === true ? '' : 'unknown'));
    const mark=el('span',value === true ? '✓' : value === false ? '×' : '—','mark');
    mark.setAttribute('aria-hidden','true');
    line.append(mark, el('span',t(name) + (value === false ? t(' — violated') : value === undefined ? t(' — not reported') : '')),el('span',value===true?t(' — holds'):'','sr-only'));
    invs.append(line);
  }
  // Lead with the selected event and invariant status, then reveal the chronology and state.
  root.insertBefore(action,wrap);
  root.insertBefore(invs,wrap);
  if (stepIndex === run.steps.length - 1) root.append(el('p',evidenceText(run.outcome),'lab-caption'));
  if(run.rawLog){
    const link=el('a',t('Raw TLC output ↗'),'trace-source');
    link.href='evidence/raw/'+run.rawLog.split('/').at(-1);
    root.append(link);
  }
  if(run.safetyCheck){
    const link=el('a',t('Separate exhaustive safety check ↗'),'trace-source');
    link.href='evidence/raw/'+run.safetyCheck.split('/').at(-1);
    root.append(link);
  }
  return root;
}
function render() {
  const runs = selection().filter(run => Array.isArray(run.steps) && run.steps.length);
  const max = maxCursor(runs);
  cursor = Math.min(cursor,max);
  $('origin').textContent = t(data[source()]?.kind ?? 'Evidence unavailable');
  $('trace').replaceChildren();
  if (!runs.length) $('trace').append(el('p',t('No generated trace is available for this selection. Run the corresponding experiment to produce it.'),'empty'));
  else {
    if(protocol === 'compare' && runs.length === 2){
      const comparison=el('div',undefined,'comparison-overview');
      comparison.setAttribute('role','group');
      comparison.setAttribute('aria-label',t('Compare'));
      runs.forEach(run=>{
        const step=run.steps[Math.min(cursor,run.steps.length-1)];
        const card=el('div',undefined,'comparison-reading'+(step.invariants.singleEffect===false?' is-violated':''));
        card.append(el('span',t(run.protocol)),el('strong',usd(100*step.state.transfers)),el('small',t('EXTERNAL EFFECT (USD)')));
        comparison.append(card);
      });
      $('trace').append(comparison);
    }
    const group = el('div',undefined,'runs' + (protocol === 'compare' ? ' comparing' : ''));
    runs.forEach(run => group.append(renderRun(run)));
    $('trace').append(group);
    if(protocol === 'compare' && runs.length !== 2) $('trace').append(el('p',t('One comparison trace is unavailable.'),'lab-caption'));
  }
  $('step-label').textContent = runs.length ? (cursor+1) + ' / ' + (max+1) : '0 / 0';
  $('scrub').max = String(max); $('scrub').value = String(cursor); $('scrub').disabled = !max;
  $('scrub').setAttribute('aria-valuetext',runs.length?t('Step {n} of {total}',{n:cursor+1,total:max+1}):t('No trace'));
  $('prev').disabled = cursor === 0; $('next').disabled = cursor >= max; $('reset').disabled = cursor === 0; $('play').disabled = !max;
  $('outcome').textContent = t(runs.length ? (protocol === 'compare' ? 'Aligned by step index, not wall-clock time. Each panel is a separate execution.' : 'Time flows downward. Lines show event order, not message causality. Highlighted cells changed in the selected transition.') : 'Missing evidence is not a passing result.');
  $('live-step').textContent=runs.map(run=>{
    const current=run.steps[Math.min(cursor,run.steps.length-1)];
    const failures=Object.entries(current.invariants??{}).filter(([,v])=>v===false).map(([k])=>t(invariantNames[k]??k));
    return t('{protocol}: step {n}, {actor}, {action}. {result}',{protocol:t(run.protocol),n:Math.min(cursor,run.steps.length-1)+1,actor:t(current.actor),action:evidenceText(current.action),result:failures.length?t('Violated: {failures}',{failures:failures.join(', ')}):t('All reported invariants hold.')});
  }).join(' ');
  for(const mode of ['vulnerable','corrected','compare']) $(mode).setAttribute('aria-pressed',String(mode===protocol));
  syncLinks($('trace'));
}
function updatePlayButton() {
  $('play').textContent = timer ? 'Ⅱ '+t('Pause') : '▶ '+t('Play');
  $('play').setAttribute('aria-label',t(timer?'Pause trace':'Play trace'));
}
function stop() {
  clearInterval(timer); timer = undefined;
  updatePlayButton();
}
function change() {stop();cursor=0;render();}
$('source').addEventListener('change',change); $('scenario').addEventListener('change',change);
for(const mode of ['vulnerable','corrected','compare']) $(mode).addEventListener('click',()=>{protocol=mode;change();});
$('reset').addEventListener('click',change);
$('prev').addEventListener('click',()=>{stop();cursor=Math.max(0,cursor-1);render();});
$('next').addEventListener('click',()=>{stop();cursor++;render();});
$('scrub').addEventListener('input',event=>{stop();cursor=Number(event.target.value);render();});
$('play').addEventListener('click',()=>{
  if(timer){stop();return;}
  const max=maxCursor(selection());
  if(cursor>=max){cursor=0;render();}
  timer=setInterval(()=>{cursor++;render();if(cursor>=max)stop();},1000);
  updatePlayButton();
});
function explore(kind,caseId,mode) {
  $('source').value=kind; $('scenario').value=caseId; protocol=mode;change();
  $('lab').scrollIntoView({block:'start'});$('source').focus({preventScroll:true});
}
document.querySelectorAll('[data-explore]').forEach(button=>button.addEventListener('click',()=>explore('formal',button.dataset.explore,'vulnerable')));
$('compare-link').addEventListener('click',()=>explore(source(),scenario(),'compare'));
$('experiment-link').addEventListener('click',()=>explore('implementation',scenario(),'compare'));
function renderSummary(kind) {
  const target=$(kind+'-summary'), item=data[kind];
  if(!item){target.textContent=t('Generated {kind} evidence unavailable.',{kind:t(kind)});return;}
  const wasOpen=target.querySelector('.raw-summary')?.open ?? false;
  const focusedSummary=target.querySelector('.raw-summary > summary')===document.activeElement;
  const dl=el('dl');
  for(const [key,value] of Object.entries(item.summary??{})) {
    // Preserve structured metadata verbatim below, without flooding the reading path.
    if(key.endsWith('Sha256'))continue;
    if(value!==null&&typeof value==='object'){
      // A small scope/invariant list is meaningful in the overview; full check records belong in the disclosure.
      if(key!=='bound'&&key!=='invariants')continue;
      const dd=el('dd');
      const list=el('ul',undefined,'summary-terms');
      list.lang='en';
      const terms=Array.isArray(value)?value:Object.entries(value).map(([name,count])=>`${name}: ${count}`);
      for(const term of terms)list.append(el('li',String(term)));
      dd.append(list);
      dl.append(el('dt',t(key.toUpperCase())),dd);
      continue;
    }
    const raw=showValue(value);
    const dd=el('dd',t(raw));
    if(typeof value==='object')dd.lang='en';
    dl.append(el('dt',t(key.replace(/([a-z])([A-Z])/g,'$1 $2').toUpperCase())),dd);
  }
  if(!dl.childNodes.length) dl.append(el('dt',t('EXPORTED RUNS')),el('dd',String(item.runs.length)));
  target.replaceChildren(dl);
  if(kind==='formal'&&Array.isArray(item.summary?.checks)){
    const table=el('table',undefined,'state-table');
    table.append(el('caption',t('CORRECTED MODEL — COMPLETED STATE-SPACE SEARCHES')));
    const head=el('thead'), row=el('tr');
    ['Scenario','Distinct states','Queue remaining','Raw result'].forEach(key=>row.append(Object.assign(el('th',t(key)),{scope:'col'})));head.append(row);table.append(head);
    const body=el('tbody');
    for(const check of item.summary.checks){
      const tr=el('tr'), link=el('a',t(check.exitCode===0?'Pass ↗':'Inspect ↗'));
      link.href='evidence/raw/'+check.rawLog.split('/').at(-1);
      const td=el('td');td.append(link);
      tr.append(el('td',t(check.scenario)),el('td',String(check.distinctStates)),el('td',String(check.statesLeftOnQueue)),td);body.append(tr);
    }
    table.append(body);target.append(table);
    target.append(el('p',t('A reachability witness is a separate check of a deliberately negated goal. Its counterexample establishes that the goal is reachable; it does not prove liveness.'),'lab-caption'));
  }
  const details=el('details',undefined,'raw-summary');
  details.open=wasOpen;
  const rawLink=el('a',t(kind==='formal'?'Formal evidence JSON ↗':'Implementation evidence JSON ↗'));
  rawLink.href='evidence/'+kind+'.json';
  const raw=el('pre',JSON.stringify(item.summary??{},null,2));
  raw.lang='en';raw.tabIndex=0;
  details.append(el('summary',t('Original evidence and code (English)')),raw,rawLink);
  target.append(details);
  syncLinks(target);
  if(focusedSummary)details.querySelector('summary').focus({preventScroll:true});
}
let loaded=false;
function renderProvenance() {
  const count=Object.values(data).reduce((n,d)=>n+d.runs.length,0);
  $('evidence-summary').textContent=t('{count} exported runs across {sources} evidence sources. Read the source artifacts for the exact scope and outcomes.',{count,sources:Object.keys(data).length});
}
async function load() {
  await Promise.all(['formal','implementation'].map(async kind=>{
    try {
      const response=await fetch('evidence/'+kind+'.json');
      if(!response.ok)throw Error(String(response.status));
      const item=await response.json();
      if(!Array.isArray(item.runs))throw Error('Invalid evidence schema');
      data[kind]=item;
    } catch(error){ console.warn(kind+' evidence unavailable:',error.message); }
    renderSummary(kind);
  }));
  loaded=true;
  renderProvenance();
  try {
    const response=await fetch('evidence/spec.txt');
    if(response.ok){$('spec-preview').textContent=await response.text();$('spec-unavailable').hidden=true;}
  }catch{}
  render();
}
const observer = new IntersectionObserver(entries=>{
  for(const entry of entries) if(entry.isIntersecting) {
    document.querySelectorAll('.contents a').forEach(a=>a.classList.toggle('active',a.hash==='#'+entry.target.id));
  }
},{rootMargin:'-10% 0px -65% 0px'});
document.querySelectorAll('article > section:not(.lab)').forEach(section=>observer.observe(section));
document.addEventListener('site:languagechange',()=>{
  render();updatePlayButton();
  if(loaded){for(const kind of ['formal','implementation'])renderSummary(kind);renderProvenance();}
});
updatePlayButton();
render();load();
