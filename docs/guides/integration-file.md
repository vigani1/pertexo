# Integration file reference

Every field of `integration.json`, the file that adds steps for an HTTP API
without code. To write your first one, follow
[Build an integration](community-integration-authoring.md).

## A complete example

Two steps for an order service: one reads an order, one adds a note.

```json
{
  "format": 1,
  "publisher": "acme",
  "integration": "orders",
  "version": "1.0.0",
  "hostRelease": { "min": "0.3.0", "below": "1.0.0" },
  "presentation": {
    "name": "Acme Orders",
    "description": "Read and update orders.",
    "icon": "database"
  },
  "origin": "https://orders.example.com",
  "connection": {
    "fields": { "apiKey": { "label": "API key", "kind": "secret" } },
    "auth": { "kind": "bearer", "field": "apiKey" },
    "test": { "method": "GET", "path": "/me" }
  },
  "actions": [
    {
      "key": "findorder",
      "name": "Find order",
      "description": "Read one order.",
      "input": {
        "id": { "type": "string", "required": true },
        "currency": { "type": "string", "required": false }
      },
      "output": {
        "status": { "type": "string", "required": true },
        "total": { "type": "number", "required": false }
      },
      "method": "GET",
      "path": "/orders/{id}",
      "query": { "currency": { "input": "currency" } },
      "projection": { "status": "/status", "total": "/payment/total" },
      "sideEffect": "safe",
      "connection": "connection"
    },
    {
      "key": "addnote",
      "name": "Add note",
      "description": "Add a note to an order.",
      "input": {
        "id": { "type": "string", "required": true },
        "note": { "type": "string", "required": true }
      },
      "output": { "noteId": { "type": "string", "required": true } },
      "method": "POST",
      "path": "/orders/{id}/notes",
      "body": { "text": { "input": "note" } },
      "projection": { "noteId": "/id" },
      "sideEffect": "unsafe",
      "connection": "connection"
    }
  ]
}
```

Unknown fields are refused everywhere in the file, so a typing mistake shows up
in `pertexo integration check`.

## The release

| Field | What it holds |
| --- | --- |
| `format` | Always `1` |
| `publisher`, `integration` | Lowercase letters and digits only. Together they name the provider: `community.acme.orders` |
| `version` | This release, such as `1.0.0` |
| `hostRelease` | The Pertexo releases it works with: from `min`, up to but not including `below`. Both are written `X.Y.Z` |
| `presentation` | `name`, `description` and `icon`. Plain text, without `<` or `>` |
| `origin` | The one address every request goes to, such as `https://orders.example.com`. HTTPS only, with no path and no trailing slash |
| `connection` | How to sign in. Leave it out for a public API |
| `actions` | The steps, from 1 to 32 |

`icon` is one of `key`, `sparkles`, `globe`, `hash`, `mail`, `database` or
`webhook`.

`pertexo integration init` fills in `hostRelease` for the Pertexo version you run
it with.

## The connection

| Field | What it holds |
| --- | --- |
| `fields` | What the person types in. Each has a `label`, a `kind` of `text` or `secret`, and for `text` an optional `default` |
| `auth` | How the credential is sent. See below |
| `test` | The `GET` or `HEAD` request behind **Test connection**. Any 2xx answer passes |

A field can't be called `type`. Pick one way to sign in:

| `auth` | What is sent |
| --- | --- |
| `{ "kind": "bearer", "field": "apiKey" }` | `Authorization: Bearer …` |
| `{ "kind": "named_header", "field": "apiKey", "name": "X-API-Key" }` | The value in the header you name |
| `{ "kind": "basic", "username": "user", "password": "pass" }` | HTTP Basic |

`field`, `username` and `password` are names from `fields`. The key or password
must be a `secret` field.

## An action

| Field | What it holds |
| --- | --- |
| `key` | Lowercase letters and digits, used once in the file |
| `name`, `description` | What people see in the step picker |
| `input`, `output` | Each value's `type` (`string`, `number`, `integer` or `boolean`) and whether it is `required` |
| `method` | `GET`, `HEAD`, `POST`, `PUT`, `PATCH` or `DELETE` |
| `path` | Starts with `/`. A whole segment can be an input: `/orders/{id}` |
| `query` | Optional. Query names, each filled from an input |
| `body` | Optional. The names in a flat JSON body, each filled from an input |
| `projection` | Which values of the answer become the output |
| `sideEffect` | `safe` for `GET` and `HEAD`, `unsafe` for every other method |
| `connection` | Write `"connection"` to sign in. Leave it out to send the request without a credential |

**Paths.** An input in a path must be required, and must fill the whole segment:
`/orders/{id}` works, `/orders/order-{id}` doesn't. Put query values in `query`,
not in the path.

**Optional inputs.** One that is left empty is left out of the query or body.

**Projection.** Give each output a [JSON Pointer](https://www.rfc-editor.org/rfc/rfc6901):
`"total": "/payment/total"` reads `total` inside `payment`. Every required output
needs one. Write `"projection": "body"` to keep the whole answer. The answer must
then hold exactly the fields in `output`.

**Side effects.** Pertexo can repeat a `safe` step by itself after a temporary
failure. It never repeats an `unsafe` step once the request may have reached the
service, so nobody gets a second order or a second email. See
[When a step fails](step-retries.md).

## What every request does

- It goes to `origin` over the public internet. Private and local addresses are
  refused, and redirects aren't followed.
- It waits up to 10 seconds and reads up to 64 KiB.
- An answer outside 2xx fails the step.

## The example file

`conformance.json` holds the examples that `pertexo integration check` runs. It
sends nothing: it compares the request Pertexo would make with the one you wrote
down. For the file above:

```json
[
  {
    "operation": "findorder",
    "input": { "id": "PX-1042", "currency": "EUR" },
    "request": {
      "method": "GET",
      "path": "/orders/PX-1042?currency=EUR",
      "headers": { "authorization": "Bearer fixture-apiKey" }
    },
    "response": {
      "status": 200,
      "body": { "status": "packed", "payment": { "total": 42.5 } }
    },
    "output": { "status": "packed", "total": 42.5 }
  },
  {
    "operation": "addnote",
    "input": { "id": "PX-1042", "note": "Leave at the door" },
    "request": {
      "method": "POST",
      "path": "/orders/PX-1042/notes",
      "headers": {
        "authorization": "Bearer fixture-apiKey",
        "content-type": "application/json"
      },
      "body": { "text": "Leave at the door" }
    },
    "response": { "status": 201, "body": { "id": "n-1" } },
    "output": { "noteId": "n-1" }
  }
]
```

Header names are lowercase, and each credential field has the value
`fixture-<fieldName>`.

## Limits

| What | Limit |
| --- | --- |
| File size | 128 KiB |
| Actions | 32 |
| Fields in one `input`, `output`, `query`, `body` or `fields` | 32 |
| One text value | 2,048 characters |
| Full address of a request | 2,048 bytes |

## Changing a release

New wording keeps existing workflows as they are. Changing what an action sends
or returns makes it a new step: replace it in the workflow and publish again.
Changing how the connection signs in, or its test, needs a new connection. The
operator can keep the old release installed until nothing uses it.

## Next

- [Build an integration](community-integration-authoring.md)
- [Approve a release on your server](../operations/single-server.md#community-integration-releases)
