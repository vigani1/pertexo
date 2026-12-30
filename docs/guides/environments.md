# Promote a workflow to another workspace

Promote a published workflow version from development to production. Both
workspaces must be on the same Pertexo install.

## Promote a development workflow as a draft

1. In your development workspace, open **Settings** → **Promotion**. As the
   source owner, choose the production workspace under **Promotion target** and
   select **Save target**.
2. Under **Promote to** followed by the target name, check the box next to a
   published workflow and choose its version. For example, select version 3 of
   Dispatch orders after checking that it handled test order
   PX-1042 correctly.
3. Under **Target action**, select **Create drafts**, then choose **Review
   promotion**. Check the reviewed version and the target connections,
   variables, tables and called workflows.
4. Choose **Create target drafts** to apply the review. Open the linked target
   draft from the result. Test it with the target's configuration before
   publishing it there.

Choosing a target leaves workspace access as it was. You need edit access in
both workspaces to promote. You can also start from **Promote…** in a workflow's
published versions or from selected workflows in the workflow list.

## Choose when the changes should go live

| Target action        | Result                                                                                                                                                      |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Create drafts**    | Saves the promoted drafts for further testing or publishing. This is the default.                                                                           |
| **Publish**          | Publishes in the target immediately and can activate schedules. Available when target publishing approval is off.                                           |
| **Request approval** | Saves the drafts and sends the exact revisions for review. Available when target publishing approval is on. A different target owner or admin must approve. |

Version selection stays fixed when a newer source version is published. A later
promotion updates the corresponding target copy. If someone changed the target's
draft, name or publication directly, read the differences and choose **Replace
these target changes** only if you intend to overwrite them.

## Prepare target dependencies

| Source reference                     | What the target needs                                                                                                                              |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Connection                           | An active connection with the same name, provider and authentication type. Its credentials belong to the target.                                   |
| Variable                             | A matching variable name. Runs use the target value. The review flags dynamic variable access for you to inspect.                                  |
| Data table                           | A table with the same name, compatible columns and the required unique key. Pertexo matches columns by name and type and keeps the output aliases. |
| **Call workflow**                    | A published target counterpart of the exact called source version. Promote that child first and publish it before promoting the parent.            |
| Static reference to a workspace file | Replace it with a mapping that supplies the file during the run. Promotion blocks static workspace file references.                                |

Promotion copies workflow definitions. Secrets, table rows, run history, pinned
samples and saved inputs stay in their own workspaces. Target alerts,
concurrency, error workflow settings, webhook credentials and public form access
stay with the target. Newly published forms start as members-only.

## Limits and common problems

A review accepts up to 20 workflows and has a combined 2 MiB graph budget,
including target drafts and inspected child dependencies. If a batch is too
large, select fewer workflows and promote dependencies first.

If the target already has an unrelated workflow with the same name, rename one
and review again. If a reviewed draft, binding or setting changed, use **Review
again**. A batch applies together, so a blocked item prevents the entire batch
from applying. For an uncertain network result, choose **Retry same promotion**.

To roll back, restore an earlier retained target version into the draft and
publish it using the target's approval rules. The next promotion shows that
direct change in its review.

## Next

- [Workspace roles and membership](workspaces.md)
- [Set up publishing approval](audit.md#publishing-approval)
- [Manage target connections](connections.md)
