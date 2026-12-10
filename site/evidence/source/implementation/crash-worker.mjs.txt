import pg from 'pg';
import { Provider, Workflow } from './protocol.mjs';

const [id, protocol] = process.argv.slice(2);
const pool = new pg.Pool({max:2, connectionTimeoutMillis:1000});
const workflow = new Workflow(pool, new Provider(pool));

// Wait for a parent acknowledgment so the SQL snapshot is taken before
// this process can advance to the next stage. At provider-committed the
// parent deliberately never acknowledges: it sends SIGKILL instead.
function checkpoint(stage) {
  return new Promise((resolve, reject) => {
    process.once('message', message => {
      if (message === 'continue') resolve();
      else reject(new Error('Unexpected parent response'));
    });
    process.send(stage, error => { if (error) reject(error); });
  });
}

try {
  const claimHook = protocol === 'corrected' ? 'claimed' : 'eligible';
  await workflow[protocol](id, 'Worker', {hooks:{
    [claimHook]: () => checkpoint('eligible'),
    effect: () => checkpoint('provider-committed')
  }});
  throw new Error('Child unexpectedly reached local completion');
} finally {
  await pool.end();
  process.disconnect();
}
