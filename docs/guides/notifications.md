# Choose which notifications you receive

The Inbox shows work that needs your attention. Choose which workflows to follow
and when Pertexo should email you about new notices.

## Follow a workflow and get a digest

The digest needs a server with [email set up](../operations/system-mail.md).
Without it, **Daily digest** can't be chosen. Notices still appear in **Inbox**.

1. Open the workflow's **Settings**, then choose **Personal notifications…**.
2. Turn on **Follow this workflow** and choose **Save**. For example, follow
   Dispatch orders so you can see when a run for an order like PX-1042 fails.
3. Open workspace **Settings** → **Notifications**. Under **Your email**, set
   **Email frequency** to **Daily digest**. Enter `9` under **Daily hour
   (0–23)** and type `Europe/Paris` in **Time zone**.
4. Choose **Save choices**. Future eligible notices appear in **Inbox**, and the
   digest sends new changes on your chosen schedule.

Owners, admins and operators get workflow failure, auto-pause and capacity
notices by default. Owners and admins also see connection problems and
destinations that are failing to deliver shared alerts. Following a workflow
adds its notices for you within your existing access.

Approval notices follow the step's allowed decision makers. Open the approval
from the notice or from **Approvals** to decide. Comment mentions go to the
selected person while they can read the workflow. Input requests appear under
**Requests** in the Inbox.

## Email choices

| **Email frequency**       | What to expect                                                           |
| ------------------------- | ------------------------------------------------------------------------ |
| **Use workspace default** | Inherit the owner or admin's setting. It starts **Off**.                 |
| **Off**                   | Use the Inbox without personal notice email.                             |
| **Immediate**             | At most one message per workspace per person per UTC minute.             |
| **Hourly digest**         | Group new changes by UTC hour.                                           |
| **Daily digest**          | Group new changes at your selected local hour. The default is 09:00 UTC. |

**Mute its notices for me** hides personal notices and personal email for that
subject, including waiting approval notices on a muted workflow. The approval
task and shared alerts remain in effect. Use the same personal control on a
connection to mute its notices.

New settings apply to future changes. Digests contain safe names, notice types,
counts and links. Run data, credentials, approval instructions and comment text
stay in Pertexo. Each message shows up to 25 notices, with a link to the Inbox
for more.

## Shared email failure alerts

Owners and admins can open workspace **Settings** → **Alerts** and choose **Add
destination**. Under **Send alerts to**, choose **Email**. Choose a Resend or
SMTP connection under **Email connection**, enter a **Recipient email** and
choose **Add destination**. In the workflow's **Settings**, pick the
destination under **Failure alerts** and choose **Save destination**. Shared alerts use the workflow's
settings independently of anyone's personal Inbox choices.

### Failure alerts through this server

In **Alerts** → **Add destination**, choose **Send with this server's mail** and
select a member, then choose **Add destination**. The alert goes to that member's current verified account
address. This option uses the server's configured system mail and needs no
workflow connection.

A suspended or departed member stops receiving these alerts. Turning a
destination off or changing its recipient can invalidate mail already waiting to
send. Delivery means the mail provider accepted the message. If SMTP acceptance
was uncertain, Pertexo holds the mail for review to avoid sending a duplicate.

## Missing mail or unwanted notices

- If **Notifications** says email is unavailable, ask your operator to configure
  system mail. The Inbox remains available.
- If a digest is missing, check that your email is verified and the subject is
  unmuted. Enabling email sends future changes.
- To stop personal notice email, set **Email frequency** to **Off** or open the
  unsubscribe link from a notice email and choose **Turn off personal email**.
  Invitations, authentication mail, pending tasks and shared alerts continue. If
  an old unsubscribe link has expired, use **Notifications** in Pertexo.

## Mail operator requirements

Configure system mail for the API and worker using your Pertexo HTTPS origin.
For mail-client one-click unsubscribe, configure the relay to DKIM-sign both
`List-Unsubscribe` and `List-Unsubscribe-Post`. If you use your own reverse
proxy, redact the token on `/v1/notifications/unsubscribe/one-click` and the
redirect's `Location` header from access and error logs.
[System mail setup](../operations/system-mail.md)

## Next

- [Discuss workflows and mention teammates](collaboration.md)
- [See workspace usage and capacity](usage.md)
- [Send email from a workflow step](email.md)
