CREATE TABLE jobs (
  id text PRIMARY KEY,
  protocol text NOT NULL CHECK (protocol IN ('vulnerable', 'corrected')),
  status text NOT NULL CHECK (status IN ('pending', 'ready', 'running', 'unknown', 'completed')),
  idempotency_key text UNIQUE,
  uncertainty boolean NOT NULL DEFAULT false
);

CREATE TABLE outbox (
  job_id text PRIMARY KEY REFERENCES jobs(id),
  status text NOT NULL CHECK (status IN ('ready', 'running', 'unknown', 'done')),
  attempts integer NOT NULL DEFAULT 0
);

-- The fake provider owns this table and writes through its own transaction.
-- It deliberately does not participate in the application completion transaction.
CREATE TABLE provider_effects (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_key text NOT NULL UNIQUE,
  job_id text NOT NULL,
  amount integer NOT NULL CHECK (amount > 0)
);

CREATE TABLE ledger (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  job_id text NOT NULL REFERENCES jobs(id),
  protocol text NOT NULL CHECK (protocol IN ('vulnerable', 'corrected')),
  provider_id bigint NOT NULL,
  amount integer NOT NULL CHECK (amount > 0)
);
CREATE UNIQUE INDEX corrected_ledger_once ON ledger(job_id)
  WHERE protocol = 'corrected';
