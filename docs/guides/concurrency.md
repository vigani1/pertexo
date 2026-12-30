# Control how many runs overlap

A concurrency limit controls how many runs of one workflow can overlap, for example when orders must be processed one at a time.

## Run one order at a time

1. Open the workflow's **Settings** and find **Runs at once**. You need edit access to the workflow.
2. Set **Limit** to 1. Under **When the limit is reached**, choose **Queue**.
3. Select **Save concurrency limit**. The setting applies across all published versions without publishing again.
4. Send two separate orders, such as PX-1042 and PX-1043. While the first run is working, the second waits for its turn. Open the run history to see which one is queued.

| Choice | What happens when the workflow is full |
| --- | --- |
| **Queue** (default) | Accepted runs wait in arrival order. Runs can finish or make external changes in a different order when the limit allows overlap. |
| **Skip** | Most extra trigger events start no run. What the sender sees depends on the trigger. |
| Empty **Limit** | The workflow uses the workspace's limits. **Skip** has no effect without a workflow limit. |

Enter a whole number up to the workspace's active-run allowance. Workspace queue and execution limits apply in addition to this setting. Lowering a limit leaves existing active runs and reserved starts in place.

## What Skip does

| Start method | Result at the limit |
| --- | --- |
| Webhook | HTTP 202 with `{"skipped":true,"reason":"concurrency_limit"}`, even when the caller usually waits for a workflow reply. Retrying with the same `Idempotency-Key` keeps that result for 24 hours. |
| Schedule | The occurrence is recorded as skipped and the schedule advances. |
| Form | The form says **This workflow is busy. Try again shortly.** Values stay on screen, and **Send response** makes a fresh attempt. |
| HTTP Polling or Database Row | Pertexo checks again later. The item must still be visible to the trigger. |
| Manual start, API, replay or recovery | The start is refused with HTTP 409 and `workflow.already_running`. |
| Error workflow | The original failed run records the refusal. |
| Call workflow or draft test | The start uses the queue and is exempt from the workflow limit. |

Under **Skip**, queued runs count along with active runs, so a burst can fill the limit before a worker has begun the first run. Check the concurrency history for recent skips and **Usage** for skip counts. A skipped event is counted separately from runs.

## When a waiting run holds a place

A timed **Wait** keeps its place in the workflow's limit. If the timer is all the run is waiting for, it can give up its workspace execution slot and take one back when ready, so other workflows can run. A run waiting on a timing step inside a workflow call keeps the shared slot.

When only approvals, requested input or callbacks are pending, the run can give up its place in the workflow limit and its workspace execution slot. It must regain capacity before it continues. A decision or callback can already be recorded while the workspace is busy.

## Next

- [Understand workspace limits and usage](usage.md)
- [Set a schedule](schedules.md)
- [Group events by business key](event-coordination.md)
