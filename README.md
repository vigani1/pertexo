# Pertexo

Pertexo is a workflow automation platform for teams that need their automations
to keep working: runs survive crashes and restarts, a call that may already have
reached another system is never blindly repeated, and every workspace is
isolated down to the database row. It is built from scratch as a TypeScript
monorepo with its own execution engine, API, worker and web app.

**[See it at pertexo.vercel.app](https://pertexo.vercel.app)** or read the
[docs](https://pertexo.vercel.app/docs/quickstart/).

![A tour of Pertexo: the workspace home, the workflow list, the editor, a workflow's runs and one run's timeline](docs/media/tour.gif)

## Highlights

- **Durable execution.** PostgreSQL records runs, checkpoints and waits. The
  worker runs eligible pure steps inline and uses leased attempts for steps on
  the delivery path. Work can resume after a restart, and an external effect
  with an unknown outcome requires explicit recovery.
- **Safe publishing.** Workflows are edited as drafts and published as immutable
  versions. Runs stay pinned to the version they started on, and reusable
  subworkflows call an exact published version.
- **Try it before it's live.** Test a single step from the editor, save named
  inputs for real runs that warn about their effects first, and see exactly what
  an imported file contains before anything runs.
- **Run controls.** Workspace capacity and per-workflow concurrency limits,
  automatic pausing of workflows that keep failing, connection health checks and
  a failure inbox.
- **Workspace security.** Row-level security scopes workspace data. Connection
  credentials are envelope-encrypted, webhooks support signed authentication,
  and workspace roles control access.
- **Work together.** Discuss workflows and steps, mention teammates privately,
  and see advisory viewing/editing presence while draft revision checks keep
  concurrent saves safe. See [collaboration](docs/guides/collaboration.md).
- **Weft, its own design language.** Runs are threads, outcomes are knots and
  live work glows. The interface reads like the work it shows.

## What it supports

- **Start workflows** manually, on a schedule, from a webhook or form, when
  another workflow fails, or by polling an HTTP feed or PostgreSQL table.
  Webhooks can return a bounded synchronous response. Runs can wait for an
  approval, a form submission, or a callback.
- **Work with data** using workspace tables, reusable variables, paging and CSV,
  JSON, text and Excel files. Run JavaScript or Python in an isolated Code
  runner. See the [data and file guides](docs/guides/README.md#build).
- **Connect services** over HTTP with headers or OAuth2, send Slack messages and
  email, and read or write PostgreSQL rows. Self-host operators can approve
  [community integration packages](docs/guides/community-integration-authoring.md)
  that add declarative HTTP actions.
- **Use AI and MCP** for model calls, classification, agents with approved
  tools, guardrails and workflow evaluations. An assistant can explain a failed
  run or propose a draft change for review. The MCP client calls external tools,
  and Pertexo can expose selected published workflows as tools. See
  [AI and MCP](docs/guides/README.md#ai).
- **Manage a workspace** with roles, scoped sharing, publishing approval, audit
  history, environment promotion, organization SSO and SCIM. Automate workspace
  actions with the [API and CLI](docs/guides/automation.md).

The [user guides](docs/guides/README.md) cover setup and feature limits.

| Workspace home                                                                                     | Workflow editor                                                                                   |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| ![The workspace home with live, waiting and queued runs on a timeline](docs/media/home.png)        | ![The editor with a webhook that is validated, then routed by a condition](docs/media/editor.png) |
| **Workflows**                                                                                      | **One run**                                                                                       |
| ![The workflow list with each workflow's pattern, state and recent runs](docs/media/workflows.png) | ![A succeeded run's step timeline with the selected step's data in and out](docs/media/run.png)   |

## Architecture

![Pertexo architecture: people use the web app, which calls the API; other systems send signed webhooks to the API; the API and the worker keep runs in PostgreSQL; the worker takes jobs from Redis and BullMQ, calls HTTP, Slack and email, and stores files in S3-compatible storage that browsers reach through presigned links](docs/media/architecture.svg)

PostgreSQL is authoritative for workflows, runs, waits, and execution state.
Redis and BullMQ provide immediate transport and coordination but are treated as
rebuildable infrastructure. Queue messages carry identifiers rather than graphs,
credentials, or large payloads.

```text
apps/
  web/                 React/Vite product application
  api/                 NestJS control-plane API
  worker/              coordination, node attempts, previews, triggers,
                       retention, and workspace deletion
  ops/                 audited operator commands
  cli/                 personal-token HTTP client
  code-runner/         isolated JavaScript and Python execution
  site/                public website and docs, built with Astro

packages/
  core/             product areas: flows, queries and decisions
  database/         PostgreSQL persistence, roles, and migrations
  workflow-model/   graph, JSON, portability and expression policy
  policy/           workspace roles, capabilities and status lists
  workflow-engine/  pure execution state machine
  node-sdk/          node definition and executor contracts
  nodes-core/        built-in deterministic nodes
  node-catalog/      registry of every node definition and executor
  templates/        curated workflow content
  integrations/     provider and credential boundaries
  queue/             BullMQ transport and Redis event hints
  artifact-store/    bounded object storage
  rate-limit/        distributed abuse-limit policy and atomic counters
  contracts/         public API schemas and generated artifacts
  observability/     logging, tracing, and metrics
```

[The architecture map](./docs/architecture.md) describes the current seams.
Decisions are recorded as [ADRs](./docs/adr);
[ADR 069](./docs/adr/069-architecture-reset.md) takes precedence over superseded
ones, and [CONTEXT.md](./CONTEXT.md) is the glossary.

## Try it on your machine

**Not for production:** this is for looking around on one machine. It listens
only on this machine, over plain HTTP, with development settings and no mail. On
Windows and macOS, start Docker Desktop with Linux containers. On Linux, start
Docker Engine and install the Docker Compose plugin. From the root of this
checkout, run this command in your terminal (PowerShell works on Windows):

```sh
docker compose -f infrastructure/quickstart/compose.yaml up -d --wait
```

Open <http://127.0.0.1:8484> and sign up. There's no mail here, so your
verification link goes to the log: find it with
`docker compose -f infrastructure/quickstart/compose.yaml logs api`. Open that
link, then sign in. Invitations and other email don't work in this mode.

Secrets are generated on the first start and kept with your data, so it all
survives a restart. `down` stops it, and `down -v` deletes everything. Set
`QUICKSTART_PORT` to use another port, or `PERTEXO_VERSION` for another release.
It needs about 4 GB of free memory and pulls about 2.5 GB of images the first
time.

For a real server, follow [the runbook](./docs/operations/single-server.md).

## Stack

- TypeScript and pnpm workspaces
- React, Vite, TanStack Router/Query, Tailwind and Base UI for the web app
- Astro and Starlight for the public website and docs
- NestJS API and a separate Node.js worker process
- PostgreSQL, Drizzle and row-level security
- Redis and BullMQ
- Zod contracts with generated OpenAPI descriptions
- OpenTelemetry and structured logging
- S3-compatible object storage
- Vitest, Playwright, and integration tests against real PostgreSQL, Redis and
  S3-compatible services

## Local Development

Prerequisites: Node.js 24, pnpm 11, Docker, and Docker Compose.

```bash
pnpm install
pnpm dev
```

`pnpm dev` creates `.env` from `.env.example` when it is missing, starts
Postgres, Redis and the local object store, builds the workspace, migrates the
database, and runs the API, worker and web app with prefixed logs. It seeds a
verified development account. Open `http://127.0.0.1:5173` and sign in with the
development credentials printed by `pnpm dev` after setup. Stop everything with
Ctrl+C; services keep their data until `docker compose down -v`.

- The example environment is for local development only; do not commit
  credentials or production configuration.
- Local authentication mail is never sent: the API prints each verification or
  reset link to its log.
- The example environment uses a public self-managed encryption key for
  disposable development credentials. Keep the key and version stable across API
  and worker restarts. Production uses private self-managed keys or AWS KMS. See
  the [encryption and rotation guide](docs/operations/encryption-keys.md).
- Without invitation token protection, Team disables Invite and resend with a
  configuration reason, and sending commands return a typed 503. Invitation
  emails wait for their separate delivery configuration.
- Local connection encryption does not simulate providers: tests and alert
  delivery still call the configured service.

To run one process on its own, load `.env` into the shell first
(`set -a; . ./.env; set +a`) and use `pnpm dev:api`, `pnpm dev:worker` or
`pnpm dev:web`. Workspace packages resolve their compiled `dist` exports: after
changing a shared package, run `pnpm build` and restart the affected process.

Common commands:

```bash
pnpm dev
pnpm check
pnpm test
pnpm test:integration
pnpm test:e2e
pnpm db:migrate
pnpm db:generate
```

`pnpm check` runs formatting, build, lint, typecheck, unused-code detection,
generated-contract drift, the schema check and package-boundary checks.
`pnpm test` runs the unit tests. The Code Runner tests need the same Python
3.15.1 as CI and the application image, available as `python3.15` on your
`PATH`. `pnpm test:e2e` runs the browser tests against the mocked API.

### Integration tests

`pnpm test:integration` runs against real PostgreSQL, Redis and S3-compatible
services, and only the ones you name: `DATABASE_URL`, `DATABASE_ADMIN_URL`,
`DATABASE_MIGRATION_URL`, `DATABASE_MAINTENANCE_URL` and `REDIS_URL` must be set
(the queue suite needs only `REDIS_URL`). A suite refuses to start when one is
missing; it never falls back to `localhost:5432` or the development stack,
because its fixtures create and drop databases. Point it at a stack kept for
tests, for example a second Compose project on other ports:

```bash
set -a; . ./.env.test; set +a   # your test stack's URLs and ports
COMPOSE_PROJECT_NAME=pertexo-test docker compose up -d --wait
pnpm db:migrate && pnpm test:integration
```

Loading `.env` instead points the tests at your development stack, on purpose.

### Finding tests that catch nothing

The **Mutation** GitHub workflow measures what each unit test protects. It
plants small bugs (mutants) in a workspace's `src`, runs the workspace's unit
tests against each one without stopping at the first failure, and records which
tests catch which bugs. Start it by hand from the Actions tab (**Mutation** →
**Run workflow**). The `workspaces` input lists the workspaces to measure,
separated by spaces; it defaults to every pure-logic package plus `core`'s unit
lane. The web app is left out because one run would take far longer than a
runner allows. It never runs on pull requests or pushes.

Each workspace becomes one job and uploads a `mutation-<workspace>` artifact
holding Stryker's report and a summary in Markdown and JSON. A workspace too
large for one job is split with the `slices` input: JSON naming each slice's
`--mutate` globs, relative to the workspace, one job per slice. The slices must
not overlap; the last slice usually takes `src/**/*.ts` without the others. For
the workflow engine, which outlasts one job:

```json
{
  "workflow-engine": {
    "transition": [
      "src/transition/*.ts",
      "!src/transition/{transition-state,observations,advance-workflow}.ts"
    ],
    "transition-advance": [
      "src/transition/{transition-state,observations,advance-workflow}.ts",
      "src/transition/scheduling/**/*.ts"
    ],
    "observation-coordinator": ["src/observation/coordinator*.ts"],
    "observation-persisted": ["src/observation/persisted*.ts"],
    "compilation": ["src/compilation/**/*.ts"],
    "checkpoint": ["src/checkpoint/**/*.ts"],
    "attempt": ["src/attempt/**/*.ts"],
    "recovery": ["src/recovery/**/*.ts"],
    "rest": [
      "src/**/*.ts",
      "!src/{transition,observation,compilation,checkpoint,attempt,recovery}/**"
    ]
  }
}
```

Each slice uploads `mutation-<workspace>.<slice>`. The last job merges each
workspace's slices into one summary, uploaded as `mutation-summary`, and names
any slice that did not finish. The run's job summary has one row per workspace.
In a workspace's summary:

- **Caught** is the share of valid mutants some test caught.
- **Cover mutated code but catch nothing** lists tests that ran against planted
  bugs and passed every time: they protect nothing measured here.
- **Every catch also caught by another test** lists redundant tests.
- **Smallest set keeping every catch** is a greedy choice. Tests outside it are
  pruning candidates, except tests marked _keep_. Those match the reviewed
  security, workspace isolation, permissions and data-loss patterns in
  `infrastructure/testing/mutation/analyze-mutation.mjs` and stay on purpose.
- **Survivors by file and line** are bugs no test caught: real gaps.
- Tests that reach no mutated code and catch nothing are counted but not judged.
  Tests that reach code only through a built `dist` show up here.
- Module-level (static) mutants are skipped. Each one reruns the whole suite and
  records no per-test coverage, so it cannot show which test protects what, and
  they made the largest workspaces outlast a runner.
- A few test files fail under Stryker on code it has not changed (wall-clock
  budgets, a test that reads source text Stryker rewrites). `NOT_MEASURED` in
  `run-mutation.mjs` leaves them out with a reason each, so pruning never judges
  them.

`node infrastructure/testing/mutation/run-mutation.mjs <workspace> [--concurrency <n>] [--slice <name> --mutate <glob>...]`
runs one workspace locally. It rewrites the workspace's files while it runs and
refuses a workspace with uncommitted changes. Use it only in a disposable
checkout, never in the checkout you work in.
`analyze-mutation.mjs reports/mutation/<workspace>.json` writes the summary;
given every `<workspace>.<slice>.json` of a workspace, it writes their merged
summary as `<workspace>.summary.md`.

### Finding tests that overlap

Mutation testing is too slow for the suites that need PostgreSQL, Redis or
jsdom. The **Test overlap** GitHub workflow measures those instead: it runs each
test file alone with coverage and records the source lines it reaches, then
finds files whose reach other files already have. Start it by hand from the
Actions tab (**Test overlap** → **Run workflow**); the `workspaces` input takes
any of `core api worker web`, separated by spaces. It never runs on pull
requests or pushes. It measures `core` (unit and integration lanes), `api`
(both), `worker` (both, without `test/recovery`), and for `web` the Vitest unit
lane and the mocked Playwright specs (the `e2e` lane). The live browser journeys
are not measured.

Each shard uploads `overlap-<workspace>-<lane>-<shard>` with its report; the
last job combines them all, so reach crosses workspaces (an API test reaching
`core` counts there), and uploads `overlap-summary` in Markdown and JSON. The
run's job summary is the Markdown. To read it:

- A file's **reach** is the source lines it executed inside functions, in every
  workspace's `src`. Packages load each other from `dist`; the run builds with
  source maps and maps that reach back to `src`. Module top level is left out,
  since it runs on any import. Calls made while modules load still count, so
  files importing the same modules share some reach.
- Reach includes the processes a test starts (a compiled API or worker), which
  write their V8 coverage into the file's own directory. A process started from
  `src` through `tsx`, or killed with `SIGKILL`, adds nothing.
- Coverage makes compute-heavy code about five times slower, so the run gives
  each lane's `testTimeout` and `hookTimeout` five times as long. A test's own
  explicit limit can't be raised that way, so a file that fails while sharing
  the CPU with others runs once more alone.
- A mocked spec runs alone in Chromium against one build made with source maps
  and no minification, and its reach is what every page it opened ran. Coverage
  is taken before each navigation, since a document's counts go with it; work a
  page does in the moment between the app starting a navigation and the next
  document loading can be missed. Statements are counted by the Vitest lane's
  rule, so the two lanes compare line for line. Screens the app shows only while
  loading is slow (the boot page after 150 ms) are reached on a busy runner and
  not on an idle one, so a spec's reach varies a little with load.
- **Reach no line another file does not reach**: removing one such file alone
  loses no reached line.
- **Reach lies inside one other file**: the container shown is a real-path file
  (an integration file or a mocked Playwright spec) when there is one. A unit or
  jsdom file inside a real-path file of the same flow is the main candidate to
  prune or fold in.
- **Merge clusters** group files of one area (workspace, lane and first
  directory below `test/`) whose reach overlaps by the threshold or more. Lines
  are weighted by rarity, so lines nearly every file reaches count for little.
  The summary prints how close each file's nearest neighbour is, the data the
  threshold comes from.
- Files marked _keep_ match the security, workspace isolation, permissions and
  data-loss patterns of the mutation summary and stay on purpose.
- Reach is not proof of checking. Every list names files to read, not files to
  delete. Files that failed or ran no passing test are listed as not measured.

`node infrastructure/testing/overlap/run-file-coverage.mjs <workspace> --lane unit|integration [--shard i/n] [--concurrency n] [--only <test file>]...`
runs one lane locally into `reports/overlap/`; run `pnpm build:packages` and
`node infrastructure/testing/overlap/emit-source-maps.mjs` first. Run
integration lanes only against a disposable test stack.
`run-spec-coverage.mjs [--shard i/n] [--concurrency n] [--only e2e/<spec>]...`
does the same for the mocked specs: it builds the web app once, then runs each
spec on the e2e config's port (4173, and the next ports for specs run beside
it). `analyze-overlap.mjs [--out <stem>] [--threshold 0..1] <report.json>...`
writes the summary.

`pnpm db:generate` generates incremental SQL from the Drizzle schema and its
tracked snapshot. Retained SQL exceptions are documented in the architecture
map. `pnpm db:migrate` applies the migration history. Databases from before the
final reset baseline must be recreated; the runner refuses the old history.

`pnpm install` configures the pre-push hook. Every push runs `pnpm prepush`:
formatting, typecheck, and lint for the packages changed since `origin/main`; a
docs-only push checks formatting alone. CI runs everything on the pull request,
except that a docs-only pull request skips the heavy jobs.

## Deployment

Pertexo runs on one Linux server, x86-64 or ARM64, with Docker Compose and
nightly off-server backups. [The runbook](./docs/operations/single-server.md)
takes you from an empty server to a working install, and
[Upgrading](./docs/operations/upgrading.md) covers releases and the
[changelog](./CHANGELOG.md). [ADR 071](./docs/adr/071-single-server-beta.md)
records that choice. Single-server self-hosting is the only supported
deployment. A later per-customer hosted version is unimplemented; the AWS/ECS
proposals are historical and unsupported. Start with the
[documentation index](docs/README.md) and
[first workflow guide](docs/guides/getting-started.md).

## Project Status

Pertexo is a personal engineering project in active development, not a hosted
commercial service. The [product roadmap](./docs/product-roadmap.md) lists what
is built and what is planned.

## Contributing, Security, and License

Development and review expectations are in
[`CONTRIBUTING.md`](./CONTRIBUTING.md). Report vulnerabilities privately as
described in [`SECURITY.md`](./SECURITY.md).

Pertexo is open source under the [Apache License 2.0](./LICENSE). You may use,
change and share it for any purpose, including commercially, as long as you keep
the license and the [notice](./NOTICE). The license doesn't cover the Pertexo
name or logo.

System account and invitation mail can use Resend (default) or an existing SMTP
submission server with verified STARTTLS or implicit TLS. Set
`SYSTEM_MAIL_TRANSPORT=smtp` and the worker's `SYSTEM_MAIL_SMTP_*` settings;
keep the existing mail senders and encryption keys. SMTP does not require Resend
credentials. See
[system mail operations](docs/operations/system-mail.md#system-mail-resend-or-smtp)
for configuration, delivery uncertainty and switching providers safely. Workflow
Email steps and workspace Alerts can use workspace Resend or SMTP connections.
See [connections](docs/guides/connections.md) and
[sending email](docs/guides/email.md).

Human decisions in workflows: [approvals guide](docs/guides/approvals.md).

Personal API tokens and the HTTP CLI:
[automation guide](docs/guides/automation.md).

Run a separate workflow after a failure:
[error workflow guide](docs/guides/error-workflows.md).

Published member/public forms and durable input requests:
[forms guide](docs/guides/forms.md).

Typed workspace records, CSV imports and retry-safe table steps:
[data tables guide](docs/guides/data-tables.md).

Shared non-secret configuration with immutable run snapshots:
[workspace variables guide](docs/guides/variables.md).

A personal Inbox, follow/mute and notification email schedules:
[notification guide](docs/guides/notifications.md).

Current capacity, approaching-limit warnings and retained run trends:
[usage guide](docs/guides/usage.md).

Pinned samples, whole-draft tests and saved-case suites with publish warnings:
[pinned samples guide](docs/guides/pinned-samples.md).

Call APIs with run data in the address, parsed JSON responses and safe retries:
[HTTP requests guide](docs/guides/http-requests.md). Choose total tries and
fixed waits for eligible failures in
[step retry settings](docs/guides/step-retries.md).

Receive events with Signed, Secret URL or Header secret authentication:
[webhooks guide](docs/guides/webhooks.md).

Group webhook/form business events by an input key with optional deduplication,
debounce or throttle:
[event coordination guide](docs/guides/event-coordination.md).

Reply to a waiting webhook caller:
[webhook responses](docs/guides/webhook-responses.md).

Write JavaScript transforms with the isolated [Code step](docs/guides/code.md).

Process lists with [For each](docs/guides/for-each.md) and
[Batch items](docs/guides/data-transforms.md#batching-work-for-for-each).

Workspace owners and admins can inspect and export the
[audit log](docs/guides/audit.md) and configure how long its metadata is kept.

Review and [promote workflow definitions](docs/guides/environments.md) between
linked workspaces, while keeping each environment's values, credentials and data
separate. Target publishing approval still applies.

Configure optional [Google/GitHub sign-in](docs/guides/single-sign-on.md) per
install.

Document a workflow with [canvas notes](docs/guides/canvas-notes.md): Markdown,
Weft colours and keyboard/phone editing, retained through publication and
promotion without changing execution.
