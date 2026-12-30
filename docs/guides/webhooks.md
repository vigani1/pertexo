# Receive webhooks

A Webhook trigger starts a workflow from an HTTP request. Use it when another service can send Pertexo an event.

## Receive an order

1. Add a **Webhook** trigger, connect your next step and select **Publish**.
2. Open **Triggers**, expand **Manage** on the Webhook row and choose **Create endpoint**. Copy the address and signing secret when Pertexo shows them.
3. Under **Manage**, expand **How to send events to this webhook**. Use its signing example to POST `{"orderId":"PX-1042","customer":"Sam"}` as JSON. Use the exact address shown. A single-server address looks like `https://app.example.com/hooks/<key>`.
4. The default reply is HTTP 202 with a run ID. Check **Recent deliveries** in **Triggers** and open the accepted run. With the default **Run input**, map `$.orderId` from the incoming data.

## Choose authentication

| Mode | What the sender needs |
| --- | --- |
| **Signed** (default) | Send a POST with the timestamp and signature from the example in **Triggers**. |
| **Secret URL** | Send a GET or POST to the private address. Anyone with the address can send events. |
| **Header secret** | Send a GET or POST with the generated secret as `Authorization: Bearer <secret>` or in your chosen header, such as `x-webhook-secret`. Copy the secret as shown. |

For **Signed**, use the example in **Triggers** to send `X-Pertexo-Timestamp` as Unix seconds and `X-Pertexo-Signature` as `v1=` followed by the lowercase hexadecimal HMAC-SHA256 of the timestamp, a dot and the exact body bytes. Decode the displayed base64url secret before signing. The timestamp must be within five minutes. Treat query fields and headers as unverified because the signature covers the body.

Use HTTPS and keep credentials out of source control, browser code and access logs. To replace a leaked address, choose **Regenerate address** under **Manage** and confirm. It takes effect immediately. **Rotate secret** gives the previous signing or header secret five minutes of overlap. Changing the mode or credential header in **Authentication…** replaces the address and secret. Changing only allowed origins keeps them.

## Choose what the run receives

| **Run input** | Value |
| --- | --- |
| **Data sent** (default) | The POST body or GET query fields. A POST without a body or content type gives `{}`. Repeated query or form fields become lists. |
| **Full request** | `{ method, body, query, headers }`. Header names are lowercase. Pertexo filters credentials, cookies, signature headers and proxy headers. |

Send JSON (`application/json` or a `+json` type), form data (`application/x-www-form-urlencoded`) or plain text in a UTF-8 POST body, up to 256 KiB. Inspect your own payload for secrets before sending it or saving it as a sample.

## Listen without starting a run

1. Select the trigger in the editor and open **Test**. Choose **Secret URL** under **Test authentication**, then select **Listen for test event**.
2. Send a sample to the temporary address. Set `PERTEXO_TEST_WEBHOOK_URL` to the displayed address for this example.

   ```sh
   curl --request POST "$PERTEXO_TEST_WEBHOOK_URL" \
     --header 'Content-Type: application/json' \
     --data '{"orderId":"PX-1042","customer":"Sam"}'
   ```

3. Look for HTTP 202 with `{"captured":true}`. Review **Received test data** and choose **Keep as pinned sample** if you want to use it with **Test workflow**.

The listener captures one authenticated request and lasts two minutes. An unpinned capture expires after ten minutes. The saved sample must fit within 256 KiB, including any request details you keep. Stop and listen again if you change the trigger setup or miss the window.

## Browser callers

For **Secret URL** and **Header secret**, add up to 20 entries under **Allowed browser origins**, one exact origin per line, such as `https://orders.example.com`. Omit paths, trailing slashes and wildcards. Send requests with `credentials: 'omit'`. Preflight checks support GET and POST with `Content-Type`, `Idempotency-Key` and the configured secret header. A browser origin controls which pages can call the endpoint from browser code. The endpoint credential still needs protection.

## Retries and problems

| What you see | What to check |
| --- | --- |
| HTTP 401 | Check the address and authentication. Publishing without the Webhook step makes its old address stop answering. Publishing that same step again can bring the address back. |
| HTTP 405 on GET | **Signed** uses POST. |
| HTTP 409 | A retry reused its key with a different method, body, media type or query string. Even a whitespace change in the body counts. |
| HTTP 429 or 503 | When the response carries `Retry-After`, wait that long before retrying. The default POST allowance is 600 attempts per endpoint per minute. |

To retry the same delivery, send the same `Idempotency-Key` each time. It accepts 1 to 128 visible ASCII characters, excluding commas. For 24 hours, an exact retry reuses the original result. Request headers do not enter the comparison. For deduplication across distinct deliveries, use [event coordination](event-coordination.md).

## Next

- [Return a response from the workflow](webhook-responses.md)
- [Reuse captured test data](pinned-samples.md)
- [Handle overlapping deliveries](concurrency.md)
