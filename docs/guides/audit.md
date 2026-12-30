# Audit workspace changes and approve publishing

The audit log shows who changed a workspace. Publishing approval adds a
second person's review before a workflow change goes live.

## Find an event

1. As a workspace owner or admin, open **Settings** → **Audit log**. Events
   appear newest first.
2. Use **Who did it** to search for a person and **What changed** to filter by the
   kind of item affected. Use **When it happened** to pick a local date range.
   For example, look for Sam's publication of Dispatch orders after fixing
   the PX-1042 route.
3. Open **Details** on the event to see its recorded time, action and event ID.
   Choose **Only this item** to follow changes to that resource, or **Only this
   kind of event** to find similar changes.
4. To keep a copy, choose **Export these events** when filtered, or **Export**
   for the full log. Your browser downloads a CSV.

The log records actions, identities, resources and selected details.
Credentials, variable values, table rows and run inputs and outputs stay
private. A person's displayed name can change after an event. Older actions
appear only if Pertexo recorded them at the time.

## Publishing approval

As an owner or admin, open **Governance settings** on the audit page, then find
**Publishing approval**. Select **Require approval to publish** and choose
**Save publishing policy**. Make sure a second active owner or admin can review.
The setting starts off.

1. In the workflow editor, choose **Request review**. Describe the change in
   **Note for the reviewer**. For example, write “Route PX-1042 and other
   express orders to the east warehouse.” Choose **Request review** in the
   dialog. Pertexo saves and validates the draft before requesting review.
2. A different owner or admin opens their **Inbox** and chooses **Review publication** on the notice.
   Compare the saved draft with the live version.
3. Choose **Approve and publish** to publish that revision, or **Reject** to
   leave the live version in place. A later edit makes the request stale, so the
   author must request review again.

The approval rule applies to owners, admins and builders, including publishing
through the API and CLI. Restoring a version changes the draft and still
requires approval before publishing it. Turning the policy off invalidates
pending requests.

## Retention and limits

Under **Governance settings** → **Audit retention**, set **Keep audit events
(days)** and choose **Save retention**. Lowering it permanently removes older events during the next retention
pass. Raising it keeps future events longer. Run details have their own
retention rules.

| Item                         | Limit                                                                                                                        |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Audit retention              | 30 to 2,555 days. The default is 365 days.                                                                                   |
| CSV export                   | Up to 100,000 matching events, one export per workspace and two per API instance. Audit and table exports share these slots. |
| Pending publication requests | Up to 100 per workspace. Requests expire after seven days.                                                                   |
| Review notes and comments    | Up to 1,000 characters of plain text. Finished review content stays for 30 days.                                             |

If an export is too large, narrow your dates. If another export is running, wait
for it to finish. An export times out after five minutes, or after 60 seconds
without download progress. Losing access can interrupt a transfer.

If a review can no longer be approved, check whether the draft changed, the
request expired or the requester lost the required access. Open the current
draft and request a fresh review when it is ready.

## Next

- [Workspace roles and membership](workspaces.md)
- [Move a reviewed version to another workspace](environments.md)
- [Choose how you receive Inbox notices](notifications.md)
