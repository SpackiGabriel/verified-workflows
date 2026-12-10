const $ = id => document.getElementById(id);
const direction = new URLSearchParams(location.search).get('direction');
if (['bench','film','ledger'].includes(direction)) document.documentElement.dataset.direction = direction;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let frames = [], cursor = 0, clock = null, previous = null;
const buttons = ['hero-play','story-play','story-back','story-next','story-scrub'].map($);
const scene = $('scene');
const actors = {API:'.api',Worker:'.worker',Provider:'.provider',Database:'.intent'};
const dollars = value => '$'+(value*100);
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
  $('paid-count').textContent = state.transfers+' transfer'+(state.transfers===1?'':'s');
  $('ledger-count').textContent = state.ledger+' entr'+(state.ledger===1?'y':'ies');
  $('api-state').textContent = corrected ? (index >= 1 ? 'Records' : 'Pending') : index >= 1 ? 'Executes' : 'Pending';
  $('worker-state').textContent = corrected ? (index >= 3 ? 'Claims' : 'Waiting') : index >= 2 ? 'Executes' : 'Pending';
  $('outbox-chip').textContent = state.outboxStatus === 'done' ? 'Outbox complete' : state.outboxStatus === 'running' ? 'Outbox claimed' : 'Durable outbox';
  $('register-total').textContent=dollars(state.transfers);
  $('register-first').textContent=state.transfers>=1?'$100':'—';
  $('register-second').textContent=state.transfers>=2?'$100':'—';
  $('register-ledger').textContent=$('ledger-count').textContent;
  $('register-status').textContent=bad?'Duplicate external effect':corrected&&end?'One external effect observed':state.transfers?'Transfer committed':'Waiting for execution';
  if (animate && transferred && !motion.matches && document.documentElement.dataset.direction==='ledger') {
    const entry=state.transfers===1?$('register-first'):$('register-second');
    entry.animate([{opacity:.25,transform:'translateX(-12px)'},{opacity:1,transform:'translateX(0)'}],{duration:480,easing:'cubic-bezier(.2,.8,.2,1)'});
  }
  scene.querySelectorAll('.node').forEach(node=>node.classList.remove('hot'));
  if (actors[actor]) scene.querySelector(actors[actor])?.classList.add('hot');
  scene.querySelector('.coin-one').classList.toggle('visible',state.transfers >= 1);
  scene.querySelector('.coin-two').classList.toggle('visible',state.transfers >= 2);
  $('protocol-name').textContent = corrected ? 'Corrected run' : 'Vulnerable run';
  $('act-label').textContent = (corrected ? 'After' : 'Before')+' · event '+(index+1)+' of '+total+(bad?' · invariant violated':end&&corrected?' · one transfer observed':'');
  $('event-text').textContent = step.action;
  $('event-count').textContent = (cursor+1)+' / '+frames.length;
  $('story-scrub').value = String(cursor);
  $('story-back').disabled = cursor===0;
  $('story-next').disabled = cursor===frames.length-1;
  scene.setAttribute('aria-label', (corrected?'Corrected':'Vulnerable')+' execution. '+step.action+'. '+dollars(state.transfers)+' transferred. '+state.ledger+' ledger entries.');
  if(!clock) $('announcement').textContent=scene.getAttribute('aria-label');
  previous=frame;
}
function stop() {
  clearInterval(clock); clock=null;
  updatePlayButton();
}
function updatePlayButton() {
  $('story-play').innerHTML = cursor===frames.length-1 ? '↻ <span>Replay</span>' : '▶ <span>Play</span>';
  $('story-play').setAttribute('aria-label',cursor===frames.length-1?'Replay experiment':'Play experiment');
}
function play() {
  if(clock){stop();return;}
  if(cursor===frames.length-1){cursor=0;previous=null;render();}
  $('story-play').innerHTML='Ⅱ <span>Pause</span>';
  $('story-play').setAttribute('aria-label','Pause experiment');
  clock=setInterval(()=>{
    if(cursor<frames.length-1){cursor++;render(true);}
    if(cursor===frames.length-1)stop();
  },1150);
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
  $('act-label').textContent='Replay unavailable';
  $('event-text').textContent='The recorded trace could not be loaded. Open the raw evidence or reproduce the experiment from source.';
  console.warn('Replay unavailable',error.message);
}
