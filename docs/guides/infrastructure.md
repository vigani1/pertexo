# Infrastructure

See which services make up a Pertexo install, what each one stores and what you
have to look after.

![Browsers and webhooks reach Caddy, which passes them to the web app, the API and file storage. The API and worker share file storage, PostgreSQL and Redis. The worker calls other services and hands Code steps to the Code runner.](images/infrastructure.svg)

Everything runs on **one Linux server** with Docker Compose. You don't need
Kubernetes or a cloud account. Pertexo can't spread over several servers yet, so
a reboot or maintenance takes it offline for that time.

## The eight services

| Service      | Built with                    | What it does                                                                        |
| ------------ | ----------------------------- | ----------------------------------------------------------------------------------- |
| Proxy        | Caddy                         | Gets the HTTPS certificates and passes each request on. The only one with open ports. |
| Web app      | React, served by nginx        | The pages you see in the browser.                                                   |
| API          | Node.js, NestJS               | Sign-in, permissions, editing, webhooks and the public API.                         |
| Worker       | Node.js, BullMQ               | Runs workflow steps, schedules and polling, and sends email.                        |
| Code runner  | Node.js, with Python included | Runs Code steps in single-use processes, with no network and no access to your keys. |
| Database     | PostgreSQL 18                 | Workflows, runs, members and encrypted credentials.                                 |
| Queue        | Redis 8                       | Tells the worker what to do next, and counts requests for rate limits.              |
| File storage | RustFS, which speaks S3       | Uploaded files and files your workflows create.                                     |

A ninth container updates the database during a deployment, then stops.
[Operator commands](../operations/operator-commands.md) also start their own
container and stop when they finish.

## What happens when a webhook arrives

1. Caddy receives the request and passes it to the API.
2. The API checks it, saves the new run in PostgreSQL and answers the sender.
3. Redis tells the worker there's a run to do.
4. The worker runs the steps and saves the progress in PostgreSQL. It calls
   other services when a step needs one.
5. Your browser gets the update and shows the result.

PostgreSQL is the record of what happened. Redis only carries the signal, so if
one gets lost, the worker finds the waiting run in PostgreSQL and continues.

## What is stored, and what to keep

| Data                                | Where it lives           | In the backup |
| ----------------------------------- | ------------------------ | ------------- |
| Workflows, runs, users, credentials | PostgreSQL               | Yes           |
| Files                               | File storage             | Yes           |
| Jobs waiting in the queue           | Redis                    | No            |
| Encryption keys and settings        | `.env.production`        | **No**        |

Keep a copy of the keys somewhere else. Without them, a restored backup can't
read your saved credentials. See [Encryption keys](../operations/encryption-keys.md).

## What you provide

- **A server** with at least 2 vCPUs, 4 GiB of memory and 40 GB of disk.
- **Two domain names**, one for the app and one for files.
- **A mail sender**, through Resend or SMTP.
- **A private S3 bucket** somewhere else, for backups.

To try Pertexo first, the [quickstart](quickstart.md) starts the same services
on your own machine, without the domains, mail or backups.

## Network access

- Open ports **80** and **443**. PostgreSQL, Redis and the other services stay
  on a private network inside the server.
- The API and worker need to reach the internet for the services you connect.
- Steps can't call private addresses unless you
  [allow them](../operations/single-server.md#private-addresses).

## Next

- [Self-host Pertexo](self-hosting.md)
- [Install on a server](../operations/single-server.md)
- [Back up and recover](../operations/recovery.md)
