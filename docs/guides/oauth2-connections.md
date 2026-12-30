# Connect an API with OAuth2

An OAuth2 connection signs in to an API and renews the access token when the service allows it.

## Add one

1. As a workspace owner or admin, open **Connections**, select **Add
   connection** and choose **HTTP**. Under **How this connection signs in**,
   choose **OAuth2**.
2. Under **Service**, choose **Google**, **Microsoft** or **Other service**.
   The Google and Microsoft presets fill in editable settings. Use **Other
   service** to enter the settings your provider gives you.
3. Choose a **Sign-in type**. For **Sign in with consent**, copy **Redirect
   URL** and register it with your provider. Enter **Authorization URL**,
   **Token URL**, **Client ID**, **Client secret** and any **Scope** the
   provider requires. For **Server to server**, enter the token URL and
   client details. This option uses the client’s own identity.
4. Select **Continue**, enter a **Connection name**, then select **Continue**
   again. Check the destinations listed and select **Connect**. If the
   provider opens a sign-in window, complete consent there.
5. Check that the connection is active. Add an **HTTP request** step and select
   it under **HTTP connection** in **Setup**. Enter an API URL the connection
   allows and test the step. A successful call returns the API response.

For example, for an order API at `https://api.example.com`, choose **Other
service** and name the connection `Warehouse orders`. Add `api.example.com`
under **Allowed API hosts** and test a GET to
`https://api.example.com/orders/PX-1042` with the scope your API requires.

## Set the sign-in options

| Option | When to use it |
| --- | --- |
| **Sign in with consent** | The API should act with the access a person authorizes at the service. |
| **Server to server** | The service supports the client credentials grant. Pertexo can get a token directly with the client ID and secret. |
| **Client authentication** | In **Advanced**, choose **Basic header** or **Request body** according to the service’s requirements. |
| **PKCE** | Adds proof that the client redeeming the authorization code is the one that started sign-in. Use it when the service supports or requires it. |
| **Extra authorization parameters** and **Extra token parameters** | Use for provider-specific settings such as an audience. These are visible as settings, so keep secrets out of them. |
| **Allowed API hosts** | Choose **Only these** and enter the hosts the step may send the token to. `*.example.com` covers subdomains. Include `example.com` separately if needed. |

Enter **Scope** with the separators your service expects. Google’s preset
sends `access_type=offline` and `prompt=consent` to ask for a refresh token.
Microsoft’s preset includes `offline_access` and uses the `common` tenant.
For a Microsoft app tied to one tenant, use that tenant’s ID in both URLs.

A new consent uses only the tokens issued for that sign-in. If the service
omits a refresh token, reconnect after checking that the app requests offline
access. When renewing an existing token, Pertexo can keep its refresh token
if the renewal response omits a replacement.

## Where tokens can go

Select the connection to send its token as the step’s `Authorization`
header. A step cannot set that header itself. Limit the API hosts to the
services that should receive the token. Pertexo enforces outbound network
rules separately from the host list.

Use public HTTPS endpoints by default. Ask your operator about
`HTTP_ALLOWED_PRIVATE_NETWORKS` if the provider is private. A plain HTTP
authorization URL is permitted only under the private-network rules.
Pertexo refuses its own host and checks the token endpoint when you connect
and when it calls it. Token requests do not follow redirects.

## When sign-in stops working

When a step uses a renewable token with a minute or less left, Pertexo tries
to renew it. If the token service is temporarily unavailable, Pertexo can
still use the existing token until it expires. After a GET or HEAD returns 401, Pertexo can renew and repeat the
request once. With POST, PUT, PATCH or DELETE, a 401 can mark the token for
renewal on the next use. It does not trigger an immediate resend.

The API’s 401 or 403 does not set the connection to **Needs reauthorization**.
The token endpoint’s response is what tells Pertexo that the sign-in or
client was refused. A grant revoked at the service may only show up at the
next renewal.

| What you see | What to do |
| --- | --- |
| **Not connected yet** | Select **Connect** and finish sign-in. |
| **Sign-in revoked** | Select **Reconnect** to sign in again. This can also happen after a backup restore if the provider rotated the token. |
| **Client refused** | Choose **Edit settings**, check the client ID and secret, then connect. |
| **Token expired** | Choose **Reconnect**. For consent-based sign-in, check whether the service issues refresh tokens. |
| API host refused | Check **Allowed API hosts** and the step’s URL. |

**Edit settings** requires the client secret again and clears the current
grant. Reconnect before using the connection in a step. **Revoke connection**
removes the tokens from Pertexo. To withdraw the app’s access at the
provider, revoke it there too.

## Next

- [Set up and share connections](connections.md)
- [Call an API with HTTP request](http-requests.md)
- [Handle retries and unknown outcomes](step-retries.md)
