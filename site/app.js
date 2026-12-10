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
  root.lastChild.append(el('strong', run.protocol), el('span', traceLabel + ' / ' + (stepIndex + 1) + ' of ' + run.steps.length + (cursor>stepIndex?' · held at end':'')));
  const metrics = el('div',undefined,'trace-metrics');
  for(const [label,value,failed] of [
    ['EXTERNAL EFFECT', '$'+(100*now.state.transfers),now.invariants?.singleEffect===false],
    ['LEDGER ENTRIES', String(now.state.ledger),now.invariants?.singleLedger===false],
    ['LOCAL STATUS', String(now.state.status).replaceAll('_',' '),now.invariants?.consistentCompletion===false],
  ]){
    const metric=el('div',undefined,failed?'metric fail':'metric');
    metric.append(el('span',label,'micro'),el('strong',value));metrics.append(metric);
  }
  root.append(metrics);
  const wrap = el('div', undefined, 'timeline-wrap');
  const timeline = el('div', undefined, 'timeline');
  timeline.setAttribute('role', 'group');
  timeline.setAttribute('aria-label', 'Execution order; select an event to inspect it');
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
    lane.append(el('span', actor, 'lane-name'));
    run.steps.forEach((s,i) => {
      const slot = el('div', undefined, 'event-slot');
      if (String(s.actor).toLowerCase() === actor.toLowerCase()) {
        const dot = el('button', String(i+1), 'event-dot' + (i === stepIndex ? ' current' : ''));
        dot.type='button';
        dot.title = s.action;
        dot.setAttribute('aria-label','Step '+(i+1)+': '+s.actor+' — '+s.action);
        if(i===stepIndex)dot.setAttribute('aria-current','step');
        dot.addEventListener('click',()=>{stop();cursor=i;render();$('scrub').focus({preventScroll:true});});
        if (i > stepIndex) dot.style.opacity = '.26';
        slot.append(dot);
      }
      lane.append(slot);
    });
    timeline.append(lane);
  }
  wrap.append(timeline); root.append(wrap);
  const action = el('div', undefined, 'step-action');
  action.append(el('strong', 'STEP ' + String(stepIndex+1).padStart(2,'0') + ' / ' + now.actor), el('span', now.action));
  root.append(action);
  const table = el('table', undefined, 'state-table');
  table.append(el('caption', 'STATE BEFORE → AFTER'));
  const head = el('thead'), header = el('tr');
  ['Variable','Before','After'].forEach(t => header.append(el('th',t)));
  head.append(header); table.append(head);
  const body = el('tbody');
  const keys = [...new Set([...Object.keys(before), ...Object.keys(now.state)])];
  const primary = new Set(['status','transfers','ledger']);
  const important = keys.filter(key => primary.has(key) || (stepIndex > 0 && !same(before[key],now.state[key])));
  const extras = keys.filter(key => !important.includes(key));
  function addRow(target,key) {
    const row = el('tr', undefined, same(before[key],now.state[key]) ? '' : 'changed');
    row.append(el('td',key),el('td',formatState(before[key])),el('td',formatState(now.state[key])));
    target.append(row);
  }
  important.forEach(key=>addRow(body,key));
  table.append(body); root.append(table);
  if(extras.length){
    const details=el('details',undefined,'state-details');
    details.append(el('summary','Inspect '+extras.length+' additional state variables'));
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
    line.append(mark, el('span',name + (value === false ? ' — violated' : value === undefined ? ' — not reported' : '')),el('span',value===true?' — holds':'','sr-only'));
    invs.append(line);
  }
  root.append(invs);
  if (stepIndex === run.steps.length - 1) root.append(el('p',run.outcome,'lab-caption'));
  if(run.rawLog){
    const link=el('a','Raw TLC output ↗','trace-source');
    link.href='evidence/raw/'+run.rawLog.split('/').at(-1);
    root.append(link);
  }
  if(run.safetyCheck){
    const link=el('a','Separate exhaustive safety check ↗','trace-source');
    link.href='evidence/raw/'+run.safetyCheck.split('/').at(-1);
    root.append(link);
  }
  return root;
}
function render() {
  const runs = selection().filter(run => Array.isArray(run.steps) && run.steps.length);
  const max = maxCursor(runs);
  cursor = Math.min(cursor,max);
  $('origin').textContent = data[source()]?.kind ?? 'Evidence unavailable';
  $('trace').replaceChildren();
  if (!runs.length) $('trace').append(el('p','No generated trace is available for this selection. Run the corresponding experiment to produce it.','empty'));
  else {
    const group = el('div',undefined,'runs' + (protocol === 'compare' ? ' comparing' : ''));
    runs.forEach(run => group.append(renderRun(run)));
    $('trace').append(group);
    if(protocol === 'compare' && runs.length !== 2) $('trace').append(el('p','One comparison trace is unavailable.','lab-caption'));
  }
  $('step-label').textContent = runs.length ? (cursor+1) + ' / ' + (max+1) : '0 / 0';
  $('scrub').max = String(max); $('scrub').value = String(cursor); $('scrub').disabled = !max;
  $('scrub').setAttribute('aria-valuetext',runs.length?'Step '+(cursor+1)+' of '+(max+1):'No trace');
  $('prev').disabled = cursor === 0; $('next').disabled = cursor >= max; $('reset').disabled = cursor === 0; $('play').disabled = !max;
  $('outcome').textContent = runs.length ? (protocol === 'compare' ? 'Aligned by step index, not wall-clock time. Each panel is a separate execution.' : 'Time flows downward. Lines show event order, not message causality. Highlighted cells changed in the selected transition.') : 'Missing evidence is not a passing result.';
  $('live-step').textContent=runs.map(run=>{
    const current=run.steps[Math.min(cursor,run.steps.length-1)];
    const failures=Object.entries(current.invariants??{}).filter(([,v])=>v===false).map(([k])=>invariantNames[k]??k);
    return run.protocol+': step '+(Math.min(cursor,run.steps.length-1)+1)+', '+current.actor+', '+current.action+'. '+(failures.length?'Violated: '+failures.join(', '):'All reported invariants hold.');
  }).join(' ');
  for(const mode of ['vulnerable','corrected','compare']) $(mode).setAttribute('aria-pressed',String(mode===protocol));
}
function stop() {
  clearInterval(timer); timer = undefined;
  $('play').textContent = '▶ Play'; $('play').setAttribute('aria-label','Play trace');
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
  $('play').textContent='Ⅱ Pause'; $('play').setAttribute('aria-label','Pause trace');
  timer=setInterval(()=>{cursor++;render();if(cursor>=max)stop();},1000);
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
  if(!item){target.textContent='Generated '+kind+' evidence unavailable.';return;}
  const dl=el('dl');
  for(const [key,value] of Object.entries(item.summary??{})) {
    if(key==='checks'||key.endsWith('Sha256')||(typeof value==='object'&&!Array.isArray(value)&&JSON.stringify(value).length>300))continue;
    dl.append(el('dt',key.replace(/([a-z])([A-Z])/g,'$1 $2').toUpperCase()),el('dd',showValue(value)));
  }
  if(!dl.childNodes.length) dl.append(el('dt','EXPORTED RUNS'),el('dd',String(item.runs.length)));
  target.replaceChildren(dl);
  if(kind==='formal'&&Array.isArray(item.summary?.checks)){
    const table=el('table',undefined,'state-table');
    table.append(el('caption','CORRECTED MODEL — COMPLETED STATE-SPACE SEARCHES'));
    const head=el('thead'), row=el('tr');
    ['Scenario','Distinct states','Queue remaining','Raw result'].forEach(t=>row.append(el('th',t)));head.append(row);table.append(head);
    const body=el('tbody');
    for(const check of item.summary.checks){
      const tr=el('tr'), link=el('a',check.exitCode===0?'Pass ↗':'Inspect ↗');
      link.href='evidence/raw/'+check.rawLog.split('/').at(-1);
      const td=el('td');td.append(link);
      tr.append(el('td',check.scenario),el('td',String(check.distinctStates)),el('td',String(check.statesLeftOnQueue)),td);body.append(tr);
    }
    table.append(body);target.append(table);
    target.append(el('p','A reachability witness is a separate check of a deliberately negated goal. Its counterexample establishes that the goal is reachable; it does not prove liveness.','lab-caption'));
  }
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
  const count=Object.values(data).reduce((n,d)=>n+d.runs.length,0);
  $('evidence-summary').textContent=count+' exported runs across '+Object.keys(data).length+' evidence sources. Read the source artifacts for the exact scope and outcomes.';
  try {
    const response=await fetch('evidence/spec.txt');
    if(response.ok)$('spec-preview').textContent=await response.text();
  }catch{}
  render();
}
const observer = new IntersectionObserver(entries=>{
  for(const entry of entries) if(entry.isIntersecting) {
    document.querySelectorAll('.contents a').forEach(a=>a.classList.toggle('active',a.hash==='#'+entry.target.id));
  }
},{rootMargin:'-10% 0px -65% 0px'});
document.querySelectorAll('article > section:not(.lab)').forEach(section=>observer.observe(section));
render();load();
