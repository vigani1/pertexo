# Wait for a timer or a callback

A Wait step pauses a run for a fixed time or until another service calls back, for example when a shipping label is ready.

## Wait before continuing

1. Add **Wait** after the step that starts the clock. In **Setup**, set **Wait until** to **A duration has passed**.
2. Enter a duration in **Wait for**, such as 10 minutes, and link the next step.
3. Select **Publish** and start a run. When it reaches **Wait**, it pauses until the timer is due and capacity is available. In **Test workflow**, duration waits complete immediately.

## Wait for a service to call back

1. Add **Wait** after the step that contacts the service. In **Setup**, set **Wait until** to **Called back**.
2. Set **Give up after**, for example 30 minutes. This timer starts when the run reaches **Wait**. Link the next step, and add an **On failure** link if the workflow should handle a timeout.
3. In your earlier sending step, open **Inputs** and choose **Insert data**. Select the Wait step's **Callback URL**. With header or signed authentication, also send the **Authentication secret** to the receiving service securely.
4. Select **Publish** and start a run. For example, an **HTTP request** can send the warehouse a callback URL when it requests a shipping label for order PX-1042. Have the warehouse send a POST with `{"status":"ready","orderId":"PX-1042"}` to that URL as JSON.
5. Check for HTTP 202 with `{"accepted":true}`. Once the run reaches **Wait** and can continue, the step output has the posted JSON under `body`. Allowed request headers are under `headers`.

Pertexo prepares the URL before the sending step uses it. A fast reply can arrive before the Wait opens, and the following steps still wait for the run to reach it.

## Choose callback authentication

| **Callback authentication** | What the service sends |
| --- | --- |
| **Secret URL** (default) | A POST to the private address. Anyone who has it can reply. |
| **Header secret** | The generated secret as `Authorization: Bearer <secret>` or in the configured **Secret header name**. |
| **Signed (HMAC)** | The timestamp and signature described in [webhook authentication](webhooks.md#choose-authentication), using the generated callback secret. |

The picker offers later callback steps at the same workflow level or in the same **For each** body. Put a callback reference directly where the sending step needs it, including in a literal object or array. Pertexo generates the credential at runtime. It cannot be concatenated, passed through a **Code** step or returned as a workflow result. Keep it private on the receiving service too.

## Limits and problems

| Limit or result | What it means |
| --- | --- |
| Duration or callback timeout | 1 second to 30 days. An absolute run deadline can still end the run first. |
| Callback request | POST with JSON, plain text or form data, up to 256 KiB and subject to stored data limits. |
| HTTP 409 | A response was already submitted and the task has yet to consume it. |
| HTTP 410 | The callback is closed, for example because it expired, was consumed or the run was canceled. |
| HTTP 401 | Check the URL and authentication. |
| No callback URL in a test | Use **Test workflow** with an unpinned Wait and sending step. **Test step** does not issue callback credentials. |

Retries reuse the callback for that run and step invocation. Replay generates a new one. Callback waiting can release active capacity and pause the execution budget. A timed **Wait** keeps counting towards the deadline. If callbacks are unavailable on a self-hosted instance, check that API and worker use the same callback keys and public origin. Keep old key versions configured during rotation until any live callbacks using those versions are closed. See [Manage encryption keys](../operations/encryption-keys.md).

## Next

- [Set up webhook authentication](webhooks.md)
- [Ask a person for input during a run](forms.md#request-input-during-a-run)
- [Understand capacity while a run waits](concurrency.md)
