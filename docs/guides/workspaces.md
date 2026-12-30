# Workspaces and team access

A workspace keeps a team's workflows, runs and connections together. Use
separate workspaces for separate teams or for development and production.

## Create a workspace and invite someone

1. Open **All workspaces** from the workspace switcher and choose **New
   workspace**. Enter a **Workspace name**, such as Cedar Dispatch, and choose
   **Create workspace**. If this is your first workspace, the form opens
   directly after sign-in.
2. The new workspace opens automatically. Open **Team** and select **Invite
   people**. If the workspace was created but could not open, choose **Open
   workspace** to try opening it again.
3. Enter `sam@example.com` under **Email addresses**, set **Role** to
   **Operator** and choose **Send invitation**. Use **Invitations** to check its
   status.
4. Have Sam open the invitation and sign in with the invited email address.
   After choosing **Accept and open workspace**, Sam can open Cedar Dispatch
   and appears under **Members**.

Sam can start or replay the order dispatch workflow if order PX-1042 needs
attention. A builder can change its steps and publish the next version. Access
to Cedar Dispatch gives Sam no access to your development workspace.

## What each role can do

[Folder and connection sharing](sharing.md) can narrow these permissions. A
workflow may also require [publishing approval](audit.md#publishing-approval).

| Action | Owner | Admin | Builder | Operator | Viewer |
| --- | --- | --- | --- | --- | --- |
| Open the workspace and read accessible workflows, runs and run data, files and connection details | Yes | Yes | Yes | Yes | Yes |
| Comment on readable workflows | Yes | Yes | Yes | Yes | Yes |
| Start runs, invoke workflows through MCP, use connections and upload files | Yes | Yes | Yes | Yes |  |
| Create, edit, test, publish, archive and restore workflows | Yes | Yes | Yes |  |  |
| Read and export workspace data tables | Yes | Yes | Yes | Yes | Yes |
| Create or change tables and edit their rows | Yes | Yes | Yes |  |  |
| Set workspace data table limits | Yes | Yes |  |  |  |
| Cancel or replay runs, or retry from an eligible failed step | Yes | Yes |  | Yes |  |
| Receive operational notices by default | Yes | Yes |  | Yes |  |
| Manage connections and workspace variables | Yes | Yes |  |  |  |
| Set the default notification email schedule | Yes | Yes |  |  |  |
| Read and export audit events | Yes | Yes |  |  |  |
| Set audit retention and manage publishing approval | Yes | Yes |  |  |  |
| Read the team roster | Yes | Yes |  |  |  |
| Invite people, change active members' roles, suspend, reactivate or remove members | Admins, builders, operators and viewers | Builders, operators and viewers |  |  |  |
| Rename, delete, restore or reactivate the workspace, or transfer ownership | Yes |  |  |  |  |
| Leave the workspace |  | Yes | Yes | Yes | Yes |

## Change or remove access

Open **Team** and find the person under **Members**. Use the role picker to
change an active member's role, or open the row menu.

| Choose                                            | What happens                                                                                                  |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **Suspend…**, then **Suspend member**             | The person loses access and stays on the team with their role. **Reactivate…** restores access.               |
| **Remove from workspace**, then **Remove member** | The person loses access and their named sharing grants are cleared. Invite them again if they need to return. |
| **Make owner…**, then **Make owner**              | The selected active member becomes the sole owner. You become an admin. Both of you sign in again.            |

Ownership transfer requires a sign-in from the last five minutes. The owner must
transfer ownership before using **Leave workspace** in **Settings** →
**General**. If the directory manages a membership, update its access through
the directory.

Invitations expire after seven days. You can enter up to 20 addresses at a time,
all with the same starting role. If an invitation goes missing, check
**Invitations** for the delivery status. Use **Send a new link** when available.
If delivery is unconfirmed, revoke the invitation before creating a new one.
If sending is unavailable, ask your Pertexo operator to set up invitation mail.

## Archive a workflow or delete a workspace

To stop new runs for one workflow and keep its history, open its **Settings**
and choose **Archive workflow**.

To retire the whole workspace, an owner opens **Settings** → **General**, finds
**Hard to undo**, and selects **Delete workspace**. Type the workspace name,
complete **Reason (required)**, then confirm **Delete workspace**. Access and
triggers stop when the request succeeds.

The owner has 30 days to choose **Restore workspace** before permanent deletion.
It returns suspended. Choose **Reactivate workspace** when people should be able
to edit and start runs again. Turn triggers back on and reconnect integrations
as needed. Revoked API tokens stay revoked.

## Next

- [Share folders and connections](sharing.md)
- [Set up organization sign-in](single-sign-on.md)
- [Use separate development and production workspaces](environments.md)
