import { t, evidenceText, usd } from './i18n.js';
const $ = id => document.getElementById(id);
const direction = new URLSearchParams(location.search).get('direction');
if (['bench','film','ledger'].includes(direction)) document.documentElement.dataset.direction = direction;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let frames = [], cursor = 0, clock = null, previous = null;
const buttons = ['hero-play','story-play','story-back','story-next','story-scrub'].map($);
const scene = $('scene');
const actors = {API:'.api',Worker:'.worker',Provider:'.provider',Database:'.intent'};
const dollars = value => usd(value*100);
let failed = false;
function pulse(actor) {
  if(motion.matches) return;
  const dot = scene.querySelector('.pulse-'+actor);
  if (!dot) return;
  dot.classList.add('active');
  dot.querySelector('animateMotion')?.beginElement();
  setTimeout(()=>dot.classList.remove('active'),800);
}
function render(animate = false) {
  const frame = frames[cursor];
  if (!frame) return;
  const {step, protocol, index, total} = frame;
  const state = step.state;
  const corrected = protocol === 'corrected';
  const actor = step.actor;
  const end = index === total - 1;
  const bad = step.invariants.singleEffect === false;
  const isNewRun = previous?.protocol !== protocol;
  const transferred = state.transfers > (isNewRun ? 0 : previous?.step.state.transfers ?? 0);
  if (animate && transferred) pulse(corrected || state.transfers > 1 ? 'worker':'api');
  scene.dataset.bad = String(bad);
  scene.dataset.protocol = protocol;
  scene.dataset.good = String(corrected && end && state.transfers === 1);
  scene.dataset.api = String(!corrected && index >= 1);
  scene.dataset.worker = String(index >= (corrected ? 3 : 2));
  scene.dataset.outbox = String(corrected && state.outboxStatus !== null);
  $('paid').textContent = dollars(state.transfers);
  $('paid-count').textContent = t(state.transfers===1?'{n} transfer':'{n} transfers',{n:state.transfers});
  $('ledger-count').textContent = t(state.ledger===1?'{n} entry':'{n} entries',{n:state.ledger});
  $('api-state').textContent = t(corrected ? (index >= 1 ? 'Records' : 'Pending') : index >= 1 ? 'Executes' : 'Pending');
  $('worker-state').textContent = t(corrected ? (index >= 3 ? 'Claims' : 'Waiting') : index >= 2 ? 'Executes' : 'Pending');
  $('outbox-chip').textContent = t(state.outboxStatus === 'done' ? 'Outbox complete' : state.outboxStatus === 'running' ? 'Outbox claimed' : 'Durable outbox');
  $('register-total').textContent=dollars(state.transfers);
  $('register-first').textContent=state.transfers>=1?dollars(1):'—';
  $('register-second').textContent=state.transfers>=2?dollars(1):'—';
  $('register-ledger').textContent=$('ledger-count').textContent;
  $('register-status').textContent=t(bad?'Duplicate external effect':corrected&&end?'One external effect observed':state.transfers?'Transfer committed':'Waiting for execution');
  if (animate && transferred && !motion.matches && document.documentElement.dataset.direction==='ledger') {
    const entry=state.transfers===1?$('register-first'):$('register-second');
    entry.animate([{opacity:.25,transform:'translateX(-12px)'},{opacity:1,transform:'translateX(0)'}],{duration:480,easing:'cubic-bezier(.2,.8,.2,1)'});
  }
  scene.querySelectorAll('.node').forEach(node=>node.classList.remove('hot'));
  if (actors[actor]) scene.querySelector(actors[actor])?.classList.add('hot');
  scene.querySelector('.coin-one').classList.toggle('visible',state.transfers >= 1);
  scene.querySelector('.coin-two').classList.toggle('visible',state.transfers >= 2);
  $('protocol-name').textContent = t(corrected ? 'Corrected run' : 'Vulnerable run');
  $('act-label').textContent = t(corrected ? 'After' : 'Before')+' · '+t('event {n} of {total}',{n:index+1,total})+(bad?t(' · invariant violated'):end&&corrected?t(' · one transfer observed'):'');
  $('event-text').textContent = evidenceText(step.action);
  $('event-count').textContent = (cursor+1)+' / '+frames.length;
  $('story-scrub').value = String(cursor);
  $('story-back').disabled = cursor===0;
  $('story-next').disabled = cursor===frames.length-1;
  scene.setAttribute('aria-label',t('{protocol} execution. {action}. {amount} transferred. {ledger}.',{protocol:t(corrected?'corrected':'vulnerable'),action:evidenceText(step.action),amount:dollars(state.transfers)+' USD',ledger:t(state.ledger===1?'{n} ledger entry':'{n} ledger entries',{n:state.ledger})}));
  if(!clock) $('announcement').textContent=scene.getAttribute('aria-label');
  previous=frame;
}
function stop() {
  clearInterval(clock); clock=null;
  updatePlayButton();
}
function updatePlayButton() {
  const replay=cursor===frames.length-1;
  const label=clock?'Pause':replay?'Replay':'Play';
  $('story-play').replaceChildren(clock?'Ⅱ ':replay?'↻ ':'▶ ',Object.assign(document.createElement('span'),{textContent:t(label)}));
  $('story-play').setAttribute('aria-label',t(clock?'Pause experiment':replay?'Replay experiment':'Play experiment'));
}
function play() {
  if(clock){stop();return;}
  if(cursor===frames.length-1){cursor=0;previous=null;render();}
  clock=setInterval(()=>{
    if(cursor<frames.length-1){cursor++;render(true);}
    if(cursor===frames.length-1)stop();
  },1150);
  updatePlayButton();
}
$('story-play').addEventListener('click',play);
$('hero-play').addEventListener('click',()=>{
  if(!clock){cursor=0;previous=null;render();play();}
  $('theatre').scrollIntoView({block:'nearest'});
  $('story-play').focus({preventScroll:true});
});
$('story-back').addEventListener('click',()=>{stop();cursor=Math.max(0,cursor-1);render();updatePlayButton()});
$('story-next').addEventListener('click',()=>{stop();cursor=Math.min(frames.length-1,cursor+1);render(true);updatePlayButton()});
$('story-scrub').addEventListener('input',()=>{stop();cursor=Number($('story-scrub').value);render();updatePlayButton()});
motion.addEventListener('change',()=>{if(motion.matches)stop()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
function renderFailure() {
  $('act-label').textContent=t('Replay unavailable');
  $('event-text').textContent=t('The recorded trace could not be loaded. Open the raw evidence or reproduce the experiment from source.');
}
document.addEventListener('site:languagechange',()=>{
  if(failed)renderFailure();
  else if(frames.length){render();updatePlayButton();}
});
try {
  const response=await fetch('evidence/implementation.json');
  if(!response.ok)throw Error('HTTP '+response.status);
  const evidence=await response.json();
  for(const protocol of ['vulnerable','corrected']){
    const run=evidence.runs.find(r=>r.scenario==='race'&&r.protocol===protocol);
    if(!run?.steps?.length)throw Error('Missing trace');
    frames.push(...run.steps.map((step,index)=>({step,index,total:run.steps.length,protocol})));
  }
  $('story-scrub').max=String(frames.length-1);
  buttons.forEach(button=>button.disabled=false);
  render();
  // Explicit play keeps the first frame stable for scanning and respects reduced motion.
} catch(error) {
  failed=true;
  renderFailure();
  console.warn('Replay unavailable',error.message);
}
