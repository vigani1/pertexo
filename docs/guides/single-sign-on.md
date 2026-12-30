# Set up single sign-on

Organization sign-in lets people use their work accounts. A workspace owner
can set up OpenID Connect (OIDC) or SAML for their domain.

## Set up organization sign-in with OIDC

1. Ask your Pertexo operator to check `AUTH_FEDERATION_KEY` and
   `AUTH_FEDERATION_KEY_VERSION` in the API configuration. The single-server
   generator creates both, using a random 32-byte key encoded as base64. Keep
   the key with your deployment secrets, separate from database backups.
2. As the owner, open **Settings** → **Single sign-on**. Enter an **Organization
   name**, such as Cedar Dispatch, and choose **Create organization**. This
   workspace controls the organization's sign-in settings.
3. Enter `cedar.example` under **Domain** and choose **Create DNS challenge**.
   Publish the displayed `_pertexo.cedar.example` TXT record and choose **Verify
   DNS**. Verify each domain separately.
4. Register a confidential web application with your identity provider using
   `https://app.example.com/v1/auth/federation/oidc/callback`. Substitute your
   Pertexo HTTPS origin. Choose **Add OIDC provider**, enter the issuer, client
   ID and secret, then select **Allow sign-in** and choose **Save provider**.
5. Choose the verified domain under **Test domain**, choose **Test sign-in**
   and sign in with an account from that domain. A successful test leaves your
   current owner session in place and creates no account or membership.
6. Have an eligible person such as Sam choose **Organization sign-in** on the
   sign-in page, enter `cedar.example` under **Organization domain**, select
   **Find sign-in**, then choose **Continue with** the provider. After
   authentication, Sam can open the workspaces where their account has access.

OIDC issuer, discovery, token and signing-key endpoints must be reachable over
public HTTPS. The default claims are `email` and `name`. An explicitly
unverified email is refused. Check your provider's claim mapping if a current
user cannot sign in.

## Choose how members get access

| Option                               | What it does                                                                                                                                       |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Leave SSO optional                   | Eligible people can use the provider alongside their other sign-in methods.                                                                        |
| **Require SSO**                      | Requires organization sign-in for matching accounts across the install, including outside linked workspaces.                                       |
| **Allow unprovisioned new accounts** | Lets a verified organization sign-in create an account and apply default roles in linked workspaces. Existing manual memberships keep their roles. |
| **Directory**                        | Use SCIM 2.0 to provision people and groups and assign their workspace roles from your provider.                                                   |

Before choosing **Require SSO**, keep a verified password on the control
workspace owner's account and successfully test a current enabled provider.
Requiring SSO ends existing sessions for the domain. Its control owner retains a
protected password sign-in for recovery. If you change the only tested provider
for a required domain, make SSO optional first or prepare another current tested
provider.

To use SCIM, open **Directory**, choose **Create credential**, save the secret
when shown, and copy the **SCIM base URL**. Configure your provider with that
URL and credential. The first matching group mapping sets the member's role,
otherwise the linked workspace's default applies. Mappings cannot assign Owner.
A provisioned person shows as **Awaiting first SSO** until their verified
sign-in links the directory record to their account. Manual memberships stay
independent unless you deliberately adopt one with **Review membership**.
Deactivating a person in the directory removes managed access and ends their
sessions.

## Use SAML instead of OIDC

1. In **SAML setup and metadata**, choose **Download SP metadata**. Use it to
   configure your identity provider with the exact application ID and callback.
2. Set up a service-provider-initiated flow with unsigned HTTP-Redirect requests
   and HTTP-POST responses. The provider must sign both the response and
   assertion with RSA-SHA256 or RSA-SHA512. Use a persistent NameID and scalar
   email and display-name attributes.
3. Choose **Add SAML provider**, enter the provider's entity ID, HTTPS sign-in
   URL and public signing certificate. Set **Allow sign-in** and choose
   **Save provider**. Select the verified domain under **Test domain** and
   choose **Test sign-in** before requiring SSO.

SAML needs a public HTTPS origin and secure cookies. Identity-provider-initiated
sign-in, encrypted assertions, signed service provider requests and SAML logout
are unsupported. For certificate rotation, add a second valid certificate before
switching the provider, then test and remove the old certificate.

## Offer Google, GitHub, Microsoft or Apple sign-in

These buttons are optional install settings. Register each provider with your
actual `PUBLIC_WEB_ORIGIN` and the callback path below. Set both private API
settings for each provider you enable.

| Provider  | Callback path                                   | API settings                                               |
| --------- | ----------------------------------------------- | ---------------------------------------------------------- |
| Google    | `/v1/auth/federation/social/callback/google`    | `AUTH_GOOGLE_CLIENT_ID`, `AUTH_GOOGLE_CLIENT_SECRET`       |
| GitHub    | `/v1/auth/federation/social/callback/github`    | `AUTH_GITHUB_CLIENT_ID`, `AUTH_GITHUB_CLIENT_SECRET`       |
| Microsoft | `/v1/auth/federation/social/callback/microsoft` | `AUTH_MICROSOFT_CLIENT_ID`, `AUTH_MICROSOFT_CLIENT_SECRET` |
| Apple     | `/v1/auth/federation/social/callback/apple`     | `AUTH_APPLE_CLIENT_ID`, `AUTH_APPLE_CLIENT_SECRET`         |

The provider must prove a verified email. If an existing Pertexo account uses
that address, verify its local email before automatic linking. Linking a new
method signs out previous browser sessions. Workspace roles stay with the
Pertexo account.

## Limits and common problems

| Item                             | Limit or fix                                                                                                                |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| DNS verification                 | A challenge lasts seven days. Choose **New challenge** if it expired. A parent domain grants no claim over its subdomains.  |
| Provider callback                | Complete the latest attempt in the same browser within five minutes. If it expired, start again.                            |
| SAML callback                    | At most 512 KiB of form data and 256 KiB of signed XML. Ask your provider to send fewer attributes if it exceeds the limit. |
| Directory                        | Ten linked workspaces, 5,000 retained user records and 200 groups, with up to 500 people per group.                         |
| Federation secrets after restore | Supply the deployment's correct federation keys. The API refuses startup if a stored provider secret cannot be opened.      |

Starting or finishing provider sign-in is limited to 300 a minute per address.
The sign-in page limits its own reads to 1,200 a minute per address. If several
people share an office network and hit the limit, wait for the sign-in page's
retry time.

## Next

- [Manage workspace members and roles](workspaces.md)
- [Set up an authenticator for password sign-in](two-factor-sign-in.md)
- [Configure your single-server deployment](../operations/single-server.md)
