# Protect password sign-in with an authenticator

Two-factor sign-in asks for a six-digit code from an authenticator app after you
enter your Pertexo email and password.

## Turn it on

1. Open **Settings** → **Account**. Under **How you sign in**, find **Two-factor
   sign-in**.
2. Choose **Turn on two-factor sign-in**, enter your current password and choose
   **Continue**. If asked to sign in again, finish setup within five minutes of
   signing in.
3. Scan the QR code in your authenticator app or enter the displayed key. For
   example, name the entry Cedar Dispatch so you can find its code when you sign
   in for work.
4. Enter the code from the app and choose **Verify code**. Two-factor sign-in
   turns on after Pertexo verifies the code.
5. Use **Copy recovery codes** or **Download .txt** to save all ten codes
   somewhere private. Select **I’ve saved these codes** and choose **Done**. The
   account section now shows two-factor sign-in is on.

Keep the QR code, setup key and recovery codes private. Pertexo shows the
recovery codes once. Google, GitHub, Microsoft, Apple and organization SSO use
their provider's verification. API tokens have their own authentication.

## Sign in and recover access

| What you need                      | What to do                                                                                                                                                                                  |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sign in with your password         | Enter your email and password, then enter the code from your authenticator. You can paste a code containing spaces.                                                                         |
| Sign in without your authenticator | Choose **Use a recovery code instead** and use one saved code. Each code works once. Pertexo emails you when you sign in this way.                                                          |
| Replace your recovery codes        | Choose **Get new recovery codes** in **Two-factor sign-in**. Confirm your password from a fresh session. Save the replacement set, which invalidates every old code.                        |
| Turn off the extra step            | Choose **Turn off two-factor sign-in** and confirm your password from a fresh session. Pertexo sends a confirmation email. Use **Sessions** if you also want to end other browser sessions. |

The account page warns you when two or fewer recovery codes remain. After ten
consecutive wrong codes, verification is locked for fifteen minutes. Wait for
the lock to clear and check that your device time is correct before trying
again.

If you lose your authenticator and all your recovery codes, contact your Pertexo
operator. Resetting your password leaves two-factor sign-in in place.

## Operator recovery

After verifying the person's recovery request, follow the
[operator commands](../operations/operator-commands.md) for the current
deployment. A checkout with the pinned Node and pnpm versions needs the existing
application database and mail configuration. The command takes an operator
reference and a reason.

```sh
export OPERATOR_ACTOR_REF=operator@example.com
export OPERATOR_REASON='Verified recovery request'
pnpm ops:two-factor-disable --email sam@example.com
```

On a single server, select the current release using the operator instructions.
Use the operation lock and existing API container settings.

```sh
(
  operation_lock
  [[ ! -f "$BETA_STATE_DIR/restore-fence" && ! -f "$BETA_STATE_DIR/migration-fence" ]] || exit 1
  compose exec -T \
    -e OPERATOR_ACTOR_REF=operator@example.com \
    -e OPERATOR_REASON='Verified recovery request' \
    api node apps/ops/dist/identity/main.js --email sam@example.com
)
```

The command reports `disabled`, `already_off` or `not_found`. A successful reset
records a security event. When durable system mail is configured, it also
queues a notice to the account's address.
Other sessions stay signed in. Sam can sign in with a password and set up a new
authenticator.

Keep the existing `BETTER_AUTH_SECRET` separately from database backups. It
encrypts stored authenticator secrets and recovery codes. Restoring without it
can leave people unable to verify an existing factor. The operator command can
remove a factor without decrypting it.

## Next

- [Configure other sign-in methods](single-sign-on.md)
- [Read workspace audit events](audit.md)
- [Set up system mail](../operations/system-mail.md)
