# Start a run or collect answers with a form

A Form trigger starts a run from someone's answers. Request input collects answers from a workspace member during a run.

## Collect an order request

1. Add **Form** as the workflow's only trigger. Select it and open **Setup**.
2. Set **Request title** to Order request. In the default Message field, set
   **Label** to Order ID, **Data name** to `orderId` and **Type** to **Short
   text**. Choose **Add field** and add an Amount field with **Data name**
   `amount` and **Type** set to **Number**.
3. Connect the next step and select **Publish**. In **Triggers**, choose **Open
   form** on the Form row. Enter order PX-1042 and an amount, then choose **Send
   response**.
4. Look for **Thanks for your response.** If you have permission to read the run, choose **Open run** to see what it received. Map `$.values.orderId` from the Form step output when a later step needs the order ID.

The server adds the submitter and time. For example, a public form response has this shape:

```json
{
  "values": { "orderId": "PX-1042", "amount": 0 },
  "submittedBy": null,
  "submittedAt": "2026-10-20T09:00:00.000Z"
}
```

Workspace members who can read the workflow, including viewers, can submit its member form. Viewing the run still requires the usual run permissions. A new publication can make an open form stale. Reload before submitting and check your unsent answers against the new questions.

## Set up fields and receipts

| Option | Behavior |
| --- | --- |
| Text, email, number, true/false and date | Optional blank values are omitted. Zero and false are valid values. Use **Must be ticked to send** for an agreement box. |
| One or multiple choices | Enter 1 to 50 unique options. For **Choose multiple**, set **Minimum selections** or **Maximum selections** if needed. The answer is a list. |
| **Data name** | Use a unique name of up to 64 characters. Start with an ASCII letter and use ASCII letters, digits or underscores for the rest. Steps use this name to read answers. |
| **Thank-you message** | Up to 1,000 characters of plain text. The receipt confirms acceptance, so the run may still be waiting or processing. |
| **Redirect after submission (optional)** | Use a fixed HTTPS address, such as `https://orders.example.com/thanks`. The redirect carries no submitted values or run ID. |

Forms support up to 20 fields. Field definitions fit in 10 KiB and response values in 64 KiB. Fields use plain text without HTML or conditional visibility. To start a Form workflow with new answers, submit the form. Replay uses the original answers and version.

## File questions

Add a field of type **File** and choose its **Accepts** groups, **Files per response** and **Largest file**. A question can take 1 to 5 files, with a per-file limit from 1 to 10 MiB. The default is 5 MiB. Files upload before the response is sent. Pertexo checks the file type and size, and uploads count against workspace storage.

Even one attachment comes through as a list. For a field named `orders`, map `$.values.orders[0].file` to read the first attachment. In the data picker for [Read file](files.md), choose **first file from** the question. To attach the list in **Send email**, look for **all files from**. Filenames travel with their file references.

> [!NOTE]
> Public uploaders can submit files. Download links require membership and access to the run. Treat attachments as untrusted files.

## Share a public form

Open the published Form step's **Setup** and choose **Enable public link**. Copy the link or use its QR code. Anyone holding the link can send a response. Public receipts show no run link and the run's `submittedBy` is null.

With connection encryption configured, editors can return to copy saved links that have an encrypted copy. Save a link when it is shown if your server lacks connection encryption. **Regenerate link** replaces the old address immediately. **Turn public access off** revokes it. Removing or replacing the published Form trigger also revokes its link.

## Request input during a run

1. Add **Request input** where the workflow needs an answer. In **Setup**, set **Request title**, add fields, and under **Who can respond**, choose the roles or named members who can respond. Owners and admins are eligible by default. The starter can respond if eligible.
2. Use **Add detail** to show context, such as the order ID. Use **Add prefill** to suggest editable answers. Prefills must use the field's type and configured options. A person must upload any files themselves.
3. Publish and start a run. When it reaches the step, an eligible member can open it from **Inbox** or **Requests** and answer. The first accepted response lets the run continue with `values`, `submittedBy` and `submittedAt` on the step's output.

Details and prefills are captured when the request opens. Requests require a signed-in eligible workspace member and run access. **Expires after** defaults to seven days. Under **When nobody responds**, choose **Fail the step** or **Continue on Timed out**. The latter follows its own output, with the captured details and prefills available. See [how the timed-out path works](approvals.md#how-the-timed-out-path-works).

## If submission gets stuck

- **This workflow is busy. Try again shortly.** Your answers stay in place. Try again after there is room.
- If the result is uncertain, use **Retry same response** when offered to keep the original submission.
- If a file cannot finish after a public link change, open the current link and upload again.
- If coordination is enabled, review **Coordinated form events** when a submission stays pending or is skipped.

## Next

- [Ask someone to approve or reject](approvals.md)
- [Work with files](files.md)
- [Group form submissions by a key](event-coordination.md)
