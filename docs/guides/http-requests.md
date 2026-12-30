# Call an API with HTTP request

An HTTP request step calls an external API to read data or make a change. Later steps can use the response.

## Look up an order

1. Add **HTTP request** to your workflow. In **Setup**, choose **GET** and
   set **URL** to an endpoint you can call. For example, if your order API
   is at `https://api.example.com`, enter
   `https://api.example.com/orders/{orderId}`.
2. If the API needs a key or token, choose a connection under **HTTP
   connection**. For a public endpoint, leave the connection empty.
3. In **Inputs**, choose **Add input** and enter `orderId` in **Field**.
   Choose **Value** as the source and **Text** as the type, then enter
   `PX-1042`. Open **Test**, tick **I understand this test runs for real** and
   choose **Run test**.
   For a successful JSON response, look for `status` set to `200` and the
   parsed order under `body.json`.

Use `{name}` in the URL path, query or a header value to substitute run data.
In a URL, Pertexo encodes each value so `a/b` stays in one path segment and
`x&y` stays in one query value. Keep the scheme, host and port fixed. Header
values cannot contain line breaks.

## Authentication

Create an **HTTP** connection with **Headers** for credentials such as an API
key, or choose **OAuth2** for a service that issues an access token. Put secret
headers in the connection. Pertexo adds them to the call and redacts their
values from logs and responses. If the connection was revoked, select an
active one before publishing.

Use a trusted URL when testing or sending with a connection. Public endpoints
use HTTPS. Plain HTTP is available only inside networks your operator has
allowed using `HTTP_ALLOWED_PRIVATE_NETWORKS`. See [server operations](../operations/single-server.md).

## Send a request body

For example, to mark an order packed, choose **PATCH** and use
`https://api.example.com/orders/{orderId}`. Add a `Content-Type` header of
`application/json`. In **Inputs**, choose **Raw body** and map `body` to a
JSON value with the following shape.

```json
{"encoding":"utf8","value":"{\"status\":\"packed\"}"}
```

Choose **Form parts** when your API expects multipart form data. See
[sending files](files.md) for uploads.

## Use the response

The output includes `status`, `headers`, `finalOrigin`, `redirectCount` and
`body`. For an inline body, use `body.value` for the response content. It is
text for text responses and Base64 for binary responses. For inline JSON,
map a path such as `$.body.json.order.id`. Larger bodies are stored as files
up to the response limit. See [files](files.md).

Turn on **Return error responses** to pass a final 3xx, 4xx or 5xx answer to
the next step. For example, use a **Condition** on `status` to handle a 404.
This setting applies to HTTP responses. A timeout or network failure can
still fail the step.

## Fetch every page

Under **Setup** and **Pagination**, choose a **Pagination mode**. Set the
method to **GET**, turn off **Return error responses**, and enter an
**Items path**. Use `$.data` for a list under `data`, or `$` for a response
that is itself a list.

| Mode | What to set | When paging finishes |
| --- | --- | --- |
| **Next page link** | A **Next link path** in the **JSON response**, or a **Link header** with `rel="next"` | The next link is missing, null or empty |
| **Cursor** | **Next cursor path** and **Query parameter** | The cursor is missing, null or empty |
| **Page number** | **Query parameter** and **First page**, which defaults to 1 | The item list is empty |
| **Offset** | **Query parameter**, **First offset** (default 0) and **Offset step** matching the service’s page size | The item list is empty |

For example, if the API returns `{"data":[{"id":"PX-1042"}],"next":"?page=2"}`,
choose **Next page link**, then **JSON response**, and set **Next link path**
to `$.next`. Set **Items path** to `$.data`. Pertexo follows the link and
combines the results in `items`. Map `$.items` into a **For each** step.

`pageCount` counts requests, including an empty final page. The status,
headers and origin describe the last response. Pertexo stops on an empty
item list in every mode. Check `complete` before using the list as a full
export. It is `false` if a link or cursor repeats,
or **Max pages** stops the step while the last page still suggests more
results. Each page and redirect must keep the first request’s scheme, host
and port.

### Save items as pages

In **Pagination**, set **Results** to **Save items as pages** when the
combined list is too large to return inline. The output has `pages` and
`itemCount`. Here `pageCount` counts stored files and `fetchedPageCount`
counts provider requests. Each file contains a JSON array, in record order.
Use `pages` in **For each** and read each page with **Read file**, or pass the
pages to **Create file** in **From pages** mode. See
[working with file pages](files.md#work-with-larger-data-as-explicit-pages).

## Limits

| Setting | Default and maximum |
| --- | --- |
| Single response | 1 MiB by default, up to 10 MiB |
| Inline single response or **Largest page** for pagination | 64 KiB by default, up to 256 KiB |
| **Max pages** | 10 by default, up to 100 |
| **Delay between pages** | Off by default, up to 10 seconds |
| Combined inline pagination output | 1 MiB |
| Stored JSON-array pages | 64 KiB and 1,000 records per file, and 10 MiB, 100,000 records and 256 files total |

Every provider page must fit **Largest page**, even with stored results.
All pages must finish before Pertexo returns the result. A retry starts from
page one. The planned timeout and delays must fit the run or test time budget.

## Failures and retries

These rules apply when **Return error responses** is off:

| What happened | What Pertexo does |
| --- | --- |
| GET or HEAD times out, loses the connection, or gets 408, 425, 429 or 5xx | Can try again under the step’s retry policy. |
| POST, PUT, PATCH or DELETE gets 408, 425 or 429 | Fails on that try, even with retries enabled. |
| POST, PUT, PATCH or DELETE gets 5xx, times out or loses the connection after sending | Stops with **Outcome unknown**. Check the service for the change before retrying. |
| A temporary failure means nothing was sent, such as a failed address lookup | Can try again, including for POST, PUT, PATCH and DELETE. |

The default retry policy allows three tries in total. In **Setup** and
**Retries**, choose a policy allowing one to five tries, including the first.
A server’s `Retry-After` header can lengthen the wait for an eligible retry.
A delay over one minute fails the step. A failed step can follow its
**On failure** link if you configured one.

## Next

- [Set up an OAuth2 connection](oauth2-connections.md)
- [Handle a failed step](step-retries.md)
- [Work with files](files.md)
