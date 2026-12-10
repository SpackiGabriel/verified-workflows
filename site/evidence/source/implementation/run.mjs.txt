import assert from 'node:assert/strict';
import { execFileSync, fork } from 'node:child_process';
import { readFile, writeFile, rename } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import fc from 'fast-check';
import { Provider, Workflow, WorkerCrash } from './protocol.mjs';

const seed = 20261210;
const propertyRuns = 60;
const image = 'postgres:17-alpine';
const container = 'verified-workflows-' + randomUUID().slice(0, 12);
const password = randomUUID();
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8' }).trim();

function gate() {
  let resolve;
  const promise = new Promise(r => { resolve = r; });
  return { promise, resolve };
}

function assertSafe(snapshot) {
  for (const [name, valid] of Object.entries(snapshot.invariants)) {
    assert.equal(valid, true, name + ': ' + JSON.stringify(snapshot.state));
  }
}

function assertCompleted(snapshot) {
  assert.equal(snapshot.state.status, 'completed');
  assert.equal(snapshot.state.transfers, 1);
  assert.equal(snapshot.state.ledger, 1);
  assertSafe(snapshot);
}

async function waitForPostgres(pool) {
  // Poll only for container readiness; scenario ordering uses explicit gates.
  for (let attempt = 0; attempt < 100; attempt++) {
    try { await pool.query('SELECT 1'); return; }
    catch (error) { if (attempt === 99) throw error; await delay(250); }
  }
}

function recorder(workflow, id, scenario, protocol) {
  const steps = [];
  return {
    async step(action, actor, uncertainCrash = false) {
      const snap = await workflow.snapshot(id, uncertainCrash);
      steps.push({ action, actor, ...snap });
      return snap;
    },
    finish(outcome) { return { kind: 'integration', scenario, protocol, outcome, steps }; }
  };
}

async function vulnerableRace(w) {
  const id = 'race-vulnerable';
  await w.init(id, 'vulnerable');
  const trace = recorder(w, id, 'race', 'vulnerable');
  await trace.step('Job is eligible for confirmation and background execution', 'Database');
  const apiRead = gate(), workerRead = gate(), apiGo = gate(), workerGo = gate();
  const api = w.vulnerable(id, 'API', { hooks: {
    eligible: async () => {
      await trace.step('API reads pending and decides to execute', 'API');
      apiRead.resolve(); await apiGo.promise;
    },
    effect: () => trace.step('API transfer commits at provider', 'Provider'),
    complete: () => trace.step('API inserts ledger and marks completed', 'Database')
  }});
  await apiRead.promise;
  const worker = w.vulnerable(id, 'Worker', { hooks: {
    eligible: async () => {
      await trace.step('Worker also reads pending before API completes', 'Worker');
      workerRead.resolve(); await workerGo.promise;
    },
    effect: () => trace.step('Worker sends a second transfer using a different key', 'Provider'),
    complete: () => trace.step('Worker inserts a second ledger entry', 'Database')
  }});
  await workerRead.promise;
  apiGo.resolve(); await api;
  workerGo.resolve(); await worker;
  const end = await trace.step('Both executions finish', 'Database');
  assert.equal(end.state.transfers, 2);
  assert.equal(end.state.ledger, 2);
  assert.equal(end.invariants.singleEffect, false);
  assert.equal(end.invariants.singleLedger, false);
  assert.equal(end.invariants.consistentCompletion, false);
  return trace.finish('Two transfers and two ledger entries');
}

async function correctedRace(w) {
  const id = 'race-corrected';
  await w.init(id, 'corrected');
  const trace = recorder(w, id, 'race', 'corrected');
  await trace.step('Job awaits confirmation', 'Database');
  assert.equal(await w.confirm(id), true);
  await trace.step('API commits intent and outbox together; no provider call', 'API');
  assert.equal(await w.confirm(id), false);
  await trace.step('Duplicate confirmation does not create another outbox row', 'API');
  const claimed = gate(), go = gate();
  const first = w.corrected(id, 'Worker', { hooks: {
    claimed: async () => {
      await trace.step('First worker atomically claims the outbox row', 'Worker');
      claimed.resolve(); await go.promise;
    },
    effect: () => trace.step('Provider commits the transfer using the stored key', 'Provider'),
    complete: () => trace.step('Ledger, completion and outbox commit atomically', 'Database')
  }});
  await claimed.promise;
  assert.equal(await w.corrected(id, 'Worker'), false);
  await trace.step('Second worker cannot claim the running row', 'Worker');
  go.resolve(); await first;
  const end = await trace.step('Both workers finish', 'Database');
  assertCompleted(end);
  const run = trace.finish('One transfer and one ledger entry');
  run.steps.forEach(assertSafe);
  return run;
}

async function terminateWorker(w, id, protocol, trace) {
  const child = fork(fileURLToPath(new URL('./crash-worker.mjs', import.meta.url)), [id, protocol], {
    env: {...process.env, PGHOST: '127.0.0.1', PGPORT: String(w.pool.options.port),
      PGUSER: 'postgres', PGPASSWORD: password, PGDATABASE: 'experiment'},
    stdio: ['ignore', 'inherit', 'inherit', 'ipc']
  });
  let stage = 0;
  let checkpointError;
  const exited = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('close', (code, signal) => resolve({code, signal}));
  });
  // A watchdog only prevents a broken experiment from hanging; it does
  // not determine the ordering of any successful scenario.
  const watchdog = setTimeout(() => {
    checkpointError = new Error('Child checkpoint timeout');
    child.kill('SIGKILL');
  }, 15000);
  child.on('message', async message => {
    try {
      if (stage === 0 && message === 'eligible') {
        await trace.step(protocol === 'corrected' ? 'Child worker claims durable intent' : 'Child worker reads pending job', 'Worker');
        stage = 1;
        child.send('continue');
      } else if (stage === 1 && message === 'provider-committed') {
        const committed = await trace.step('Child worker pauses after provider transaction commits', 'Provider');
        assert.equal(committed.state.transfers, 1);
        assert.equal(committed.state.ledger, 0);
        stage = 2;
        assert.equal(child.kill('SIGKILL'), true);
      } else {
        throw new Error('Unexpected child checkpoint: ' + message);
      }
    } catch (error) {
      checkpointError = error;
      child.kill('SIGKILL');
    }
  });
  try {
    const result = await exited;
    if (checkpointError) throw checkpointError;
    assert.equal(stage, 2, 'Child must reach durable provider commit');
    assert.deepEqual(result, {code:null, signal:'SIGKILL'});
    await trace.step('Parent observes child exit from SIGKILL before local completion', 'Worker', true);
    return result;
  } finally {
    clearTimeout(watchdog);
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
  }
}

async function failure(w, protocol, scenario) {
  const id = scenario + '-' + protocol;
  const corrected = protocol === 'corrected';
  const runWorker = (options) => w[protocol](id, 'Worker', options);
  await w.init(id, protocol);
  const trace = recorder(w, id, scenario, protocol);
  await trace.step('Job awaits execution', 'Database');
  if (corrected) {
    assert.equal(await w.confirm(id), true);
    await trace.step('API persists stable intent and outbox', 'API');
  }
  const hook = corrected ? 'claimed' : 'eligible';
  const hooks = {
    [hook]: () => trace.step(corrected ? 'Worker claims durable intent' : 'Worker reads pending job', 'Worker'),
    effect: () => trace.step('Provider commits transfer before local completion', 'Provider'),
    unknown: () => trace.step('Provider response lost; caller has no result', 'Provider'),
  };
  let processExit;
  if (scenario === 'crash') {
    processExit = await terminateWorker(w, id, protocol, trace);
  } else {
    assert.equal(await runWorker({fault:'lost-response', hooks}), false);
  }
  const beforeRetry = await w.snapshot(id, scenario === 'crash');
  assert.equal(beforeRetry.state.transfers, 1);
  assert.equal(beforeRetry.state.ledger, 0);
  assert.equal(beforeRetry.invariants.safeUnknown, corrected);
  if (corrected) {
    assert.equal(await w.recover(id, {abandoned: scenario === 'crash'}), true);
    await trace.step('Recovery requeues existing intent with its original key', 'Recovery');
  } else {
    await trace.step('Recovery sees pending job without a durable request key', 'Recovery', true);
  }
  const retryHooks = {
    [hook]: () => trace.step(corrected ? 'Retry claims the same durable intent' : 'Retry starts a fresh request', 'Worker', !corrected),
    effect: () => trace.step(corrected ? 'Provider returns the original transfer for the same key' : 'Provider commits a second transfer for a new key', 'Provider', !corrected),
    complete: () => trace.step('Worker writes ledger and marks completed', 'Database')
  };
  assert.equal(await runWorker({hooks: retryHooks}), true);
  const end = await trace.step('Recovery finishes', 'Database');
  if (corrected) {
    assertCompleted(end);
    assert.equal(end.state.attempts, 2);
    assert.equal(end.state.providerRows[0].requestKey, beforeRetry.state.idempotencyKey);
    const run = trace.finish('Original transfer recovered; one ledger entry');
    if (processExit) run.processExit = processExit;
    run.steps.forEach(assertSafe);
    return run;
  }
  assert.equal(end.state.transfers, 2);
  assert.equal(end.state.ledger, 1);
  assert.equal(end.invariants.consistentCompletion, false);
  const run = trace.finish('Two transfers, one ledger entry');
  if (processExit) run.processExit = processExit;
  return run;
}

async function checkProperties(w) {
  let index = 0;
  const fault = fc.constantFrom('none', 'lost-response', 'crash', 'before-provider');
  await fc.assert(fc.asyncProperty(fc.array(fault, {minLength: 1, maxLength: 12}), async (faults) => {
    const id = 'property-' + index++;
    await w.init(id, 'corrected');
    const confirmations = await Promise.all([w.confirm(id), w.confirm(id), w.confirm(id)]);
    assert.equal(confirmations.filter(Boolean).length, 1);
    for (const current of [...faults, 'none']) {
      const before = await w.snapshot(id);
      assertSafe(before);
      if (before.state.status === 'completed') {
        assert.equal(await w.corrected(id, 'Worker'), false);
        assert.equal(await w.recover(id, {abandoned:true}), false);
        continue;
      }
      if (before.state.status === 'running' || before.state.status === 'unknown') {
        assert.equal(await w.recover(id, {abandoned: before.state.status === 'running'}), true);
      }
      const attempts = await Promise.allSettled([
        w.corrected(id, 'Worker', {fault: current}),
        w.corrected(id, 'Worker', {fault: current}),
        w.corrected(id, 'Worker', {fault: current})
      ]);
      assert.equal(attempts.filter(result => result.status === 'fulfilled' && result.value === false).length, current === 'lost-response' ? 3 : 2);
      for (const result of attempts) {
        if (result.status === 'rejected') assert.ok(result.reason instanceof WorkerCrash);
      }
      assertSafe(await w.snapshot(id, current === 'crash' || current === 'before-provider'));
    }
    assertCompleted(await w.snapshot(id));
  }), {seed, numRuns: propertyRuns});
}

let pool;
let started = false;
try {
  docker('run', '--detach', '--rm', '--name', container,
    '--label', 'verified-workflows.integration=true',
    '-e', 'POSTGRES_PASSWORD=' + password,
    '-e', 'POSTGRES_DB=experiment',
    '-p', '127.0.0.1::5432', image);
  started = true;
  const port = Number(docker('port', container, '5432/tcp').split(':').at(-1));
  assert.ok(port > 0);
  pool = new pg.Pool({host:'127.0.0.1',port,user:'postgres',password,database:'experiment',max:8,connectionTimeoutMillis:1000});
  await waitForPostgres(pool);
  const {rows:[version]} = await pool.query('SHOW server_version');
  await pool.query(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'));
  const workflow = new Workflow(pool, new Provider(pool));
  const runs = [];
  for (const test of [
    () => vulnerableRace(workflow),
    () => correctedRace(workflow),
    () => failure(workflow, 'vulnerable', 'lost-response'),
    () => failure(workflow, 'corrected', 'lost-response'),
    () => failure(workflow, 'vulnerable', 'crash'),
    () => failure(workflow, 'corrected', 'crash')
  ]) {
    const run = await test();
    runs.push(run);
    console.log('PASS', run.scenario, run.protocol, '-', run.outcome);
  }
  await checkProperties(workflow);
  console.log('PASS', propertyRuns, 'generated recovery schedules (seed', seed + ')');
  const evidence = {
    kind: 'integration',
    runs,
    summary: {
      scenarios: runs.length,
      propertyRuns,
      propertySeed: seed,
      postgresVersion: version.server_version,
      provider: 'Durable fake provider; independent committed transaction',
      crash: 'Child process paused after provider commit, terminated by SIGKILL; parent observes process exit before recovery. Generated tests inject exceptions at the same boundary.',
      invariants: ['singleEffect','singleLedger','safeUnknown','consistentCompletion']
    }
  };
  if (process.argv.includes('--evidence')) {
    const target = fileURLToPath(new URL('../site/evidence/implementation.json', import.meta.url));
    await writeFile(target + '.tmp', JSON.stringify(evidence, null, 2) + '\n');
    await rename(target + '.tmp', target);
    console.log('WROTE site/evidence/implementation.json');
  }
} finally {
  if (pool) await pool.end();
  if (started) docker('rm', '-f', container);
}
