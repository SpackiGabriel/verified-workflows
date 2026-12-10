import { randomUUID } from 'node:crypto';

export async function transaction(pool, operation) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await operation(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export class LostResponse extends Error {}
export class WorkerCrash extends Error {}

// A durable provider emulator: request keys are deduplicated independently
// of application state, and failures can occur after a committed effect.
export class Provider {
  constructor(pool) { this.pool = pool; }

  async transfer(jobId, key, fault = 'none') {
    const effect = await transaction(this.pool, async (client) => {
      await client.query(
        'INSERT INTO provider_effects (request_key, job_id, amount) VALUES ($1,$2,100) ON CONFLICT (request_key) DO NOTHING',
        [key, jobId]
      );
      const { rows } = await client.query(
        'SELECT id, job_id, amount FROM provider_effects WHERE request_key=$1',
        [key]
      );
      if (rows[0].job_id !== jobId || rows[0].amount !== 100) throw new Error('Key reused with a different payload');
      return rows[0];
    });
    if (fault === 'lost-response') throw new LostResponse('Provider committed, response lost');
    return effect;
  }
}

export class Workflow {
  constructor(pool, provider) { this.pool = pool; this.provider = provider; }

  async init(id, protocol) {
    await this.pool.query('INSERT INTO jobs (id, protocol, status) VALUES ($1,$2,$3)', [id, protocol, 'pending']);
  }

  // The vulnerable API and worker independently read the same eligible job.
  async vulnerable(id, actor, {fault='none', hooks={}} = {}) {
    const { rows } = await this.pool.query('SELECT status FROM jobs WHERE id=$1', [id]);
    if (rows[0].status !== 'pending') return false;
    await hooks.eligible?.(actor);
    if (fault === 'before-provider') throw new WorkerCrash('Crash before provider request');
    let effect;
    try {
      effect = await this.provider.transfer(id, randomUUID(), fault);
    } catch (error) {
      if (!(error instanceof LostResponse)) throw error;
      await this.pool.query('UPDATE jobs SET uncertainty=true WHERE id=$1', [id]);
      await hooks.unknown?.(actor);
      return false;
    }
    await hooks.effect?.(actor);
    if (fault === 'crash') throw new WorkerCrash('Crash after provider commit, before ledger');
    await transaction(this.pool, async (client) => {
      await client.query("INSERT INTO ledger (job_id, protocol, provider_id, amount) VALUES ($1,'vulnerable',$2,100)", [id, effect.id]);
      await client.query("UPDATE jobs SET status='completed', uncertainty=false WHERE id=$1", [id]);
    });
    await hooks.complete?.(actor);
    return true;
  }

  // Confirmation only records intent and work, atomically.
  async confirm(id) {
    return transaction(this.pool, async (client) => {
      const { rowCount } = await client.query(
        "UPDATE jobs SET status='ready', idempotency_key=$2 WHERE id=$1 AND status='pending' AND protocol='corrected'",
        [id, 'transfer:' + id]
      );
      if (!rowCount) return false;
      await client.query("INSERT INTO outbox (job_id,status) VALUES ($1,'ready')", [id]);
      return true;
    });
  }

  // One transaction claims the durable outbox row and moves the job to running.
  async claim(id) {
    return transaction(this.pool, async (client) => {
      const { rowCount } = await client.query(
        "UPDATE outbox SET status='running', attempts=attempts+1 WHERE job_id=$1 AND status='ready'",
        [id]
      );
      if (!rowCount) return null;
      const { rows } = await client.query(
        "UPDATE jobs SET status='running' WHERE id=$1 RETURNING idempotency_key", [id]
      );
      return rows[0].idempotency_key;
    });
  }

  async corrected(id, actor, {fault='none', hooks={}} = {}) {
    const key = await this.claim(id);
    if (!key) return false;
    await hooks.claimed?.(actor);
    if (fault === 'before-provider') throw new WorkerCrash('Crash before provider request');
    let effect;
    try {
      effect = await this.provider.transfer(id, key, fault);
    } catch (error) {
      if (!(error instanceof LostResponse)) throw error;
      await transaction(this.pool, async (client) => {
        await client.query("UPDATE jobs SET status='unknown', uncertainty=true WHERE id=$1", [id]);
        await client.query("UPDATE outbox SET status='unknown' WHERE job_id=$1", [id]);
      });
      await hooks.unknown?.(actor);
      return false;
    }
    await hooks.effect?.(actor);
    if (fault === 'crash') throw new WorkerCrash('Crash after provider commit, before ledger');
    // The DB constraint and transaction make ledger + completion atomic.
    await transaction(this.pool, async (client) => {
      await client.query(
        "INSERT INTO ledger (job_id, protocol, provider_id, amount) VALUES ($1,'corrected',$2,100) ON CONFLICT (job_id) WHERE protocol='corrected' DO NOTHING",
        [id, effect.id]
      );
      await client.query("UPDATE jobs SET status='completed', uncertainty=false WHERE id=$1", [id]);
      await client.query("UPDATE outbox SET status='done' WHERE job_id=$1", [id]);
    });
    await hooks.complete?.(actor);
    return true;
  }

  // Only invoke abandoned=true once the previous executor is known stopped.
  // Unknown outcomes reuse the same durable key; they cannot mint a new intent.
  async recover(id, {abandoned=false} = {}) {
    return transaction(this.pool, async (client) => {
      const { rowCount } = await client.query(
        "UPDATE outbox SET status='ready' WHERE job_id=$1 AND (status='unknown' OR ($2 AND status='running'))",
        [id, abandoned]
      );
      if (!rowCount) return false;
      await client.query("UPDATE jobs SET status='ready', uncertainty=true WHERE id=$1", [id]);
      return true;
    });
  }

  async snapshot(id, uncertainCrash = false) {
    // A single PostgreSQL statement supplies a consistent MVCC snapshot.
    const { rows } = await this.pool.query(`
      SELECT j.status, j.protocol, j.idempotency_key AS "idempotencyKey",
        j.uncertainty, o.status AS "outboxStatus", o.attempts,
        COALESCE((SELECT jsonb_agg(jsonb_build_object('id',p.id::text,'requestKey',p.request_key,'amount',p.amount) ORDER BY p.id)
          FROM provider_effects p WHERE p.job_id=j.id),'[]') AS "providerRows",
        COALESCE((SELECT jsonb_agg(jsonb_build_object('id',l.id::text,'providerId',l.provider_id::text,'amount',l.amount) ORDER BY l.id)
          FROM ledger l WHERE l.job_id=j.id),'[]') AS "ledgerRows"
      FROM jobs j LEFT JOIN outbox o ON o.job_id=j.id WHERE j.id=$1`, [id]);
    const row = rows[0];
    const transfers = row.providerRows.length;
    const ledger = row.ledgerRows.length;
    const uncertain = row.uncertainty || uncertainCrash;
    const matchingLedger = row.ledgerRows.every(l => row.providerRows.some(p => p.id === l.providerId && p.amount === l.amount));
    const state = { ...row, transfers, ledger, uncertain };
    const invariants = {
      singleEffect: transfers <= 1,
      singleLedger: ledger <= 1,
      safeUnknown: !uncertain || (row.idempotencyKey !== null && row.outboxStatus !== null && row.providerRows.every(p => p.requestKey === row.idempotencyKey)),
      consistentCompletion: matchingLedger && (row.status !== 'completed' || (transfers === 1 && ledger === 1)) && (row.protocol !== 'corrected' || ((row.status === 'completed') === (row.outboxStatus === 'done') && (row.status === 'completed' || ledger === 0)))
    };
    return {state, invariants};
  }
}
