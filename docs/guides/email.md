# Send email from a workflow

Send email delivers a plain-text message through Resend or an SMTP relay. You can attach files created or received by earlier steps.

## Send a test message

1. As a workspace owner or admin, open **Connections** and select **Add
   connection**. Choose **Email · Resend** and enter **Resend API key** and
   **From address**, using a sender Resend allows. For your own relay,
   choose **Email (SMTP)** and use the settings below.
2. Select **Continue**, enter a **Connection name** such as `Warehouse mail`,
   and select **Save and test**. For Resend, tick **Send a real test email** and
   select **Send test email**. For SMTP, check the result of the automatic
   login test.
3. Add **Send email** to your workflow and select `Warehouse mail` in **Setup**.
   Open **Inputs**. Use **Add input** to set `toEmail` to a mailbox you control,
   `subject` to `Order PX-1042 is ready`, and `text` to
   `Hi Sam, your order is ready for pickup.`
4. Open **Test**, tick **I understand this test runs for real** and choose
   **Run test**.
   Look for a successful output with `emailId`, then check the
   test mailbox. The step’s success means the mail service accepted the
   message. Delivery to the inbox can happen later or fail at the mail service.

## Set up SMTP

In the SMTP form, enter **SMTP host**, **Port**, **Username**, **Password** and
**From address**. **From name (optional)** adds a display name to that address.

| **Security** | When to use it |
| --- | --- |
| **STARTTLS required** | The relay starts in plain SMTP and upgrades to TLS before authentication. This is the default, commonly on port 587. |
| **Implicit TLS** | The relay starts with TLS, commonly on port 465. |
| **None** | Only for a trusted relay where the operator enabled plaintext SMTP. Credentials and messages travel unencrypted. |

A private relay also needs the operator’s outbound-network allowlist.
The connection test checks connectivity, TLS when enabled, and
authentication. It quits without sending a message. Run **Send email** to
confirm that the relay accepts your sender and recipient.

The SMTP `emailId` identifies the send attempt in Pertexo. For Resend,
`emailId` comes from the service.

## Attach files and check limits

Use **Attachments** in **Inputs** to map a stored file from an earlier step,
such as a PDF packing slip for PX-1042. See
[Attach files to an email](files.md#attach-files-to-an-email).

| Input | Pertexo limit |
| --- | --- |
| `toEmail` | One email address |
| `subject` | 200 characters, without line breaks |
| `text` | 50,000 characters |
| **Attachments** | 10 files, up to 6 MiB combined before encoding, subject to the encoded size limit |

The mail service can apply its own size and sender restrictions.

## When mail is refused or missing

- If SMTP reports a connection or TLS problem, check the relay host, port,
  **Security** setting and network allowlist. If it reports an authentication
  problem, check the **Username** and **Password**.
- If the service refuses the sender, check **From address** and the service’s
  sending policy. If the step succeeded but mail is missing, check the
  recipient address, spam folder and delivery records at the service.
- Resend gets the same repeat-detection key on automatic retries of a send.
  SMTP can retry only when it is clear that the server did not accept the
  message. If SMTP shows **Outcome unknown**, check the relay’s records before
  retrying or replaying the run.

For shared failure alerts, you can also choose **Send with this server’s mail**
in **Alerts** and select a current workspace member. Pertexo sends to that
member’s verified account address. See [failure alert mail](notifications.md).

## Next

- [Create and test connections](connections.md)
- [Attach files to an email](files.md#attach-files-to-an-email)
- [Handle retries and unknown outcomes](step-retries.md)
