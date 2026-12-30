# Share folders and connections

Folder sharing controls who can open workflows. Connection sharing controls
who can use the saved credentials those workflows need.

## Share a folder

1. As an owner or admin, open **Workflows** and find the folder. Open its row
   menu and choose **Share…**, or open the folder and select **Share** there.
2. Choose **Only people you choose**. Add Sam and select **Can view**. Add the
   directory group Dispatch builders and select **Can edit** if your workspace
   has that group.
3. Choose **Save**. The folder shows a lock. Sam can open its workflows and
   inspect runs, provided any restricted parent folder also grants access.

| Folder choice                                 | What it allows                                                                                                                  |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **Everyone in this workspace**                | Access according to workspace roles and any restrictions inherited from parent folders. This is the default.                    |
| **Can view**                                  | Open a workflow and its versions, runs, tests, samples and discussions. Run actions follow the workspace role.                  |
| **Can edit**                                  | View access plus authoring and publishing if the workspace role allows them. A workspace viewer still opens a view-only editor. |
| **Only people you choose** with an empty list | Only owners and admins can open the folder and its workflows.                                                                   |

At each restricted folder, Pertexo uses your strongest matching grant, whether
it comes from your name or a group. Every restricted parent must also give you
access. The weakest permission across those folders applies. Owners and admins
can open every folder.

For example, Sam is an Operator. With **Can view** on Orders, Sam can start and
replay the workflow that dispatched PX-1042. Granting Sam **Can edit** there
still leaves authoring to a Builder, Admin or Owner.

## Share a connection

1. As an owner or admin, open **Connections**, select a connection that
   hasn't been revoked and choose **Share**.
2. Choose **Only people you choose**, add the members who need it, and choose
   **Save**.
3. A lock marks the connection. People with access can use it to configure
   steps, test and publish as their workspace role allows. Owners, admins and
   the active creator keep access, subject to their role.

Connection grants are for individual members. The picker excludes viewers.
Shared credentials stay private. Previously published workflows keep their
bindings after a sharing change. To stop an existing binding from using the
credential, revoke the credential itself.

## Limits and common problems

| If you see this                         | What to check                                                                                                                         |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| A person cannot open a folder           | Check their membership and every restricted parent. Suspended members can use their grants again after reactivation.                  |
| A move opens **Review audience change** | An owner or admin must review and acknowledge the change. If the folder tree changes during review, review again.                     |
| **Save** reports newer sharing settings | Use **Reload** to see current access before saving. If the result is uncertain and you see **Try again**, it resends the same change. |
| A draft shows an unavailable connection | Get access to it or replace it before testing or publishing. An unchanged binding can stay in the draft.                              |

Each folder or connection accepts up to 100 grants. Removing a person clears
their named grants. Deleting a directory group or unlinking the directory clears
the affected folder grants. Workflow exports, duplication and promotion leave
grants behind. Sharing and audience changes appear in the audit log.

## Next

- [Workspace roles and membership](workspaces.md)
- [Connect external services](connections.md)
- [Move a workflow between environments](environments.md)
