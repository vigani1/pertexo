# API conventions

These API conventions explain how to page through lists, handle errors and
retry a request after a network failure.

## Make a request

1. Get a token in your workspace's **Settings**, under **API tokens**. See
   [API tokens and the CLI](automation.md).
2. Open `https://app.example.com/v1/openapi.json` on your Pertexo host. It
   describes the routes that accept a personal API token, their required scopes
   and their request and response shapes.
3. Call a route from the specification with
   `Authorization: Bearer YOUR_API_TOKEN`. For example, `GET /v1/token`
   returns the calling token's workspace, scopes and expiry. Send a JSON
   request body with `Content-Type: application/json`.

Use the same origin as the web app. Browser-session routes can change with the
app. Public routes may gain fields, optional inputs, statuses or problem codes.
Ignore additions you don't recognize. Breaking changes go to a new API version
with notice.

## Read responses

| Status | What it tells you |
| --- | --- |
| 200 | The read or action returned a result. |
| 201 | A resource was created. |
| 202 | The request was accepted. For example, starting a run returns its ID before execution finishes. |
| 204 | The request succeeded with no response body. |
| 304 | A conditional draft read found no change. |
| 405 | The method is unavailable on that path. Check the `Allow` header. |

Use the method and request body from the specification for each route. For
example, removing a workspace data table uses `DELETE` with a JSON body.

Clients should accept unknown response fields, even inside nested objects.
Requests and query parameters are checked against the accepted input fields.
Some response fields are opt-in, such as workflow `listSummary` and
`graphDigest`. See [read projections](automation.md#read-projections-and-decoder-compatibility).

## Read another page

After your first list request, copy `nextCursor` from the result and send it as
`after`, keeping the same filters. Keep going until `nextCursor` is `null`.
Treat the cursor as a string that only the server interprets. Check the route
for its page size. For example, the workflows list defaults to 50 and accepts
up to 100. Workflow lists are live, so the results can change while you page.

## Update safely

A workflow draft read returns an `ETag`. Send that value, including its
quotes, in `If-Match` when saving or publishing the draft. A missing
precondition returns 428. A stale value returns 412 with the current `ETag`.
Read the draft and review the change before submitting again. To check whether
a draft changed since your last read, send the earlier tag in `If-None-Match`.

Other changes use a revision field in the body. For example, a workflow trigger
pause command takes `expectedPauseRevision`. A stale revision returns 409.
Read the current settings before deciding whether to apply the change.

Where a route requires `Idempotency-Key`, give each intended command its own
key and keep it with the request. For example, when starting the run for order
PX-1042, use `order-px-1042-start`. If the response is lost, repeat the same
request with the same key, credentials and preconditions. A different request
with that key can return 409.

## Handle errors

Errors in the public API use `application/problem+json`. Branch on the
`code` field. The `detail` is written for people. Input validation can
include an `errors` array whose entries have a `path` (a JSON Pointer),
`code` and `message`.

| Response | What to do |
| --- | --- |
| 400 `request.invalid` | Check the input, including fields and headers required by the route. |
| 401 `auth.unauthenticated` | Check that the token is present, valid and unexpired. |
| 403 `auth.token_scope_required` | Check the route's required scopes and the token's scopes. |
| 403 `auth.token_not_supported` | Use a documented token route. This route needs a browser session. |
| 403 `auth.forbidden` | Check your role and access. |
| 404 | Check the ID, workspace and access. A hidden resource can return the same answer as a missing one. |
| 429 | Wait for the time specified by `Retry-After`. |

Sign-in, SCIM provisioning and public webhook delivery have their own routes
outside the token API. Use the guide for the interface you're calling.

## Next

- [Public OpenAPI specification](../../packages/contracts/artifacts/public-api.openapi.json)
- [Problem codes](../../packages/contracts/artifacts/problem-codes.md)
- [Send events to webhooks](webhooks.md)
