# Ask someone to approve or reject

An Approval step pauses a run so an eligible workspace member can approve or reject a request.

## Ask for approval on an order

1. Add **Approval** after the step that prepares the order. In **Setup**, set **Request title** to Approve order PX-1042.
2. Under **Who can decide**, choose who can act. To name a member such as Sam, use **Find a named member** and select them. Keep at least one role or named member.
3. Select **Add detail**, add an order ID or amount, and use **Insert data** to map its value. Link **Approved** to the next action and **Rejected** to the path for a rejected order.
4. Select **Publish** and have someone other than Sam start a run. Sam opens the request in **Inbox** or **Approvals**, adds a **Comment (optional)** and chooses **Approve** or **Reject**.
5. Open the run and check the Approval output. It contains the recorded decision and the run follows the selected link.

Sam's recorded decision could look like this.

```json
{
  "decision": "approved",
  "comment": "Stock verified",
  "decidedBy": "01900000-0000-7000-8000-000000000001",
  "decidedByName": "Sam",
  "decidedAt": "2026-10-20T09:15:00.000Z"
}
```

Use `decidedBy` for the member's stable ID and `decidedByName` for display. Older approvals can lack the name. An empty or omitted comment is recorded as `null`.

## Who can decide

Owners and admins are eligible by default. Choose roles, up to 50 named members, or both. Pertexo checks current membership, the audience and permission to read the run when someone decides. Selecting someone for an approval does not grant them access to the workflow or run history.

By default, the person who started the run cannot decide, including on a task reached through **Call workflow**. To allow an eligible starter to decide, select **Allow the person who started the run to decide**. An anonymous or automated start has no initiating member to exclude.

Details can include up to 20 fields within 8 KiB. Use text, numbers, booleans, null or **List of plain values** with up to 20 entries. These values are captured when the task opens and visible to authorized run readers. Include what the person needs to decide.

## How the Timed out path works

**Expires after** is 1 hour to 30 days, with a default of seven days. It counts from when the run reaches the step. Set **When nobody responds** to choose the outcome.

| Choice | What happens |
| --- | --- |
| **Fail the step** (default) | The step fails with `pending_task.expired`. Its failure link can handle the error. |
| **Continue on Timed out** | The step succeeds on the **Timed out** output. Link it, for example, to a message asking a manager to review the order. If there is no link, this path ends. |

The timeout output includes `timedOut: true`, `openedAt`, `expiredAt`, `audience` and any captured `details`. An expired or canceled task cannot accept a decision. To switch away from **Continue on Timed out**, remove the **Timed out** link first.

## If an approval is blocked

- If someone cannot see or answer a request, check their current role, run access and whether they started the run.
- If the decision response was lost, choose **Retry same decision**. Only one decision is recorded. A competing submission refreshes the saved result.
- A run waiting only on human decisions releases active capacity and pauses its execution budget. An absolute run deadline still applies. A decision may be recorded while the run waits for space to continue.
- Outstanding tasks count against the workspace allowance. If the step reports `pending_task.capacity_exceeded`, resolve or cancel outstanding requests to free space. A full replay opens a fresh task.

## Next

- [Collect answers during a run](forms.md#request-input-during-a-run)
- [Wait for a timer or service](callbacks.md)
- [Handle a step failure](step-retries.md)
