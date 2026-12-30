# Contributing to Pertexo

Pertexo is a personal project, but focused reports and proposed improvements are
welcome. Open an issue before undertaking a large change so scope and
correctness constraints are clear. Security reports must follow
[`SECURITY.md`](./SECURITY.md) and must not be filed publicly.

## Development contract

- Use Node.js 24 and pnpm 11.
- Follow [`AGENTS.md`](./AGENTS.md), the ADRs that are not superseded and the
  feature plan in [`docs/feature-plans`](./docs/feature-plans) for the work.
- Add an ADR only for a hard-to-reverse decision.
- Preserve tenant isolation, idempotency, fencing, bounded work, explicit
  unknown outcomes, and secret-safe observability.
- Keep changes coherent and use imperative Conventional Commit messages.
- Never commit secrets, local environment files, generated runtime data, or
  unrelated formatting changes.

To run the services, API, worker, and web app locally from `.env.example`,
follow the README's [Local Development](./README.md#local-development) section;
every terminal that runs a pnpm process needs `.env` loaded.

Install dependencies with `pnpm install`; it configures the pre-push hook, which
runs `pnpm prepush` (formatting, typecheck, and lint for changed packages; a
docs-only push checks formatting alone). CI runs every suite on the pull
request, so run the tests for what you changed before pushing. Run
`pnpm test:integration` locally when PostgreSQL, Redis, queue, object-store or
HTTP behavior changes, against a test stack you name explicitly (see the
README's [Integration tests](./README.md#integration-tests)).

Pull requests explain the behavior being changed, the tests that prove it and
any migration impact. When code moves or is deleted, the description lists what
moved where and what was removed, and why. Keep generated contracts and runbooks
in sync with the code.

To add an integration, follow
[Add an integration in code](./docs/guides/built-in-integrations.md), or
[write an integration file](./docs/guides/community-integration-authoring.md)
when the service needs no code.

Pertexo is open source under the [Apache License 2.0](./LICENSE). What you
contribute is released under the same license.
