# Try Pertexo on your machine

See what Pertexo does before you set up a server. One command starts everything
on your own computer, and one more removes it with its data.

## Start Pertexo

1. Start Docker Desktop with Linux containers on Windows or macOS. On Linux,
   start Docker Engine and install the Docker Compose plugin.
2. Have about 4 GB of free memory and an internet connection. The first start
   pulls about 2.5 GB of images.
3. Get the code and start it. These commands work in PowerShell too.

   ```sh
   git clone https://github.com/vigani1/pertexo.git
   cd pertexo
   docker compose -f infrastructure/quickstart/compose.yaml up -d --wait
   ```

4. When the command finishes, open <http://127.0.0.1:8484>. You should see the
   Pertexo sign-in page.

## Create your first account

1. Choose **Create an account**, enter your details, and choose **Create
   account**. For example, use Sam as your name and an address you can remember
   for this local account.
2. Read the API log and look for `Local authentication mail (development
   only): verification for` followed by your email address. The verification
   link is on the next line.

   ```sh
   docker compose -f infrastructure/quickstart/compose.yaml logs api
   ```

3. Open the verification link. On the sign-in page, enter the email and
   password you chose, then select **Sign in**.
4. Name your workspace, for example `Order desk`, and choose **Create
   workspace**. The workspace home is where you can try an example or start a
   blank workflow.

## Stop or remove it

Run these commands from the same checkout.

| What you want to do                                | Command                                                                 |
| -------------------------------------------------- | ----------------------------------------------------------------------- |
| Stop the stack and keep your account and workflows | `docker compose -f infrastructure/quickstart/compose.yaml down`         |
| Start it again with the saved data                 | `docker compose -f infrastructure/quickstart/compose.yaml up -d --wait` |
| Remove the stack and delete its local data         | `docker compose -f infrastructure/quickstart/compose.yaml down -v`      |

The first start creates secrets and stores them in a Docker volume. Keeping the
volumes keeps those secrets and your local data.

> [!CAUTION]
> Adding `-v` deletes the stack's volumes, including accounts,
> workflows, runs, and stored files.

## If you can't open Pertexo

If port 8484 is already in use, set `QUICKSTART_PORT` in your terminal
environment before running Compose and open that port on `127.0.0.1`. Set
`PERTEXO_VERSION` if you want to try a specific release. The default is
`stable`.

Quickstart is for local evaluation. It listens on the loopback address over
plain HTTP, uses development settings, and logs account mail. Invitations and
other email delivery are unavailable in this setup. For a shared or production
installation, use the [single-server runbook](../operations/single-server.md).

## Next

- [Build your first workflow](getting-started.md)
- [Understand how Pertexo works](how-pertexo-works.md)
- [Run Pertexo on your own server](self-hosting.md)
