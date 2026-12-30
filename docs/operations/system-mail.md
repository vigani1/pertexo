# System mail

Pertexo uses system mail for account verification, password resets and
workspace invitations. Set it up before creating your first account.

## System mail: Resend or SMTP

Pertexo sends verification, password reset, email-change confirmation and
workspace invitation mail through its worker. `SYSTEM_MAIL_TRANSPORT` defaults
to `resend`: configure `AUTH_MAIL_EMAIL_API_KEY` and `INVITATION_EMAIL_API_KEY`
with your verified provider key. Existing configurations remain valid.

For an existing SMTP submission server, set:

```dotenv
SYSTEM_MAIL_TRANSPORT=smtp
SYSTEM_MAIL_SMTP_HOST=smtp.example.com
SYSTEM_MAIL_SMTP_PORT=587
SYSTEM_MAIL_SMTP_TLS=starttls
SYSTEM_MAIL_SMTP_USER=your-provider-username
SYSTEM_MAIL_SMTP_PASSWORD=your-provider-password
```

Omit both Resend API keys in SMTP mode. Keep `AUTH_MAIL_FROM`,
`INVITATION_EMAIL_FROM` and all generated encryption keys. The single-server
Compose file sets `AUTH_MAIL_MODE=durable`. Use `implicit` for TLS from the
start (default port 465). In `starttls` mode, the connection must upgrade to
TLS. Both modes verify the server certificate.
Staging and production refuse plaintext. Username and password must be supplied
together; omit both only for a TLS relay you control that authorizes this server.
The generator does not create SMTP credentials; your provider issues them.

Keep the environment outside the checkout, mode 600, with a separate password
manager recovery copy. Preparation validates settings before stopping the
release and copies selected mail credentials only to the worker's private
configuration. SMTP settings do not go to API, migration or ops. Configuration
validation does not connect to the relay or prove its credentials. Deploy and
then request a verification or reset link for your own account; verify receipt
and invitation delivery before allowing real users. You configure the
provider's sending-domain verification, SPF, DKIM and DMARC records and any
host outbound-network rules. Portability does not mean running your own mail
server or guaranteeing deliverability.

A submitted status means the relay accepted the message, not that a mailbox
received it. Explicit temporary SMTP rejection can retry the same immutable
command; permanent rejection records failure. If the final acknowledgement is
lost, or a worker crashes while a dispatch is unresolved, SMTP cannot promise
deduplication. Pertexo leaves account mail `reconciliation_required` and
invitation attempts `unknown`; it never blindly resends them. A person can
request another account link. An unconfirmed invitation shows “Delivery
unconfirmed” and cannot resend its uncertain attempt. The workspace owner can
revoke that invitation, invalidating its link, then create a new invitation to
send another link. Do not clear unknown records to enable a blind resend;
[operator commands](operator-commands.md) cover run attempts, not mail.

To change transport, stop workers and establish outcomes for all unresolved
commands before changing the private environment and deploying. This includes
Resend retry rows: a scheduled retry can follow a lost acknowledgement, not just
a definite rejection. Retryable rows can use the replacement transport only
after definite nonacceptance. Keep the sender
addresses authorized at the new provider. Do not switch an unresolved Resend
command to SMTP and assume its Message-ID prevents duplicate delivery. Restores
remain fenced and stopped; supply mail credentials separately from backups and
verify the selected relay before reopening serving.

### Personal notification email upgrades

Migration 0017 renames the existing delivery queue to `system_mail_deliveries`
without rewriting its messages or permissions. Stop old API/workers before
migrating and start the matching release afterwards. Keep encrypted payloads and
the application key ring; uncertain SMTP deliveries remain in reconciliation.

The supplied Caddyfile routes RFC 8058 one-click unsubscribe directly to the API
and redacts tokens/headers in runtime errors. Keep that route and filter when
customizing the proxy; nginx request/error logs must not see its query token.
Configure the external relay to DKIM-sign both unsubscribe headers. See the
[notification guide](../guides/notifications.md#mail-operator-requirements).

### Delivery diagnostics and recovery

Worker logs report `system_mail.delivery_failed` with an allowlisted category,
a numeric provider status when available, and a safe recovery instruction.
The queue's `failure_code` stores `delivery.<category>[.<status>]`. Authentication,
sender authorization, recipient rejection, TLS, network, rate limits and provider
outages remain distinct. Raw SMTP replies, provider message text, mail content,
credentials and link tokens are never part of these diagnostics. Invitation
rejections store the same codes; retry errors carry the same safe guidance.

A queued message whose encryption key is missing logs `system_mail.key_unavailable`
with its `keyVersion`. The worker stays ready and workflows continue. Only the
affected mail waits, encrypted, and retries without consuming delivery attempts
until its existing expiry. Restore that exact version in `AUTH_MAIL_PREVIOUS_KEYS`
and restart the worker; retained mail can then send. Keep the current mail key
configured and valid.

Repair the named SMTP setting or Resend credential/domain before requesting new
mail after a permanent refusal. Temporary failures retry within the message's
existing validity window. For unknown SMTP outcomes, establish acceptance with
the provider before requesting another message; the worker never resends blindly.


## SMTP workflow connections

Workspace SMTP connections reuse the system SMTP adapter, with separate sealed
workspace credentials. They do not inherit the operator's system-mail password
or sender. Both the API and worker default `SMTP_ALLOW_PLAINTEXT` to `false`.
To permit security mode None for trusted relays, explicitly set it to `true` in
both processes. Only `true` and `false` are accepted. This setting does not weaken
certificate validation for either encrypted mode, and does not change the
existing system-mail TLS configuration rules. The single-server Compose profile
passes this setting to both API and worker.

SMTP workflow hosts use the same resolved-address policy as HTTP requests. A
local relay is blocked by default. Permit only its address or network through
`HTTP_ALLOWED_PRIVATE_NETWORKS`, for example `192.168.1.20/32`, in API and worker.
DNS answers are checked at each connection and the selected address is pinned
for the socket; changing DNS cannot bypass the check. Metadata addresses remain
blocked even with a broad allowlist. Keep the allowlist narrow because it also
applies to other outbound connections. No second SMTP library or mail server is
required.

## Shared failure alerts using system mail

The existing `AUTH_MAIL_FROM`, application mail key ring and system-mail
transport also serve **Send with this server's mail** failure destinations.
No additional provider credential or transport setting is required. Both the
API's durable sign-in mail configuration and the worker's system-mail sender
must be configured, just as for ordinary instance mail.

The queue purpose `workflow_failure_alert` links a delivery to its failure
intent by the same ID. Queueing and claiming that intent commit atomically.
Existing delivery leases, twelve bounded attempts, expiry and reconciliation
apply. The normal failure-alert recovery pass observes provider acceptance
before marking the intent delivered, including after worker restart.

Only a current workspace member's verified account address is eligible. The
worker checks the member and queued address again immediately before dispatch,
and checks that the reviewed destination version is still current and enabled.
Removing a member, changing their address, editing or disabling the destination
prevents the old queued message. Shared alerts do not use personal preferences
or unsubscribe links.

Sign-in and security mail keep priority over personal notices and shared failure
alerts in this queue. A due security message takes priority over queued workflow alerts.
