# Changelog

Each release says what changed for someone running Pertexo, and what they have
to do to upgrade. See [Upgrading](docs/operations/upgrading.md). Versions follow
`vMAJOR.MINOR.PATCH`; until `v1.0.0`, any minor version can need steps of its
own.

## Unreleased

## v0.3.0 - 2026-12-30

### Upgrade steps

This release changes the database schema. Read
[Upgrading](docs/operations/upgrading.md) before starting.

- If you run a release older than **v0.2.0**, deploy **v0.2.0** successfully
  first. The new baseline adopts an existing database only when all 123 old
  migration names and checksums match. Adoption replaces the receipts and
  preserves the schema, data and sessions. Partial or unfamiliar history blocks
  deployment. See the
  [required release stop](docs/operations/upgrading.md#baseline-transition-required-release-stop).
- **Republish workflows that use these steps.** Set fields, Condition, Switch,
  Merge, Filter items, Sort items, Summarize items, Take first items, Remove
  duplicates, Concatenate lists, Batch items, Validate, Convert date, Format
  number, Format text and Find rows moved to a new version, and the old one is
  gone. A workflow published on v0.2.0 with any of them can't run after the
  upgrade. Before upgrading, list the workflows that use them and let their runs
  finish, including runs waiting for a person or a timer. After upgrading, open
  each draft, replace those steps with new ones from the step list, set them up
  again and publish. Exported workflow files with the old steps need the same
  change. Workflows published on v0.1.0 also need publishing again.
- Update the control-script checkout before deploying. The operator checkout now
  needs Node 24 and pnpm 11. Run `pnpm install --frozen-lockfile` and
  `pnpm build:packages` there after updating so deployment can check the target
  image's migration history. Keep the existing PostgreSQL bootstrap credentials
  and preserve your application and backup encryption keys. On existing
  installations, deployment requires a fresh encrypted off-server recovery point
  before stopping writers for pending migrations, including baseline adoption.
  The host must be able to pull the pinned rclone helper image for backup and
  restore. See the [single-server runbook](docs/operations/single-server.md).
- Reserve downtime and disk space for **0001**, which scans retained runs and
  builds a partial run-history index, generating WAL. **0007** also validates
  the trigger-type constraint on existing runs. Allow time on installations with
  large run histories. **0011** scans workflows and API tokens, and **0013**
  scans usage events for the assistant index. Other constraint changes can scan
  their affected tables. **0017** changes checksum constraints without
  validating the existing rows. Keep serving and writers stopped through
  migration. If deployment fails after fencing, retry the same release or
  restore the recovery point. After deployment, run the
  [smoke check](docs/operations/single-server.md#6-smoke-check).
- Check the Code runner settings in `.env.production`. The single-server and
  quickstart presets now use a **64 MiB heap and one slot**. Existing explicit
  values still apply. If you carried over **128 MiB and two slots**, switch to
  the new preset on a 4 GiB host or budget for a larger server. Optional
  `API_MEMORY_MB` and `WORKER_MEMORY_MB` default to 512 and 768 MiB and must
  each be at least 512. Deployment derives the container and heap limits and the
  worker's drain threshold. At the default cap the worker drains and restarts at
  640 MiB. Use the deployment scripts to prepare these settings.
- The shipped setup needs no new required environment settings and supplies
  Redis and the internal file-store endpoint. Custom process deployments must
  now supply `REDIS_URL` to the API even in development.
  `ARTIFACT_STORE_INTERNAL_ENDPOINT` is optional and can point server-side file
  operations at a private endpoint while `ARTIFACT_STORE_ENDPOINT` remains the
  signing origin. Check custom limits against the target release's configuration
  validation before cutover. The API now returns `503 server.busy` with
  `Retry-After: 1` when its shared in-flight limit is full. For custom
  deployments, the optional API process setting `API_IN_FLIGHT_REQUEST_LIMIT`
  defaults to 128.
- Eligible pure steps now run inline by default. Set
  `WORKFLOW_COORDINATOR_INLINE_STEPS=false` and redeploy to use attempt delivery
  for newly selected steps. No setting is required for ordinary operation. Set
  `AGENT_MODEL_RATES` only when enabling Agent models, with input and output
  rates in nano-dollars per token and explicit zero rates for an unmetered
  model.
- `COMMUNITY_INTEGRATION_APPROVALS` is optional and defaults to an empty list.
  To enable packages, place the reviewed JSON under `community-releases/`,
  record the exact checksums and origins, and redeploy. Keep the approvals and
  files with your recovery material. Successful deploys and backups now clean up
  local release checkouts and images while retaining current, previous, recent,
  in-use or recovery-point releases. See
  [local retention and community releases](docs/operations/single-server.md#local-release-and-image-retention).

### License

- Pertexo is now open source under the [Apache License 2.0](LICENSE). Commercial
  use is allowed.

### Added

- **AI steps and tests.** AI Model uses workspace AI connections for model
  requests. Classify routes text to configured categories. Agent can use
  selected tools and published callable workflows within a budget, with
  approvals for writes when configured. Guardrails checks content with
  deterministic rules and optional model checks. Workflow test suites can score
  results against a data table.
- **Authoring assistant.** Review and apply proposed draft changes in the
  editor, or ask for an explanation of a failed run using the workspace's
  selected model.
- **MCP.** Expose selected published workflows as tools through Pertexo's MCP
  server with scoped tokens. Call tools on an external MCP server from a
  workflow using MCP Call Tool.
- **Polling and PostgreSQL.** Start workflows from HTTP feeds or PostgreSQL rows
  with saved polling positions and trigger health. Use the Database step to
  query and write PostgreSQL rows through a workspace connection.
- **Community integrations.** Deploy reviewed declarative integration files for
  HTTP actions. Published workflows pin their operation contracts.
- **Trigger controls.** Authorized users can manually pause and resume workflow
  triggers from the workspace.

### Changed

- The redesigned web app brings pending work to Home, opens Inbox items and
  connection details beside their lists, and shows daily counts in run history.
  Build shows the last run beneath each step, keeps comments beside editing
  presence, and shows who last saved the draft. Versions can show who published
  each version. Navigation adapts to narrow screens.
- Eligible pure steps such as bounded data transforms can finish in the workflow
  coordinator without a separate queue delivery. Run history and workflow
  summaries distinguish ordinary runs from draft tests.
- Backup and restore use the pinned upstream rclone image. Transport settings
  are kept in a private file, and a failed transport releases the backup's
  deletion pause.

### Fixed

- A limited workflow's next granted run wakes when the run ahead of it leaves
  the queue, including when that run is canceled or times out before starting.
  Large backlogs no longer need to be scanned in full to grant slots.
- Server-side file requests can use the private storage route without changing
  signed URLs sent to clients.
- The editor preserves the reviewed publication when loading a saved input case,
  and the connection overview shows OAuth2 grant status after testing.

## v0.2.0 - 2026-11-09

### Upgrade steps

This release changes the database schema. Read
[Upgrading](docs/operations/upgrading.md) before starting; do not roll older
images back across these migrations.

- Update the control-script checkout before deploying. Existing installations
  now need working off-server backups and a fresh encrypted recovery point
  whenever migrations are pending. Deployment refuses to proceed if that backup
  fails; fresh installs and deployments without pending migrations skip it. A
  fenced retry keeps the original pre-migration point.
- Add newly generated `BACKUP_CRYPT_PASSWORD` and `BACKUP_CRYPT_SALT` to the
  mode-600 `.env.production` and keep a separate offline copy. Copy only these
  new settings from `generate-secrets.mjs`; preserve existing application keys.
  Never change crypt keys in a populated encrypted backup bucket. Older
  plaintext points remain restorable with their original application keys. See
  [backup keys and rotation](docs/operations/single-server.md#backup-encryption-keys-and-rotation).
- Plan downtime with API, workers and serving stopped throughout migration.
  Migration **0110** indexes references in every retained artifact-owner
  document in one transaction; rehearse on a restored backup and reserve disk
  for indexes and WAL. Its default five-minute statement limit can be too short.
  Follow the
  [sizing and longer-retry instructions](docs/operations/upgrading.md#migration-0110-artifact-reference-backfill)
  rather than repeatedly retrying the default. The Inbox history backfill is
  **0112_inbox_failure_days.sql** and also needs writers stopped; its cost
  depends on retained failures. Migration **0117** takes policy DDL locks. Keep
  serving stopped after any failure; retry the same release or restore the
  recovery point, and never remove the migration fence to start older images.
- Deployment now grants the maintenance database login **BYPASSRLS** using the
  existing bootstrap superuser before migrations. Ensure those credentials still
  work. Custom deployments must apply
  `infrastructure/postgres/init/roles/maintenance.sql` as a superuser with
  psql's `maintenance_user` variable set before migrating. A failed grant or
  missing attribute blocks migration 0117. Keep the API on `DATABASE_URL` only;
  `DATABASE_MAINTENANCE_URL` belongs to workers and operators.
- Custom Compose or process setups must pass `HTTP_ALLOWED_PRIVATE_NETWORKS` to
  both API and worker for OAuth2 token endpoints and SMTP relays on private
  networks. Invalid CIDRs now prevent both processes from starting. Workflow
  SMTP defaults to encrypted transport; only enable `SMTP_ALLOW_PLAINTEXT=true`
  in both processes if a trusted relay needs security mode None. The shipped
  Compose file supplies both settings. Existing system-mail TLS rules are
  unchanged; see [mail setup](docs/operations/system-mail.md).
- PostgreSQL now exposes optional `POSTGRES_SHARED_BUFFERS` (default `128MB`).
  Budget it alongside the Code runner and serving processes before raising it;
  recreate the PostgreSQL container to apply a change. Online backup dumps have
  an optional `BACKUP_DUMP_TIMEOUT_SECONDS` (default `3600`, range `1`–`86400`);
  adjust it only if measured dump duration requires it.
- Preserve all retained application encryption keys, including keys used only by
  queued mail or saved public form links. Deployment and restore now include
  saved form links in stored-key verification. After deployment, run the
  [smoke check](docs/operations/single-server.md#6-smoke-check) and keep the
  recovery point until the upgraded application is verified.

### Added

- OAuth2 workflow connections for HTTP Request steps, with renewable grants,
  reconnect, and Google and Microsoft setup presets.
- SMTP workflow email connections and shared failure alerts sent through the
  server's existing mail transport. Undelivered alerts appear in the Inbox with
  a path to repair their setup.
- A visual Condition rule builder and real earlier-step fields in Insert data.
- Public form links can be shown again to workflow editors when connection
  encryption is configured. Legacy links keep working; without encryption, new
  links are shown once. Regeneration asks before invalidating an existing link.
- A served public API specification, rate-limit information, and scoped
  API-token access to workflow creation and editing, connections, retained run
  outputs, published triggers, lifecycle and pause controls, data tables and tag
  assignment.
- Encrypted incremental off-server backups while the application keeps serving.
  Shared immutable files are copied once; interrupted backups release their
  deletion pause and never publish an incomplete recovery point.

### Changed

- Variable reference checks walk all pages automatically and keep removal closed
  until the check completes, including after an offline or failed read.
- Run history, retention, artifact ownership and Inbox failure summaries use
  bounded, indexed reads to reduce database work on larger installations.
- Workspace row security uses indexed UUID comparisons. Cross-workspace worker
  scans use the maintenance login; organization requests remain on the
  restricted app login, with isolation on organization workspace links and
  directory mappings.
- Worker readiness now tracks Redis queue consumers as well as scans; a stopped
  consumer can trigger the Compose restart policy. Queue write refusals report
  unavailable readiness instead of silently appearing healthy.
- Workflow publication rejects invalid mappings and execution sizes earlier,
  with field-specific repair guidance. Incomplete pagination and uncertain
  provider effects remain explicit rather than appearing as complete success.

### Fixed

- Editor saves, publication, sharing and restore dialogs preserve unfinished
  input through failed reads, revision conflicts, session expiry and lost
  responses. Retry actions recover in place; data disappears when access is
  revoked.
- Step copying preserves JSONata item references, and version restoration
  protects unpublished edits. Public forms retain refused submissions for
  correction.
- Run recovery, cancellation, deadlines and automatic failure pauses follow
  durable outcomes, preserving confirmed provider success and uncertainty across
  retries. Live run views recover missing updates; CLI waits honor their
  deadline.
- Schedule state survives publication, invalid schedules show actionable health,
  and capacity counters are repaired during upgrade. Webhook bursts wait without
  exhausting the shared database pool and report retryable throttling or
  outages.
- Session renewal reaches browser cookies, logout waits for revocation, password
  reset links cannot outlive identity changes, and SSO/SCIM refusals give safe
  recovery guidance. Directory reads avoid conflicting locks.
- HTTP responses and diagnostics mask credentials more consistently, including
  encoded values. Private URLs, OAuth2 callbacks and failed query parameters
  stay out of logs; outbound network checks remain enforced after DNS
  resolution.
- Queued mail survives missing encryption keys during its recovery window
  without blocking workflow execution or other recipients. Failure-alert retries
  preserve delivery uncertainty and the destination used by a possibly completed
  send.
- Workspace deletion keeps membership visible until object erasure finishes,
  cleans up retained descendants in the right order and revokes OAuth2 grants.
  Recovery can restore onto a fresh server and refuses missing or incorrect keys
  before restoring data.

### Removed

- Database owner and maintenance row-security policies and forced row security;
  application row security remains enabled. Maintenance access now requires the
  explicit BYPASSRLS provisioning described above.

## v0.1.0 - 2026-10-31

The first release anyone can install.

### Added

- x86-64 and ARM64 images for every merged commit, and tags for releases.
- `deploy.sh vX.Y.Z` and `deploy.sh latest`.
- Alerts: `check.sh` and its timer, and a backup heartbeat.
- A one-command quick try for one machine.
- A runbook for any Linux server, plus pages for upgrades, recovery, keys, mail
  and operator commands.

### Changed

- `generate-secrets.mjs` now defaults to self-managed encryption keys.
- `/health/ready` now proves the database can store new data.

### Fixed

- A first deploy as the non-root login no longer fails with unreadable files.
- A restarted API no longer leaves signed-in people on a 502.
- SMTP with a login no longer crashes the worker on every message.

### Upgrading

There's nothing to upgrade from: this is the first release. Follow
[the runbook](docs/operations/single-server.md) for a new install.
