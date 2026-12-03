# Live workflow and node audit

Ran against the isolated Workflow Audit Lab with the updated Windows browser
build, a Linux worker, local data, and controlled provider stand-ins.
The original catalog offered **52 node types** with **70 registered versioned
definitions**. The current catalog has one supported definition for each type.
Every type was added in the editor. The inspector column records the sections
opened. The version column shows catalog definitions and the version used
for the primary probe. A follow-up checked all 18 older definitions against
controlled inputs and ran each one in a published workflow.

A **published run** went through the real API and worker. A **preview** was a
persisted step test and had its own input, output and failure behavior.
**Check setup** validated settings, mappings and sample input without running
the step. **Adapter tests** exercised provider code with controlled responses.
Successful runs or persisted previews covered **51 node types**. Slack was
exercised through the editor, Check setup and provider-adapter tests. The samples
below cover the listed operations, branches and input shapes.

## Node evidence

| Step | Catalog / probed versions | Inspector sections and canvas ports | Input and observed output | Failure or refusal | Wiring, connection or residual |
| --- | --- | --- | --- | --- | --- |
| Manual start `core.manual` | 1 / 1 | Setup, Inputs, Test, About · output | Manual sample passed through as JSON. Published starts entered the queue. | Run input accepted JSON. Malformed transport coverage remains open. | Output-only trigger. Removed misleading incoming-link action. |
| Format text `core.text` | 1, 2 / 2 | Setup, Inputs, Test, About · input, output, On failure output | Mapped whitespace-padded text produced `PO-204` in a published run and `audit UI` in the editor Test tab. | Number refused where text was required. | Saved mapping was applied in the editor and at runtime. |
| Agent `ai.agent` | 1, 2, 3 / 3 | Setup, Inputs, Test, About · input, output, On failure output | Prompt returned “Approved for the audit” from the local model. | Missing model/connection refused. Run surfaced `agent.accounting` until a test rate was configured. | Model key used against a local stand-in. Slack tool delivery remains open. |
| Classify `ai.classify` | 1 / 1 | Setup, Inputs, Test, About · input, output Other, On failure output | Classified mapped text and selected the expected category port. | Missing categories, text and connection refused. | Local model stand-in. |
| Guardrails `ai.guardrails` | 1 / 1 | Setup, Inputs, Test, About · input, output Pass, output Fail, On failure output | Mapped text selected both `pass` and `fail` in separate probes. | Observed `fail` as a routing result. | Deterministic check exercised. Model-backed checks remain open. |
| AI Model `ai.model` | 1 / 1 | Setup, Inputs, Test, About · input, output, On failure output | Prompt returned text from the local model endpoint. | Missing setup refused. Provider refusal returned `model.model_unavailable`. | Local model stand-in. Structured-output mode remains open in app. |
| Approval `core.approval` | 1 / 1 | Setup, Inputs, Test, About · input, output approved, output rejected, On failure output | Request without a decision waited. Eligible approver submitted a decision, and the run completed. | Starter outside the audience saw “someone else decides.” | Workspace member and approver roles exercised. |
| Batch items `core.batch` | 1, 2 / 2 | Setup, Inputs, Test, About · input, output, On failure output | `[1,2,3]` at size 2 yielded `[[1,2],[3]]` and two batches. | Non-array items refused. |  |
| Call workflow `core.call` | 1 / 1 | Setup, Inputs, Test, About · input, output | Mapped parent input reached the child and the child result returned to the caller. | Wrong child input type produced `call_input_invalid`. | Published child and callable declaration. |
| Code `core.code` | 1 / 1 | Setup, Inputs, Test, About · input, output, On failure output | JavaScript and Python returned the expected doubled value. | Throwing JavaScript produced `code.runtime_error`. | Isolated code runner. |
| Concatenate lists `core.concat` | 1, 2 / 2 | Setup, Inputs, Test, About · input, output, On failure output | `[1,2]` with `[2,3]` yielded `[1,2,2,3]` and count 4. | A string for the second list was refused. |  |
| Condition `core.condition` | 1, 2 / 2 | Setup, Inputs, Test, About · input, output true, output false | Boolean samples selected `true` and `false`. | String `true` was refused. | Both route outputs inspected. |
| Create file `core.create_file` | 1 / 1 | Setup, Inputs, Test, About · input, output, On failure output | Mapped two rows became a CSV artifact consumed by Read file. | A string for CSV data originally passed Check setup and failed during execution. Setup and execution now share the format and source checks. | Audit object store. File contents that require opening stored pages and encoded size still depend on execution. |
| Crypto `core.crypto` | 1 / 1 | Setup, Inputs, Test, About · input, output, On failure output | SHA-256 of `abc` matched the known digest. | An object where a string was expected was refused. |  |
| Convert date `core.date` | 1, 2 / 2 | Setup, Inputs, Test, About · input, output, On failure output | Offset timestamp normalized to UTC. Corrected Replay succeeded. | Bad date failed preview and the published run. Retry reproduced the failure. | Retry reused original input. |
| Filter items `core.filter` | 1, 2 / 2 | Setup, Inputs, Test, About · input, output, On failure output | Numeric criterion retained `[2,2]` and removed two items. | Non-array items refused. |  |
| For each `core.foreach` | 1 / 1 | Setup, Inputs, Test, About · input, output done | Two mapped items executed the body twice with separate outputs. | Four items against a limit of three produced `loop_limit_exceeded`. | Body inputs and scoped outputs exercised. |
| HMAC signature `core.hmac` | 1 / 1 | Setup, Inputs, Test, About · input, output, On failure output | Signing `abc` produced the expected fixture digest. | Number input refused. | Saved HMAC connection and Test connection succeeded in the UI. |
| Extract HTML `core.html` | 1 / 1 | Setup, Inputs, Test, About · input, output, On failure output | HTML selector extracted `One` and `Two`. | Non-text HTML input refused. |  |
| Merge `core.merge` | 1, 2 / 2 | Setup, Inputs, Test, About · input Branch 1, input Branch 2, output | Joined independently verified branch outputs and reported selected branches. | With policy All, one failed branch made Merge fail with `branch_failed`. Any and count policies remain open. | Verified with Parallel. |
| Format number `core.number` | 1, 2 / 2 | Setup, Inputs, Test, About · input, output, On failure output | Mapped number formatted as `1,234.5`. | Non-number string refused. |  |
| Parallel `core.parallel` | 1 / 1 | Setup, Inputs, Test, About · input, output Branch 1, output Branch 2 | Produced two branch IDs. Both branches supplied outputs to Merge. | A failed date step in one branch left the successful branch recorded separately. The workflow failed at its All merge. | Branch routes and join exercised. |
| Read file `core.read_file` | 1 / 1 | Setup, Inputs, Test, About · input, output, On failure output | Consumed Create file’s CSV and reconstructed both rows. | Missing file reference refused. | Audit object store. Other formats remain open in app. |
| Request input `core.request_input` | 1 / 1 | Setup, Inputs, Test, About · input, output, On failure output | Mapped context generated a request, paused, and resumed after the eligible response. | Timeout and refusal remain open. | Inbox and request form exercised. |
| Respond to webhook `core.respond_webhook` | 1 / 1 | Setup, Inputs, Test, About · input, output, On failure output | Mapped JSON response was returned to the caller with HTTP 201. | Text status code refused by Check setup. | End-to-end signed webhook workflow. |
| Save run values `core.run_values` | 1 / 1 | Setup, Inputs, Test, About · input, output, On failure output | Mapped order number produced the expected `values` object in preview. The published run saved the order number on the run record. | Array refused where a record was required. | Run detail can read the stored values. |
| Set fields `core.set` | 1, 2 / 2 | Setup, Inputs, Test, About · input, output, On failure output | Mapped `code` and `amount` produced `{code: PO-204, amount: 42}`. | Arbitrary JSON mappings worked. Missing-source coverage remains open. | Also used as a downstream step in live workflows. |
| Sort items `core.sort` | 1, 2 / 2 | Setup, Inputs, Test, About · input, output, On failure output | Mapped `[9,1,2]` yielded `[1,2,9]`. | Non-array items refused. |  |
| Summarize items `core.summarize` | 1, 2 / 2 | Setup, Inputs, Test, About · input, output, On failure output | Mapped numbers produced count 3, sum 7, min 1, max 4 and the expected average. | Non-array items refused. |  |
| Switch `core.switch` | 1, 2 / 2 | Setup, Inputs, Test, About · input, output Case 1, output Otherwise | Matching value selected `case-01`. An unmatched value selected `default`. | Default route exercised. Invalid case configuration remains open. | Case and default output ports inspected. |
| Delete rows `core.table_delete` | 1 / 1 | Setup, Inputs, Test, About · input, output, On failure output | Filtered delete affected one expected row. | A string supplied as the query failed before rows could be deleted. Conflict behavior remains open. | Audit table and column binding. |
| Find rows `core.table_find` | 1, 2 / 2 | Setup, Inputs, Test, About · input, output, On failure output | Mapped query returned the expected stored row including its numeric column. | A string supplied as the query failed with `execution.attempt_invalid`. | Audit table and column binding. |
| Insert row `core.table_insert` | 1 / 1 | Setup, Inputs, Test, About · input, output, On failure output | Mapped record inserted one row with the expected key and numeric field. | Duplicate key failed with `execution.table_key_conflict`. | Audit table and added column bound by ID. |
| Update rows `core.table_update` | 1 / 1 | Setup, Inputs, Test, About · input, output, On failure output | Mapped query and values changed the intended stored row. | A string supplied as the query failed before rows could change. Column and revision failures remain open. | Audit table and column binding. |
| Upsert by key `core.table_upsert` | 1 / 1 | Setup, Inputs, Test, About · input, output, On failure output | Mapped key and values produced the expected row. | Omitting the required key returned `execution.table_invalid_values`. Separate create/update coverage remains open. | Audit table and column binding. |
| Take first items `core.take` | 1, 2 / 2 | Setup, Inputs, Test, About · input, output, On failure output | `[1,2,3]` at count 2 yielded `[1,2]` and removed one item. | Non-array items refused. |  |
| Stop run `core.terminate` | 1 / 1 | Setup, Inputs, Test, About · input | Preview and a published run both returned the mapped result and finished successfully. | A stop with other branches in flight remains open. |  |
| Remove duplicates `core.unique` | 1, 2 / 2 | Setup, Inputs, Test, About · input, output, On failure output | Mapped list deduplicated to `[1,2,3]` and reported two duplicates. | Non-array items refused. |  |
| Validate `core.validate` | 1, 2 / 2 | Setup, Inputs, Test, About · input, output, On failure output | Correct type returned `valid: true`. Incorrect type returned a structured issue at `$.value`. | Observed `valid: false` as the expected output. |  |
| Wait `core.wait` | 1 / 1 | Setup, Inputs, Test, About · input, output | Published wait resumed and completed. | Test preview refused suspension with `preview.suspension_not_supported`. | Published timer and queue exercised. |
| Convert XML `core.xml` | 1 / 1 | Setup, Inputs, Test, About · input, output, On failure output | XML converted into the expected JSON object. | Malformed input returned `utility.xml_malformed`. |  |
| Database `database.execute` | 1 / 1 | Setup, Inputs, Test, About · input, output, On failure output | Read-only PostgreSQL query returned one row with amount 3. | Missing connection refused. Write on read-only connection was refused. | Local PostgreSQL fixture. |
| Send email `email.send_notification` | 1 / 1 | Setup, Inputs, Test, About · input, output, On failure output | Mapped recipient, subject and body reached the isolated SMTP relay. The run stored an `emailId` and the relay verified subject and body. | Missing fields were refused by Check setup. The relay refused a different recipient and the run failed. | SMTP connection test passed. Resend adapter tests passed, and live Resend delivery remains open. |
| HTTP request `http.request` | 1 / 1 | Setup, Inputs, Test, About · input, output, On failure output | Authenticated fixture call returned the expected status and JSON body. | Missing credential returned 401. Provider refusal returned 422. | HTTP headers connection. Live OAuth consent remains open. |
| MCP Call Tool `mcp.call_tool` | 1 / 1 | Setup, Inputs, Test, About · input, output, On failure output | Tool arguments mapped to a structured result with `doubled: 42`. | Malformed arguments returned `mcp.arguments_invalid`. | Local MCP fixture. |
| Send Slack message `slack.send_message` | 1 / 1 | Setup, Inputs, Test, About · input, output, On failure output | Provider-adapter tests cover channel, text and receipt mapping. Delivery from the app remains open. | App Check setup refused missing channel, text and bot token. | Slack token form inspected. Delivery remains open. |
| Form `core.form` | 1 / 1 | Setup, Inputs, Test, About · output | A member submitted the published form. Runtime recorded the form trigger. | Required-field error surfaced in the browser. | Signed-in member form at 390 × 500. |
| Schedule `core.schedule` | 1 / 1 | Setup, Inputs, Test, About · output | One-minute schedule created a persisted run with trigger ID and scheduled time. | App coverage of schedule misfire policies remains open. | Scheduled occurrence reached the worker. |
| Webhook `core.webhook` | 1 / 1 | Setup, Inputs, Test, About · output | Signed ingress triggered the workflow and returned its mapped response. | Unsigned request refused with HTTP 401. | HMAC-signed endpoint. |
| When a workflow fails `core.workflow_error` | 1 / 1 | Setup, Inputs, Test, About · output | A failed source workflow started the destination with workflow, run, step and error information. | Source failed as intended. A failure inside the error-handler workflow remains open. | Published error route. |
| Database Row `database.poll` | 1 / 1 | Setup, Inputs, Test, About · output | Baseline row was skipped and a new row triggered a persisted run. | Polling failure and recovery remain open in app. | Local PostgreSQL fixture. |
| HTTP Polling `http.poll` | 1 / 1 | Setup, Inputs, Test, About · output | Baseline item was skipped and a new item triggered a persisted run. | Polling failure and recovery remain open in app. | Local HTTP fixture. |

## Retired versions

This audit ran the previous definitions before their pre-launch removal. Add
step, curated templates and the production registry now use the current
versions. Drafts and exports with retired pins need those steps replaced
before they can publish.

The format follow-up requires `wf:sha256:v2:` for executable checksums and
an admission result for persisted Agent tool proposals. Existing database rows
remain in place. Workflows pinned to retired definitions or executables with
untagged checksums require a new publication. Existing Agent runs with retired
receipts require a new run.

- The 15 older queued core steps returned the expected outputs. Their inline
  successors matched those results and the sampled refusals or validation reports.
- Find rows v1 used the stored table name. Find rows v2 sent the bound table ID.
  Both returned the fixture result and refused a malformed query before accessing
  the table.
- Agent v1 and v2 resolved a model connection, sent the expected prompt and tool
  definition to a controlled provider, returned its text and surfaced a credential
  refusal.

In a separate local Compose project, the real API published workflows pinned to
all 18 retained definitions and the worker ran each one. Condition and Switch
ran the step wired to the selected output. Merge received both branches. Find
rows v1 returned the matching PostgreSQL row. Agent v1 and v2 each called the
pinned Find rows tool, sent the returned row back to the local model fixture,
and stored the final answer. Published runs also refused a malformed date, a
malformed query supplied through run input, and rejected credentials for both
Agent versions. An external model provider and OAuth consent were outside this
run.

## Connection evidence

| Connection form | What the audit exercised | Still open |
| --- | --- | --- |
| HTTP headers | Editor form and authenticated HTTP worker run against the local fixture. Missing credentials produced a visible refusal. | External endpoints with provider-specific requirements. |
| OAuth 2 | HTTP connection choice and form opened. | Consent, grant refresh, expiry and reconnection with a real provider. |
| Model API key | Model, Classify and Agent used the local model fixture. | Real provider credentials, streaming and model-specific output variants. |
| PostgreSQL | Local connection read a row, refused writes under read-only access, and delivered a new polling row. | Remote TLS and long-running connections. |
| MCP bearer | Local tool returned valid structured output and refused invalid arguments. | Third-party server consent and transport failures. |
| HMAC key | Saved and passed Test connection in the app. Signed output matched the fixture digest. | Rotation and alternative signing options. |
| Slack bot token | Form and missing-token refusal exercised. Provider-adapter tests passed. | Actual channel delivery and receipt in the app. |
| Resend API key | Email form and missing-credential refusal exercised. Provider-adapter tests passed. | Actual delivery and provider receipt in the app. |
| SMTP | SMTP form opened. The app tested an isolated authenticated relay and delivered a message. The worker surfaced a refused recipient. | An external TLS relay and attachments. |

## Cross-screen journeys

| Journey | Result |
| --- | --- |
| Build and test | Connected Manual start to Format text, mapped workflow input, tested a saved mapping, and inspected the output. The inspector now describes the input source. The trigger no longer offers an incoming link with no input port. |
| Canvas and Assistant | Opened Assistant from Build with a step selected. Closing it returned focus to its opener and restored the selected step panel. |
| Two-tab editing | Both tabs indicated presence. Two different labels on the same step produced a conflict. Compare showed the rename, and Keep mine saved the first tab's label as revision 4. |
| Runs and recovery | Saw queued, running, waiting, failed and succeeded in persisted runs. Retry repeated an invalid date with its original input. Replay with corrected JSON succeeded. The confirmation now explains both choices. |
| Home and run freshness | An eight-second HTTP run reached running and succeeded while Home showed 0 running. Home, Runs and the sidebar share statistics that poll every 15 seconds while visible. Home and Runs show the same server reading time to the second. Short runs can finish between polls and appear in run history. |
| Inbox and forms | Eligible approval and request response continued waiting workflows. The ineligible starter saw who could act. A member form at 390 × 500 showed required errors and submitted. |
| Data Tables | Created a table, added a numeric column, used the column binding, exercised five row operations and verified a duplicate-key refusal. |
| Publication | Before the fix, an ID containing a space validated and published. An earlier run with that format stalled at the database constraint. After the fix, the draft remained readable and saveable, validation named the step, and Publish returned 422. A valid control published. |

The direct app pass used Chromium on Windows and a narrow browser viewport.
The [whole-app audit](weft-whole-app-audit.md) records the earlier viewport and
cross-browser coverage for other screens. Native mobile and macOS interaction,
external provider accounts, and unlisted failure branches remain open.

## Recheck evidence

- [Successful text mapping](http://127.0.0.1:18485/w/01a239cc-f1ee-753b-9292-b3089f347bd9/runs/01a239d5-5d62-777c-b8db-7b7e737d5de6)
- [CSV round trip](http://127.0.0.1:18485/w/01a239cc-f1ee-753b-9292-b3089f347bd9/runs/01a239ed-a3a5-74ab-8b2e-ac4b23046273)
- [SMTP receipt](http://127.0.0.1:18485/w/01a239cc-f1ee-753b-9292-b3089f347bd9/runs/01a23a06-4566-7565-9643-e6350fee0851)
- [Saved order number](http://127.0.0.1:18485/w/01a239cc-f1ee-753b-9292-b3089f347bd9/runs/01a23a08-c7e5-7474-8b82-c74047ecb060)
- [Failed branch at Merge](http://127.0.0.1:18485/w/01a239cc-f1ee-753b-9292-b3089f347bd9/runs/01a23a0b-9bd8-70bc-b63c-f15915ad811b)
- [Publication refusal](http://127.0.0.1:18485/w/01a239cc-f1ee-753b-9292-b3089f347bd9/workflows/01a23a00-0ca5-7238-a4b6-5500831e805b)

The PostgreSQL integration regression failed on the baseline because validation
accepted the bad root and loop step IDs. Both publication cases then passed
with the guard. A separate live API probe confirmed the same rejection and a
valid publication. Already-published versions with malformed IDs require their
own recovery path.

The Linux repository check passed. Package checks passed 2,822 web tests,
718 workflow-model tests, 733 engine tests, 540 core unit tests, and the two
focused PostgreSQL integration cases.

The follow-up regression checks caught the original Create file setup gap and
the minute-only count timestamp. Both passed with the fixes. The follow-up
also passed `pnpm check`, the full API, SDK, core-node and catalog suites, and
32 Chromium cases covering Home and Runs. Three editor cases timed out in
the concurrent full web run and passed on the isolated recheck.
