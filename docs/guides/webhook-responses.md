# Respond to a webhook caller

Respond to webhook returns a short JSON or text result to the service that started the run, such as an order receipt.

## Return an order receipt

1. Select the **Webhook** trigger and open **Setup**. Set **Respond to caller** to **When the workflow responds**.
2. Set **Wait time (seconds)** to 10. Add **Respond to webhook** after the steps that prepare your result.
3. In the response step's **Setup**, set **Response body** to **JSON**. In **Inputs**, map `body` to your result or enter the example JSON below as a fixed value. Set `statusCode` to 201 if the workflow created a resource.
4. Select **Publish** and send a request to the published endpoint. If the response step runs within the wait, the caller receives your status and body. Link any further steps after **Respond to webhook** to keep working after the reply.

For example, the workflow can confirm the order it just created:

```json
{"accepted": true, "orderId": "PX-1042"}
```

## What the caller receives

| What happens | HTTP reply |
| --- | --- |
| The first response is saved within the wait | The status, body and allowed headers you mapped. Later response steps report `already_responded`. |
| The run fails, times out or ends with an unknown outcome before responding | HTTP 500 with `{"code":"webhook.workflow_failed"}`. This automatic reply omits provider errors and run data. |
| The wait expires, the run succeeds or is canceled without a response, or the API is too busy to wait | HTTP 202 with `runId` and `replayed`. A run still in progress can continue. |

The wait is 1 to 30 seconds, with a default of 10. Approvals, child workflows and other waits do not extend it. A caller disconnect does not cancel an accepted run. An exact, authenticated retry with the same `Idempotency-Key` can get the retained response for the same run. The reply follows the retention period for run details.

Only an original webhook run admitted with workflow responses enabled can reply. Deferred events from [event coordination](event-coordination.md) acknowledge immediately. Manual runs, tests, child runs, replay and recovery have no waiting caller. A step preview checks the proposed response and returns a `preview` receipt.

## Response options and limits

| Setting | Choices |
| --- | --- |
| **Response body** | **JSON** or **Plain text**. For text, choose **Plain text** or **CSV** under **Text format**. |
| `statusCode` | 200 to 599, with 200 as the default. For 204, 205 or 304, use empty plain text. |
| Body size | Up to 1 MiB in UTF-8, subject to the workflow's input limits. |
| `headers` | Up to 16 headers, with up to 1,024 printable ASCII characters per value. |

Supported mapped headers include `content-language`, `retry-after`, `x-request-id`, `x-correlation-id` and non-reserved custom `x-` names. Names are case-insensitive. Pertexo sets the content type and browser security headers. HTML, XML content types, binary files, streaming and the `Location` redirect header are unavailable.

## If a reply did not arrive

In **Triggers**, open **Manage** on the Webhook row and check **Recent deliveries** for the admission outcome and the response step's output for its reply status. A delivery can show acceptance even when the caller got a 202 before the step replied. Check run history for time spent queued or on earlier steps. If you intentionally need a longer process, let the caller use the run ID it gets in the 202 receipt.

## Next

- [Set up or test the webhook trigger](webhooks.md)
- [Coordinate business events](event-coordination.md)
- [Understand step failures](step-retries.md)
