# Set up a connection

A connection stores a workspace’s credentials for a service. Set it up once and select it in each step that needs the same access.

## Create and test a connection

1. As a workspace owner or admin, open **Connections** and select **Add connection**.
2. Choose the service, enter its credential and select **Continue**.
3. Give it a **Connection name** that tells builders what to use it for, such
   as `Warehouse order API`. Select **Save and test**. For OAuth2, choose
   **Continue** and finish signing in. See [Add an OAuth2 connection](oauth2-connections.md#add-one).
4. Check the test result. Some tests need more input. For a connection using
   HTTP headers, enter a trusted service URL in **Address to call** and select
   **Call this address**. For Resend, tick **Send a real test email** and
   select **Send test email**. If a test needs no extra input, select
   **Test connection** when it has yet to run. Select **Done** after the test.

After a passing test, look for **Healthy**. In a step’s **Setup**, select the
connection by name. For example, choose `Warehouse order API` in an HTTP Request
step that checks stock for order PX-1042.

## Choose the connection type

| Connection | Use it for |
| --- | --- |
| **HTTP** | API headers such as an API key, or OAuth2 sign-in |
| **Slack** | [Posting messages with a Slack app’s bot token](slack.md) |
| **Email · Resend** or **Email (SMTP)** | Sending email in a workflow or to a shared failure-alert destination |
| **PostgreSQL** | [Querying or writing rows](postgresql.md), or polling a table for changes |
| **Signing key** | Creating an HMAC signature |
| **AI** or **MCP** | Calling a model provider or an external tool server |
| Community integration | Using an operator-approved integration with its own fields |

## Share a connection

1. Open the connection and select **Share**.
2. Choose **Everyone in this workspace** to let anyone whose role permits use
   select it, or **Only people you choose** to limit access. In the restricted
   mode, add the members or directory groups that need it. Owners and admins
   keep access.
3. Select **Save**. For example, restrict `Warehouse order API` to the
   Fulfillment group so its builders can select it in their workflows.

Sharing controls who can use a connection in the editor and in tests. A
person’s workspace role still applies. Changing sharing leaves published
workflows running under their existing setup. See [sharing](sharing.md).

## Check health and replace a secret

| Status | What it means |
| --- | --- |
| **Not verified** | The current credential has yet to produce a healthy result. |
| **Healthy** | A test or supported workflow activity confirmed the credential worked. Check **Last healthy** for when. |
| **Needs reauthorization** | The connection needs sign-in or the service stopped accepting the credential. |
| **Revoked** | Pertexo has disabled the connection. Steps and alerts must select another one to use it again. |

To test an existing connection, open it and select **Test**. A passing test
confirms the specific check. A Slack token can pass its test and still lack
access to a channel. A PostgreSQL login can pass and still lack permission
to read a table.

To rotate a key or password, open the connection, select **Replace credential**
(or **Reconnect** if it needs attention), fill in the credential form and save.
The name and connection reference stay the same. Test the replacement before
relying on it. For OAuth2, use **Reconnect** to sign in again or **Edit
settings** to change the client or addresses.

Pertexo encrypts saved credentials. After saving, the full password, API key,
bot token, HTTP header values, signing key and OAuth2 client secret and tokens
are never shown again. The app may show a masked summary or non-secret settings.
Sharing, test results and run receipts do not reveal the stored secret.

## Next

- [Call an API with HTTP Request](http-requests.md#authentication)
- [Connect an API with OAuth2](oauth2-connections.md)
- [Send email](email.md)
- [Share workflows and connections](sharing.md)
