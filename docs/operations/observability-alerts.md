# Observability Alert Runbook

When Pertexo raises a Prometheus alert, use its logs, metrics and PostgreSQL
records to identify the affected operation.

This runbook covers the repository-owned Prometheus rules in
`infrastructure/observability/pertexo-alerts.yaml`. Start with durable truth in
PostgreSQL and bounded metric dimensions. Use trace and structured-log
correlation for individual requests, runs, and workspaces; do not add those
identifiers to metric labels.

Repository rule validation does not prove deployed publication, alarm actions,
pager delivery or autoscaling.

`pnpm observability:qualify` is a disposable **local** datapoint-flow check. It
starts the exact digest-pinned collector and Prometheus images, submits two
same-service writers plus a restarted writer, validates the scrape, and proves
writer-separated counter, gauge and histogram aggregation. It exports no host,
process, tenant or request identity. It does not prove deployed telemetry,
alert delivery or pager routing. Metric
writer identity and source freshness follow
[ADR 036](../adr/036-metric-writer-identity-and-freshness.md).

Incoming API spans identify the matched route template; unmatched requests use
`unmatched`. Request-failure logs use `route`; the client's problem `instance`
is not exported to telemetry. Outbound HTTP and Undici spans retain the destination host, method
and status, with no URL path, query or userinfo. Use service names, trace/span IDs
and the structured operation event to correlate failures. Generic error messages,
stacks and arbitrary cause text are private; typed startup validation still names
invalid settings without their values. Known system error codes remain available in
logs; automatic HTTP duration metrics omit untrusted error names and codes.
Authorized run details remain the place
for input-specific diagnostics.

## Shared Triage

1. Confirm the alert expression has current samples and note only bounded labels
   such as route, queue, operation, and outcome.
2. Correlate the alert window with deployment, worker drain, provider, and
   maintenance logs. Do not infer data loss from Redis or queue delay alone.
3. Check PostgreSQL-authoritative state before taking recovery action. Use the
   supported, reason-required operator command for recovery; never edit rows.
4. Preserve lifecycle fences. Do not bypass leases or fencing tokens to clear
   an alert.
5. Record the alert start, user impact, command IDs used for recovery, and the
   time the expression returned below threshold.

## PertexoApiEligibleErrorBudgetBurn

Check eligible failures by route and problem code in the API panels. Correlate
5xx problem logs and recent releases, then verify durable run acceptance before
classifying impact. Roll back or stop the faulty serving revision if failures
are release-correlated; do not make the API ready when PostgreSQL authority is
unavailable.

## PertexoApiWriteLatencyHigh

Identify the affected write route and compare throughput with the admitted-load
envelope. Inspect database pool saturation, connection waiters, bounded query and
transaction latency, and sampled lock waits. SQL text and database identities are
intentionally absent; use traces and restricted database tooling for a specific
query only after the aggregate signal identifies the affected window.

## PertexoSsePersistedToVisibleLatencyHigh

Confirm that the histogram has current samples and identify only the bounded
reconstruction path (`initial_backfill`, `reconnect_backfill`, `live_wakeup`, or
`recovery_backfill`). Compare live wake-up latency with PostgreSQL backfill and
Redis connection events. Check database query duration, pool waiters, and the
run-event subscriber health before changing page size or connection limits.
The observation starts at the authoritative PostgreSQL `created_at` and ends
after the API successfully calls the SSE subscriber; it is not a client receipt
timestamp. Future database timestamps are excluded and counted as clock skew.
Check NTP/database clock alignment and correct the clock source before treating
skew observations as user-visible latency. Never add workspace, run, event,
actor, or URL identifiers to the metric.

## PertexoWebhookUnavailable

Confirm the finite webhook outcome and inspect ingress problem logs. Verify the
database acceptance path and outbox age. Acknowledge upstream retries; do not
manually create workflow runs for requests whose durable acceptance is unknown.

## PertexoScheduleScanLagHigh

Check schedule scan outcomes, deferred occurrences, trigger health, and queue
age. Restore trigger worker capacity or dependency readiness, then allow durable
schedule state to drive catch-up. Do not fabricate occurrences or advance
scheduler timestamps directly.

## PertexoScheduleToStartLatencyHigh

Compare scanner lag with coordinator queue age, active slots, and execution
admission saturation. The duration begins at the authoritative due occurrence
and ends only when `run.started` commits; do not treat queue acceptance as start.

## PertexoScheduleStartClockSkew

Compare PostgreSQL and worker host clocks before interpreting latency data. Keep
the affected observation out of latency percentiles and restore clock
synchronization; never rewrite durable occurrence or run timestamps.

## PertexoProviderFailureRateHigh

Split failures by the bounded provider and operation dimensions and inspect rate
limit signals. Apply the node retry classification and provider rate limits.
Never retry an unsafe ambiguous effect outside the persisted recovery command.

## PertexoOutboxOldestAgeHigh

Verify dispatcher readiness and publication outcomes, lease expiry/reclaim, and
queue acceptance. PostgreSQL remains authoritative. If a row needs intervention,
use the audited outbox redispatch command after confirming its current durable
state.

## PertexoQueueOldestJobAgeHigh

Identify the bounded queue, then check handler failures, stalls, forced drains,
and worker starts. Restore consumers or dependencies and allow identifier-only
jobs to resume from PostgreSQL truth. Redis loss is delay, not proof of run loss:
a job not confirmed in time is delivered again, automatically and with a
`run_recovery.delivery_redelivered` log line.

## PertexoTriggerReconciliationFailures

Inspect trigger lifecycle logs and the durable reconciliation target. Resolve
dependency or contract failures, then use the supported trigger-reconciliation
retry command with a reason. Confirm one durable outcome after retry.

## PertexoWorkerQueueStalls

Check handler duration, worker termination, event-loop symptoms in platform
telemetry, and BullMQ lock settings. A stalled delivery can be redelivered;
verify inbox, attempt, usage, and provider-effect truth before intervention.

## PertexoWorkerForcedDrain

Correlate the forced drain with deployment or shutdown logs and identify the
queue involved. Steps cut off by the drain settle automatically once their lease
expires; `stuck-work.list` shows anything still waiting. Verify the replacement
worker became ready. Escalate repeated forced drains as a resource
or timeout-envelope issue.

## PertexoWorkerRestartBurst

Correlate worker starts with deployments, task health events, and forced drains.
The expression counts distinct opaque telemetry writers whose start-time gauge
is newer than 15 minutes; it does not distinguish planned rollout from crash
churn by itself. Worker composition requests an immediate bounded metric flush,
but a collector/network failure can still lose a rapid-crash observation.
Inspect process CPU, RSS, heap, event-loop delay and the external supervisor's
task-start/task-exit events before classifying or clearing churn.

## PertexoDatabasePoolSaturated

Confirm both saturation and waiters are present; high utilization without queued
callers is not this alert. Compare API latency, durable backlog age, transaction
duration, and recent traffic or rollout changes. Reduce leaked/long transactions
before increasing pool capacity, and keep aggregate pool capacity below the
database connection budget.

## PertexoDatabaseLockWaits

The active value is a sampled observation limited to repository-owned backend
PIDs, and completed duration is a lower bound. Correlate the alert window with
transaction latency and PostgreSQL lock inspection. Resolve the owning operation
through restricted database tooling; never expose SQL or backend IDs as metric
labels and do not terminate sessions without confirming durable consequences.

## PertexoRedisFailureRateHigh

Split by finite client role, operation, outcome, and error class. Check connection
lifecycle events and queue/outbox age. Redis loss can delay queue delivery and
live notifications but PostgreSQL remains authoritative; restore connectivity and
allow outbox/replay paths to recover rather than fabricating durable state.

## PertexoObjectStoreSafetyViolation

Identify the bounded check. Preserve integrity failures as fail-closed. Inspect
restricted object metadata; never bypass checksum checks to clear the alert.

## PertexoEventLoopDelayHigh

Compare p99 delay with process CPU, RSS, V8 heap, queue age, API latency, and
deployment timing. Identify synchronous work, allocation pressure, or host
contention before changing concurrency. CPU and memory are diagnostic safety
signals and are not sufficient by themselves to claim user impact.

## PertexoRetentionOperationFailure

The `operation` label identifies the failed stage. Look for `retention`,
`preview`, `run_artifact`, or `workspace_purge`. After you fix the cause, the
worker retries the stage on its next cycle.

## Coverage Boundaries

Repository-owned PostgreSQL, Redis, object-store request/safety, and Node process
runtime signals are exported through the configured OpenTelemetry pipeline.
Object-store capacity, database host capacity and container limits/exits
require operator monitoring on the single server. Managed-service and cloud
replication monitoring from the former AWS proposal is unsupported. Current artifact inventory describes application metadata;
object-store request telemetry describes only calls made by this application and
is not a synthetic provider-availability probe.

Validate local assets with:

```sh
pnpm --filter @pertexo/observability test
docker compose -f infrastructure/observability/compose.yaml config
promtool check rules infrastructure/observability/pertexo-alerts.yaml
```

The final command requires a locally installed `promtool` or the pinned
Prometheus image.
