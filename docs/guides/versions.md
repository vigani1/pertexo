# Go back to an earlier version

Every publish keeps a version you can open, compare and bring back. Use this when
a change made a workflow worse, or when you want to know what changed.

## Bring an old version back

1. Open the workflow and choose **Versions**. The live version is marked
   **Live**.
2. Select the version that worked, for example **v2**. **What changed** lists the
   differences from the version before it. Choose **Compare with live** to see
   what differs from the version running now.
3. Choose **Restore to draft** and confirm. Your draft now holds v2. If the draft
   had unpublished changes, Pertexo saves them as a separate disabled copy in the
   same folder.
4. Open **Build**, check it, and publish. That creates a new version with v2's
   steps.

Restoring changes only the draft. The live version keeps running until you
publish, and published versions never change.

## What else you can do with a version

Open the **…** menu beside **Restore to draft**. The actions name the version you
selected, such as v2:

- **Preview** shows it without touching the draft.
- **Duplicate v2** starts a new workflow from it.
- **Export v2** downloads it as a file. See [Templates and copies](templates.md).
- **Promote v2…** sends it to another workspace. See [Environments](environments.md).

What you see depends on your role. Restoring needs a role that can edit workflows.

## Archive a workflow

Archive a workflow you no longer need. In **Workflows**, open its row menu and
choose **Archive…**.

- New runs stop, and its webhooks and schedules pause.
- Runs already in progress finish normally.
- Its versions, draft and run history are kept.

If another published workflow calls it, Pertexo names that workflow first: its
new calls will fail while this one is archived.

To bring it back, filter the list by **Archived** and choose **Restore…**. Its
webhooks and schedules switch back on. Schedules you turned off stay off.

## Next

- [Test a workflow before publishing](testing.md)
- [Ask for approval before publishing](audit.md#publishing-approval)
- [Organize your workflows](organize-workflows.md)
