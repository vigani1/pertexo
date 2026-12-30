# Send a Slack message

Send a message to Slack when a workflow has something to report, such as an order ready to ship.

## Post a test message

1. In [Slack’s app dashboard](https://api.slack.com/apps), create an app for
   your Slack workspace. Under **OAuth & Permissions**, add `chat:write` under
   **Bot Token Scopes**. Install the app to the workspace and copy the
   **Bot User OAuth Token**. It starts with `xoxb-`.
2. Open the target channel in Slack and invite the app’s bot, for example with
   `/invite @Pertexo Orders` if that is your bot’s name. Copy the channel ID
   from the channel details.
3. As a workspace owner or admin, open **Connections**, select **Add
   connection**, then **Slack**.
   Paste the token in **Slack bot token**, select **Continue**, and give the
   connection a name such as `Warehouse Slack`. Select **Save and test** and
   check that the token passes.
4. Add **Send Slack message** to your workflow. In **Setup**, select
   `Warehouse Slack` as the **Slack connection** and enter the **Channel ID**.
   In **Inputs**, use **Add input** to set `text` to `Order PX-1042 for Sam is ready to ship.`
5. Open **Test**, tick **I understand this test runs for real** and choose
   **Run test**. Look for
   the message in Slack. The step output includes `channelId` and `messageTs`,
   the Slack timestamp that identifies the message.

## Choose the bot scopes

| What you want | Bot scope |
| --- | --- |
| Post in a channel the bot has joined | `chat:write` |
| Show the name beside a public channel ID in Pertexo | `channels:read` |
| Show the name beside a private channel ID in Pertexo | `groups:read` |

The read scopes are optional. Pertexo sends to the channel ID even if it
cannot look up the name. The basic setup uses `chat:write` and channel
membership, so it needs no `chat:write.public`. If you add scopes in Slack
after installing the app, reinstall it so the workspace grants them.
Replace the credential in Pertexo if Slack gives you a different token.

A connection test checks Slack authentication. Posting a test message also
checks the scope and access to the specific channel.

## Limits and problems

Message text must fit 4,000 characters and 16 KiB of UTF-8. The step sends text
with link and media previews disabled.

| What happened | What to do |
| --- | --- |
| Slack rejected the token | Check that you used the installed app’s bot token. Open the connection and use **Replace credential** or **Reconnect**. |
| `missing_scope` when posting | Add `chat:write` under **Bot Token Scopes** and reinstall the app. |
| `not_in_channel` or `channel_not_found` | Check the copied ID and invite the bot to the channel. Confirm that the bot belongs to the right Slack workspace. |
| `is_archived` | Choose an active channel or unarchive it. |
| Only the ID is shown | Check the read scope for that channel type if you want to see its name. |
| Slack asks you to slow down | Pertexo can retry a definite rate-limit response under the step’s retry settings. |
| **Outcome unknown** | Look in the channel for the message before retrying. Slack may have accepted it before the connection dropped. |

## Next

- [Set up and share connections](connections.md)
- [Choose when a step retries](step-retries.md)
- [Send failure alerts](notifications.md)
