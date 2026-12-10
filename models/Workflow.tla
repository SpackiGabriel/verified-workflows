------------------------ MODULE Workflow ------------------------
EXTENDS Integers, FiniteSets

CONSTANTS Corrected, Scenario, MaxAttempts
VARIABLE s

Actors == {"API", "Worker"}
Phases == {"idle", "claimed", "sent", "accepted", "acked", "lost",
           "crashed", "done"}
Statuses == {"PENDING", "READY", "IN_FLIGHT", "UNKNOWN", "COMPLETED"}

Init ==
    s = [status |-> "PENDING", phase |-> [a \in Actors |-> "idle"],
         attempts |-> [a \in Actors |-> 0], keys |-> [a \in Actors |-> 0],
         intentKey |-> 0, providerKeys |-> {}, transfers |-> 0, ledger |-> 0,
         lost |-> FALSE, uncertain |-> FALSE, uncertainKey |-> 0,
         crashed |-> FALSE, duplicate |-> FALSE, unsafeRetry |-> FALSE, replayed |-> FALSE,
         action |-> "Initial", actor |-> "Database"]

Confirm ==
    /\ s.status = "PENDING"
    /\ s' = [s EXCEPT !.status = "READY",
                      !.intentKey = IF Corrected THEN 1 ELSE 0,
                      !.action = "Record intent and confirm", !.actor = "API"]

Claim(a) ==
    /\ s.phase[a] = "idle"
    /\ (a = "Worker" \/ (~Corrected /\ Scenario = "race"))
    /\ s.status = "READY"
    /\ s' = [s EXCEPT !.phase[a] = "claimed",
                      !.status = IF Corrected THEN "IN_FLIGHT" ELSE "READY",
                      !.action = "Claim execution", !.actor = a]

DuplicateConfirm ==
    /\ Corrected /\ Scenario = "race" /\ ~s.duplicate
    /\ s.status \in {"READY", "IN_FLIGHT"}
    /\ s' = [s EXCEPT !.duplicate = TRUE,
                      !.action = "Duplicate confirmation returns existing intent", !.actor = "API"]

RequestKey(a) ==
    IF Corrected THEN s.intentKey
    ELSE IF Scenario = "race" THEN IF a = "API" THEN 2 ELSE 3
    ELSE s.attempts[a] + 2

Send(a) ==
    /\ s.phase[a] = "claimed"
    /\ s.attempts[a] < MaxAttempts
    /\ s' = [s EXCEPT !.phase[a] = "sent", !.attempts[a] = @ + 1,
                      !.keys[a] = RequestKey(a),
                      !.action = "Send transfer request", !.actor = a]

Accept(a) ==
    /\ s.phase[a] = "sent"
    /\ s' = [s EXCEPT !.phase[a] = "accepted",
                      !.providerKeys = @ \cup {s.keys[a]},
                      !.transfers = @ + (IF s.keys[a] \in s.providerKeys THEN 0 ELSE 1),
                      !.action = IF s.keys[a] \in s.providerKeys
                                 THEN "Return existing transfer for key"
                                 ELSE "Apply external transfer",
                      !.actor = "Provider"]

Acknowledge(a) ==
    /\ s.phase[a] = "accepted"
    /\ s' = [s EXCEPT !.phase[a] = "acked",
                      !.action = "Receive provider confirmation", !.actor = a]

LoseResponse ==
    /\ Scenario = "lost-response" /\ ~s.lost
    /\ s.phase["Worker"] = "accepted"
    /\ s' = [s EXCEPT !.phase["Worker"] = "lost", !.status = "UNKNOWN",
                      !.lost = TRUE, !.uncertain = TRUE, !.uncertainKey = s.keys["Worker"],
                      !.action = "Response lost after provider acceptance",
                      !.actor = "Provider"]

Retry ==
    /\ s.phase["Worker"] \in {"lost", "crashed"}
    /\ s.attempts["Worker"] < MaxAttempts
    /\ s' = [s EXCEPT !.phase["Worker"] = "claimed",
                      !.status = IF Corrected THEN "UNKNOWN" ELSE "IN_FLIGHT",
                      !.unsafeRetry = RequestKey("Worker") # s.uncertainKey,
                      !.action = IF Corrected THEN "Retry same durable key"
                                 ELSE "Retry with a new key",
                      !.actor = "Recovery"]

AtomicComplete(a) ==
    /\ s.phase[a] = "acked"
    /\ s' = [s EXCEPT !.phase[a] = "done", !.status = "COMPLETED",
                      !.uncertain = FALSE,
                      !.ledger = IF Corrected THEN 1 ELSE @ + 1,
                      !.action = IF Corrected THEN "Commit unique ledger entry and completion atomically"
                                 ELSE "Append ledger entry and mark intent completed",
                      !.actor = "Database"]

ReplayCompletion ==
    /\ Corrected /\ s.phase["Worker"] = "done" /\ ~s.replayed
    /\ s' = [s EXCEPT !.replayed = TRUE,
                      !.action = "Completed intent cannot be claimed again",
                      !.actor = "Recovery"]

Crash ==
    /\ Scenario = "crash" /\ ~s.crashed
    /\ s.phase["Worker"] = "acked"
    /\ s' = [s EXCEPT !.phase["Worker"] = "crashed", !.status = "UNKNOWN",
                      !.crashed = TRUE, !.uncertain = TRUE,
                      !.uncertainKey = s.keys["Worker"],
                      !.action = "Crash after provider acceptance before local commit",
                      !.actor = "Worker"]

Next ==
    \/ Confirm
    \/ DuplicateConfirm
    \/ \E a \in Actors: Claim(a) \/ Send(a) \/ Accept(a) \/ Acknowledge(a)
                         \/ AtomicComplete(a)
    \/ LoseResponse
    \/ Retry
    \/ Crash
    \/ ReplayCompletion

TypeOK ==
    /\ s.status \in Statuses
    /\ s.phase \in [Actors -> Phases]
    /\ s.attempts \in [Actors -> 0..MaxAttempts]
    /\ s.keys \in [Actors -> 0..(MaxAttempts + 2)]
    /\ s.intentKey \in 0..1
    /\ s.providerKeys \subseteq 1..(MaxAttempts + 2)
    /\ s.transfers \in 0..(2 * MaxAttempts)
    /\ s.uncertainKey \in 0..(MaxAttempts + 2)
    /\ s.ledger \in 0..(2 * MaxAttempts)
    /\ s.lost \in BOOLEAN /\ s.crashed \in BOOLEAN /\ s.uncertain \in BOOLEAN
    /\ s.duplicate \in BOOLEAN /\ s.unsafeRetry \in BOOLEAN /\ s.replayed \in BOOLEAN

SingleEffect == s.transfers <= 1
SingleLedger == s.ledger <= 1
SafeUnknown ==
    /\ ~s.unsafeRetry
    /\ (s.uncertain =>
          /\ s.intentKey # 0 /\ s.uncertainKey = s.intentKey
          /\ s.providerKeys \subseteq {s.intentKey})
    /\ ((s.lost \/ s.crashed) /\ s.attempts["Worker"] = 2
         => s.keys["Worker"] = s.uncertainKey)
ConsistentCompletion ==
    s.status = "COMPLETED" => s.transfers = 1 /\ s.ledger = 1
ProviderDedup == s.transfers = Cardinality(s.providerKeys)
DurableKey ==
    Corrected =>
        /\ s.intentKey = (IF s.status = "PENDING" THEN 0 ELSE 1)
        /\ \A a \in Actors: s.attempts[a] > 0 => s.keys[a] = s.intentKey
WorkerOnly == Corrected => s.attempts["API"] = 0
Safety ==
    /\ TypeOK /\ SingleEffect /\ SingleLedger /\ SafeUnknown /\ ConsistentCompletion
    /\ ProviderDedup /\ DurableKey /\ WorkerOnly

\* Deliberately negated reachability property: TLC's counterexample is a
\* witness of successful recovery/duplicate handling, never a safety violation.
NoRecoveryWitness ==
    ~(s.status = "COMPLETED" /\ s.phase["Worker"] = "done" /\
      CASE Scenario = "race" -> s.duplicate
        [] Scenario = "lost-response" -> s.lost /\ s.attempts["Worker"] = 2
        [] Scenario = "crash" -> s.crashed /\ s.attempts["Worker"] = 2 /\ s.replayed
        [] OTHER -> FALSE)
=================================================================
