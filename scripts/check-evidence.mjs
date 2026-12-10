import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const cases=['race','lost-response','crash'];
const invs=['singleEffect','singleLedger','safeUnknown','consistentCompletion'];
for(const kind of ['formal','implementation']){
  const evidence=JSON.parse(await readFile(new URL('../site/evidence/'+kind+'.json',import.meta.url),'utf8'));
  assert.ok(evidence.summary && typeof evidence.summary==='object',kind+' summary');
  for(const scenario of cases){
    for(const protocol of ['vulnerable','corrected']){
      const matches=evidence.runs.filter(run=>run.scenario===scenario&&run.protocol===protocol);
      assert.equal(matches.length,1,kind+' '+scenario+' '+protocol);
      const [run]=matches;
      assert.ok(run.steps.length>=2 && typeof run.outcome==='string' && run.outcome.length>0);
      for(const step of run.steps){
        assert.ok(typeof step.action==='string' && step.action.length>0);
        assert.ok(typeof step.actor==='string');
        assert.ok(step.state && typeof step.state==='object');
        assert.ok(Number.isInteger(step.state.transfers) && step.state.transfers>=0);
        assert.ok(Number.isInteger(step.state.ledger) && step.state.ledger>=0);
        for(const key of invs) assert.equal(typeof step.invariants[key],'boolean',key);
        assert.equal(step.invariants.singleEffect,step.state.transfers<=1);
        assert.equal(step.invariants.singleLedger,step.state.ledger<=1);
      }
      if(protocol==='corrected'){
        assert.ok(run.steps.every(step=>invs.every(key=>step.invariants[key]===true)),kind+' '+scenario+' corrected trace contains violation');
      }else{
        assert.ok(run.steps.some(step=>invs.some(key=>step.invariants[key]===false)),kind+' '+scenario+' has no violation');
      }
    }
  }
  console.log(kind+': all six trace selections have valid states and expected invariant observations');
}
