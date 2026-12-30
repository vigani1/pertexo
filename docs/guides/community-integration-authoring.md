# Author a community integration

Create a JSON release that gives Pertexo a step for an external HTTP API. Check it offline before asking an operator to approve it.

## Create and check a sample

1. Open an empty author folder. Set `PERTEXO_IMAGE` to the local Pertexo
   server image tag for the release you want to support.
2. In a shell with Docker, define the command below and run
   `pertexo integration init`. It creates `integration.json`, `README.md`
   and `conformance.json`.
3. Run `pertexo integration check`. A successful check prints the release
   identity, version, origin, SHA-256 checksum and number of examples. The
   sample has one example for the **Get post** step.

```sh
pertexo() {
  docker run --rm --pull=never --network=none --user "$(id -u):$(id -g)" \
    --mount "type=bind,source=$PWD,target=/author" --workdir /author \
    "$PERTEXO_IMAGE" node /workspace/apps/cli/dist/main.js "$@"
}
pertexo integration init
pertexo integration check
```

The check runs the actual step with a simulated HTTP response. It compares
the outbound request and the step output with the fixture. It never reaches
the external API.

## Describe your API

Edit `integration.json`. Set your publisher, integration name and release
version. Set the host release range with an inclusive `min` and an exclusive
`below`. Use a fixed HTTPS origin such as `https://orders.example.com`,
without a path or trailing slash. Add the path separately in each action.

| Part | What to describe |
| --- | --- |
| Action | HTTP method, path, inputs, query or body fields, expected output, and whether executing it can change anything |
| Connection, if required | Credential fields, how they are sent, and the GET or HEAD request used to test the connection |
| Output | The response body or selected values mapped by JSON Pointer paths such as `/status` |

The release supports bearer tokens, a named credential header and
HTTP Basic authentication. Use a `secret` field for a key or password.
Never put a real credential in the release or example. See
[every field of the file](integration-file.md).

## Check an order lookup

In `integration.json`, replace the sample action with a GET action keyed
`getorder` at `/orders/{id}`. Give it a required string input `id` and a
required string output `status`, projected from `/status`. Keep the
scaffold’s `X-API-Key` connection and mark the action `safe`. Then replace
the sample in `conformance.json` with the example below.
For each credential field the checker supplies `fixture-<fieldName>`.
Write expected request header names in lowercase and include any query
string in `request.path`.

```json
[
  {
    "operation": "getorder",
    "input": { "id": "PX-1042" },
    "request": {
      "method": "GET",
      "path": "/orders/PX-1042",
      "headers": { "x-api-key": "fixture-apiKey" }
    },
    "response": {
      "status": 200,
      "body": { "customer": "Sam", "status": "packed" }
    },
    "output": { "status": "packed" }
  }
]
```

Run `pertexo integration check` again. If the check fails, read the file
and field named in the error. For a request mismatch, compare the recipe
and fixture for the method, path and query, generated headers and any
JSON body. If a projection fails, compare the response fixture’s structure
with the output fields.

## Limits

The format allows up to 32 actions in a release, up to 32 fields per field
map and a release file of at most 128 KiB.

## Test in Pertexo and publish

1. Use a staging API account and a disposable credential. Install the
   checked release in a separate local Compose project with its own
   data volumes and ports. Make the same approval and release file
   available to both the API and worker. Follow the
   [deployment instructions](../operations/single-server.md#community-integration-releases).
2. In a workflow, find the integration in the step picker and open **Setup**.
   Use **New … connection** if the step needs one. Check the field labels
   and masking, then save and test the connection with a valid and an
   invalid credential.
3. Select the working connection, map representative **Inputs**, and
   **Publish**. Run the workflow and compare its output with the staging
   response. Confirm the provider received the intended request.

Publish `integration.json` and its checksum for that exact release version.
To produce a checksum file, run
`sha256sum integration.json > integration.json.sha256`. Publish the README
and fixture alongside the source. Recheck the downloaded file before
using its checksum in an approval.

Document the destination, endpoints, credential access, how credentials
are sent, and which inputs go in paths, queries or bodies. Include side
effects and returned fields. An operator can compare these details with the
file before approving its exact contents.

## Next

- [Look up a field in the integration file](integration-file.md)
- [Approve a community release on your server](../operations/single-server.md#community-integration-releases)
- [Set up a connection](connections.md)
- [Handle a failed step](step-retries.md)
