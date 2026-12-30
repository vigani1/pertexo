# Automate Pertexo with a personal API token

A personal API token lets a script or the CLI read workflows, check runs or
start published workflows through the HTTP API.

## Create a token and make your first call

1. Sign in to Pertexo. Token creation requires a sign-in in the last five
   minutes. In the workspace you want to automate, open **Settings**,
   then **API tokens**, and choose **Create token**.
2. Enter a **Token name**, such as `Order status report`. Under **Scopes**,
   choose `run:read` to read run status. Set **Expires in (days)** and
   choose **Create token**.
3. Copy the token into your secret manager while it is on screen. Pertexo
   shows the secret once. If you see **Check your tokens**, refresh the list,
   revoke the token you couldn't save and create another.
4. Set the origin and token in your script's environment. For example, in Bash:

   ```bash
   export PERTEXO_API_URL=https://app.example.com
   read -r -s -p 'Personal token: ' PERTEXO_API_TOKEN
   printf '\n'
   export PERTEXO_API_TOKEN
   ```

5. Check the token. This sends the header through curl's standard input, keeping
   the token out of the command arguments:

   ```bash
   api() {
     printf 'Authorization: Bearer %s\n' "$PERTEXO_API_TOKEN" |
       curl --silent --show-error --fail-with-body --header @- "$@"
   }
   api "$PERTEXO_API_URL/v1/token"
   ```

   You should see JSON with the token's workspace, scopes and expiry. Set
   `WORKSPACE_ID` to the returned workspace ID and list recent runs.

   ```bash
   api "$PERTEXO_API_URL/v1/workspaces/$WORKSPACE_ID/runs?limit=25"
   ```

   A list contains `items` and `nextCursor`. To read the next page, send that
   cursor as `after` with the same filters. Stop when the cursor is `null`.

## CLI setup

With Docker and your server release's application image reference in
`PERTEXO_IMAGE`, run the bundled CLI:

```bash
docker run --rm --entrypoint node \
  -e PERTEXO_API_URL -e PERTEXO_API_TOKEN \
  "$PERTEXO_IMAGE" apps/cli/dist/main.js whoami
```

Use an API URL reachable from the container. The CLI accepts an HTTPS origin
without a path, query or credentials. It allows HTTP only on loopback and
refuses redirects. For a command that takes a JSON file, mount its directory
read-only and pass the container path to `--body`, for example
`-v "$PWD:/input:ro"` before the image name and `--body /input/run.json`
after the command.

From a source checkout, use Node 24 and the pnpm version in
[package.json](../../package.json), then run `pnpm install --frozen-lockfile`
and `pnpm build:packages`. Use `pnpm cli --help` for command options and
`node apps/cli/dist/main.js` when redirecting JSON output into a file.

The CLI uses the token's workspace by default. For example,
`runs list --limit 25` reads the same page as the curl call above.

## Choose scopes and manage tokens

Scopes grant specific actions within the permissions of your current workspace
role. Select only the scopes the script needs.

| Your script needs to | Scopes |
| --- | --- |
| Read workflows and published versions | `workflow:read` |
| Create or import a draft, edit it, or publish it | `workflow:create`, `workflow:update`, or `workflow:publish` for the respective action |
| Read run status, include workflow names, or inspect run and step data | `run:read` for status, plus `workflow:read` for names, or `run:read-data` for input and output |
| Start or cancel a run | `run:start` or `run:cancel` |
| Invoke an exposed workflow through MCP | `mcp:invoke` |
| Read workspace tables and non-secret variables, or replace those variables | `workspace:read` or `variable:manage` |
| Read connection metadata or bind connections during import | `connection:read` |

Tokens last 1 to 365 days, with a 30-day default. You can have up to ten usable
tokens in one workspace. Membership changes invalidate tokens. Signing out or
changing your password leaves them active. To rotate one, create a replacement,
switch your script and then revoke the old token. Revocation leaves accepted
runs in progress. Token creation and revocation require a browser session.

## Read projections and decoder compatibility

Use `include=listSummary` on workflow lists to request a compact graph summary
and recent run statuses. The statuses also require `run:read`. Combine it with
organization metadata using `include=organization,listSummary`.

Use `include=graphDigest` on draft and version reads when reviewing an exact
graph for export. The CLI requests these projections for you. A draft's
`etag` in CLI output comes from the HTTP `ETag` header. Keep the quotes when
passing it to `--etag` or `If-Match`.

## Start a run for an order

With `run:start`, run `runs start --workflow "$WORKFLOW_ID" --key order-px-1042`
against a published workflow. Pass `--body run.json` to supply input, for
example `{"input":{"orderId":"PX-1042"}}` for a workflow that accepts an
order ID. Start uses the currently published version by default. Set
`expectedPublishedVersionId` in the body if your script reviewed a specific
publication. With `run:read`, pass the returned `run.id` to
`runs wait --run "$RUN_ID"`, then check `run.status` in its JSON. Waiting
successfully can return a failed run.

## Export, review, import and publish

1. Read the draft with `workflows draft` or a published version with
   `workflows versions --version UUID`. Review its graph and put the returned
   `graphDigest` in `reviewedGraphDigest` in the export body. For a draft,
   set `source` to `{"kind":"draft"}` and pass its quoted `--etag`. For a
   version, use `{"kind":"version","versionId":"…"}` and omit `--etag`.
2. Run `workflows export`, then pass the exported manifest and any connection
   bindings to `workflows import-preview` in the destination workspace.
   Use that workspace's token and pass `"bindings":[]` if there are no
   bindings. Review the compatibility result and bindings.
3. Run `workflows import` with the same manifest and bindings, a name, and the
   preview's `compatibilityFingerprint` as `expectedCompatibilityFingerprint`.
   Supply a stable `--key`. The resulting workflow is an unpublished draft.
4. Read and review the new draft. To publish it, run `workflows publish`
   with its workflow ID, exact `--etag` and a new `--key`.

Use the [OpenAPI specification](../../packages/contracts/artifacts/public-api.openapi.json)
for the exact request bodies.

## Retry and failure handling

For a timed-out write that used a command key, check whether it succeeded.
Retry with the same token, key, body and preconditions. A changed request with
the same key can conflict. If a draft changed, read and review the new draft
before trying a new write. The CLI reports JSON problems on stderr and leaves
retry decisions to your script.

| What you see | What to check |
| --- | --- |
| Token creation is disabled | The operator can set `AUTOMATION_TOKENS_ENABLED=true` and redeploy. |
| HTTP 401 or 403, CLI exit 3 | Check token expiry, scopes and workspace permissions. |
| CLI exit 7 | Check the result. The write may already have happened. |
| HTTP 429, CLI exit 6 | Wait for the time specified by `Retry-After`. |

The CLI caps request files at 2 MiB, streamed responses at 16 MiB and each
HTTP request at 30 seconds.

## Rate limits

These budgets are per minute. Each token request also counts against a
600-per-minute limit for its client address.

| Routes | Person | Workspace |
| --- | --- | --- |
| Reads | 600 | 1200 |
| Starting a run | 60 | 120 |
| Publishing, import and export | 30 | 60 |
| Other changes | 120 | 300 |

## Next

- [API conventions](api-conventions.md)
- [Public OpenAPI specification](../../packages/contracts/artifacts/public-api.openapi.json)
- [Workflow concurrency](concurrency.md)
