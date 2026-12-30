# Self-host Pertexo

Run Pertexo on one Linux server with Docker Compose. Set up HTTPS, verify your first account and keep an off-server backup.

## What you need

| You need | What to have ready |
| --- | --- |
| Server | Linux with cgroup v2 on x86-64 or ARM64. Start with 2 vCPUs, 4 GiB of memory and 40 GB of disk for a small install. |
| Tools | Docker Engine and its Compose plugin, Git, curl, Node 24 and pnpm 11. |
| DNS | Two names, for example `app.example.com` for the app and `files.example.com` for uploaded files. Point both at the server and allow inbound TCP 80 and 443 for HTTPS. |
| Mail | A verified sender with Resend or a TLS-enabled SMTP relay. Have it ready to verify your first account. |
| Backups | A private S3-compatible bucket on another server or service, and a separate place to keep your keys. |

The [single-server runbook](../operations/single-server.md#1-prepare-a-server)
has the setup commands and workload measurements behind the starting size.

## Install and sign in

1. Follow the [single-server runbook](../operations/single-server.md) to
   prepare the server and configure `.env.production`. Generate the keys
   once and save a recovery copy outside the server. See
   [Encryption keys](../operations/encryption-keys.md) for what to keep.
2. Run the deployment command from the runbook. It pulls the selected release
   images, prepares storage, applies database migrations and checks the app
   through the proxy. Look for `Healthy release` and the release commit.
3. Open the app address. Choose **Create an account**, fill in the form and
   choose **Create account**. Follow the verification link in your email, then
   choose **Sign in**. On **Create your workspace**, enter a **Workspace name**
   and choose **Create workspace**. For example, use `Order operations` for
   the team handling orders such as PX-1042.
4. Follow the [smoke checks](../operations/single-server.md#6-smoke-check).
   Confirm that a published workflow runs and that an uploaded file downloads
   from the file origin. The server check reports a missing backup until you
   take the first one. With the default sign-up setting, email sign-up requires
   an invitation after the first account is verified.

## How the services fit together

Caddy terminates HTTPS for both names. The web container serves the browser app
and forwards API requests. The API handles sign-in, workflow editing and run
requests. A worker runs jobs and sends system mail, with a separate service for
Code steps.

PostgreSQL holds workflows and run history. Redis delivers queued work. The
file store holds uploaded bytes and serves them through the file origin.
All eight services run on the same server. A reboot or maintenance can take
the whole install offline. [Infrastructure](infrastructure.md) has a diagram and
says what each service stores.

## Check mail, back up and update

1. **Check mail.** Confirm that a verification message and a workspace
   invitation arrive. For sender settings, transport choices and delivery
   diagnostics, see [System mail](../operations/system-mail.md).
2. **Back up.** Follow [Set up backups](../operations/single-server.md#7-set-up-backups)
   to take the first encrypted copy and enable the nightly timer. Save the
   original keys and settings separately from the backup bucket. Follow
   [Recovery](../operations/recovery.md) to practise restoring on a spare host.
3. **Update.** Read the release notes, confirm backups work and schedule time
   for the outage. Follow [Upgrading](../operations/upgrading.md) to select a
   release, apply changes and check the app when it comes back.
4. **Watch the server.** Enable the
   [health check timer](../operations/single-server.md#monitoring-and-alerts)
   for disk space, backup age, service readiness and runs that look stuck.
   Use an external uptime check so you can hear about a server that's offline.
   If you export metrics to a collector, see
   [Observability alerts](../operations/observability-alerts.md).

## If something gets stuck

For a deploy failure, start with the
[troubleshooting table](../operations/single-server.md#troubleshooting) and
[service logs](../operations/single-server.md#logs-and-operator-commands).
If a run needs intervention, use the documented
[operator commands](../operations/operator-commands.md) to inspect it and
record a reason for any change.

## Next

- [Install on a single server](../operations/single-server.md)
- [Restore a backup](../operations/recovery.md)
- [Upgrade an install](../operations/upgrading.md)
