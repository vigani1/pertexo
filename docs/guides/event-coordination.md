# Group trigger events by a business key

Event coordination groups webhook and form submissions by a business key, such as an order ID, so related events can start fewer runs.

## Accept one event per order

1. Select a **Webhook** or **Form** trigger and open **Setup**. Expand **Event coordination**.
2. Set **Policy** to **Deduplicate**. Under **Event key**, choose **Run input** and enter `$.orderId` for a webhook using **Data sent**, or `$.values.orderId` for a form.
3. Set **Window (seconds)** to 86400 to accept at most one event per order per day, then select **Publish**.
4. Send two distinct events for order PX-1042. The first can start a run. The second is skipped without starting one. For webhooks, open **Manage** on the Webhook row in **Triggers** and check **Recent deliveries**. For forms, open **Coordinated form events** in the Form step's **Setup**.

## Pick a policy

| **Policy** | Behavior | Settings |
| --- | --- | --- |
| **Off** (default) | Every event reaches normal admission. | None |
| **Deduplicate** | Admit the first event for a key. Later matches skip without extending its window. | 1 second to 7 days, default 24 hours |
| **Debounce** | Wait for a quiet period, then use the latest complete input for that key. | **Quiet time (seconds)** from 1 to 3,600, default 5 |
| **Throttle** | Limit the number of runs admitted for a key in a fixed window. | 1 to 1,000 **Runs per window**, with a **Window (seconds)** of 1 second to 24 hours. Default 1 run per minute. |

For example, debounce edits to the same record for 10 seconds to process its latest state. To admit up to five events per customer each minute, set **Runs per window** to 5 and **Window (seconds)** to 60. Under **Extra events**, choose **Skip** or **Delay in arrival order**. A fixed window can allow runs close together on either side of its boundary.

Use **Expression** to compute a key. For a webhook using **Data sent**, `$lowercase(runInput.customerId)` turns a text ID such as `SAM-42` into `sam-42`. It reads event input only. Keys are case-sensitive text up to 512 UTF-8 bytes, finite numbers or true/false. The number `42` and the text `"42"` are different. A missing, empty or invalid key produces a **Not started** entry.

## Read receipts and history

A pending webhook event gets HTTP 202 with `coordinated: true`, an `eventId` and `status: "pending"`. The workflow may start later. The caller gets this receipt even when the trigger normally waits for a workflow response. A pending, duplicate or refused form submission shows its status in place of the ordinary thank-you message or redirect.

History shows **Pending**, **Started**, **Replaced**, **Skipped** or **Not started**. Use it to find the due time, reason or run link. It keeps metadata for 90 days. Public form receipts omit run details. **Usage** counts coordinated events separately from runs.

A webhook retry with the same `Idempotency-Key` reuses its original delivery result before coordination evaluates the event again. Give separate events separate keys, even if they carry identical data.

## Limits and problems

| Limit | Value |
| --- | --- |
| Active key windows per workspace | 10,000 |
| Pending events per workspace | 1,000, sharing 64 MiB of input |
| Pending event lifetime | Up to 24 hours |
| Wait for a full run queue at release | Up to 15 minutes, within the pending lifetime |

If coordination capacity is full, a webhook returns HTTP 429 with `Retry-After`. A refused replacement leaves the previous pending input in place. If a pending event is **Not started**, check whether the workflow was paused, the webhook disabled or a different version published while it was waiting. The workflow's concurrency setting applies when a run would be admitted.

Key windows are separate for each trigger. The same policy can keep its windows across publication. Changing policy settings starts new windows. Manual runs and workflow tests do not use trigger coordination.

## Next

- [Receive and retry webhooks](webhooks.md)
- [Collect responses with forms](forms.md)
- [Control overlapping runs](concurrency.md)
