# Add an integration in code

Write an integration in TypeScript with Pertexo's node SDK, for services that an
[integration file](integration-file.md) can't describe. You change Pertexo's
source, so you run your own build or propose the change on GitHub.

The SDK is the package `@pertexo/node-sdk` in the repository. It isn't on npm, and
Pertexo doesn't load code from outside its source.

## Before you start

You need Node.js 24, pnpm 11 and Docker.

```sh
git clone https://github.com/vigani1/pertexo.git
cd pertexo
pnpm install
pnpm dev
```

`pnpm dev` starts everything and prints a sign-in for `http://127.0.0.1:5173`.

## What you will write

This guide adds **Get post**, a step that reads one post from an example API with
an API key. An integration is one folder and one line in a list:

```text
packages/integrations/src/
├── modules.ts                     the list of integrations
└── example-posts/
    ├── connections.definition.ts  how to sign in and test it
    ├── example-posts.module.ts    ties the parts together
    └── get-post/
        ├── get-post.schemas.ts    settings, inputs and output
        ├── get-post.definition.ts name, version and retry rule
        └── get-post.executor.ts   the request
```

The step picker, the connection form, the checks and the worker all read that
list. A normal HTTP integration needs no change to the web app, the API or the
database.

## 1. Describe the sign-in

`fields` becomes the form. Mark every key or password with `secret: true`, so it
is masked. `test` is the request behind **Test connection**.

```ts
// packages/integrations/src/example-posts/connections.definition.ts
import { CONNECTION_CREDENTIALS_BOUNDS } from '@pertexo/contracts';
import { z } from 'zod';
import type { ConnectionDefinition } from '../providers/connection-definition.js';

export const EXAMPLE_POSTS_ORIGIN = 'https://api.example.com';

const fields = {
  apiKey: z
    .string()
    .min(1)
    .max(CONNECTION_CREDENTIALS_BOUNDS.apiKeyCharacters)
    .regex(/^[A-Za-z0-9_-]+$/u)
    .meta({ title: 'API key', secret: true }),
};

export const EXAMPLE_POSTS_CONNECTION = {
  authType: 'example_posts_api_key',
  presentation: {
    requirement: 'Example Posts connection',
    choice: 'example_posts_api_key',
    pickerOrder: 100,
    name: 'Example Posts',
    purpose: 'Read posts',
    credential: 'API key',
    savedCredential: 'API key',
    usedBy: 'Get post steps',
    nameSuffix: 'Example Posts',
  },
  fields: z.strictObject(fields),
  schema: z
    .strictObject({ type: z.literal('example_posts_api_key'), ...fields })
    .readonly(),
  auth: { kind: 'named_header', name: 'X-Api-Key', field: 'apiKey' },
  test: {
    kind: 'http',
    method: 'GET',
    target: `${EXAMPLE_POSTS_ORIGIN}/me`,
    success: { status: '2xx' },
  },
  slot: { key: 'example_posts_api_key', primary: true },
} as const satisfies ConnectionDefinition;
```

`auth` can also be `bearer`, `basic`, `query` or `header_map`. For OAuth2, copy
the connection in `packages/integrations/src/http`.

## 2. Describe the data

These schemas are the step's contract. Pertexo checks the input before your code
runs and the output after it.

```ts
// packages/integrations/src/example-posts/get-post/get-post.schemas.ts
import { z } from 'zod';

export const getPostConfigSchema = z.strictObject({});

export const getPostInputSchema = z.strictObject({
  postId: z.number().int().positive().meta({ title: 'Post ID' }),
});

export const getPostOutputSchema = z.strictObject({
  id: z.number().int().positive(),
  title: z.string(),
});

export type GetPostInput = z.output<typeof getPostInputSchema>;
export type GetPostOutput = z.output<typeof getPostOutputSchema>;
```

## 3. Describe the step

```ts
// packages/integrations/src/example-posts/get-post/get-post.definition.ts
import { generateSchemaDocument, type NodeManifest } from '@pertexo/node-sdk';
import { DISPATCH_AWARE_EXECUTOR_ABI_VERSION } from '@pertexo/node-sdk/server';
import { EXAMPLE_POSTS_CONNECTION } from '../connections.definition.js';
import {
  getPostConfigSchema,
  getPostInputSchema,
  getPostOutputSchema,
} from './get-post.schemas.js';

export const GET_POST = { key: 'example_posts.get_post', version: 1 } as const;

const manifest: NodeManifest = {
  definition: GET_POST,
  executor: GET_POST,
  executorAbi: DISPATCH_AWARE_EXECUTOR_ABI_VERSION,
  family: 'action',
  display: { name: 'Get post', description: 'Read one post' },
  configVersion: 1,
  configSchema: generateSchemaDocument(getPostConfigSchema),
  inputSchema: generateSchemaDocument(getPostInputSchema),
  outputSchema: generateSchemaDocument(getPostOutputSchema),
  ports: { inputs: ['in'], outputs: ['out'] },
  credentialRequirements: [EXAMPLE_POSTS_CONNECTION.slot.key],
  connectionRequirements: [EXAMPLE_POSTS_CONNECTION.slot.key],
  integration: { providerKey: 'example_posts', operationKey: 'get_post' },
  retryClass: 'safe',
  resourceClass: 'io',
  capabilities: ['external_http'],
  policyReferences: [],
};

export const GET_POST_REGISTRATION = {
  manifest,
  configSchema: getPostConfigSchema,
  inputSchema: getPostInputSchema,
  outputSchema: getPostOutputSchema,
};
```

`retryClass` matters most. Use `safe` only when doing it twice changes nothing.
Use `unsafe` for anything that sends, creates, changes or deletes.

Published workflows keep the `version` they were built with. Once people use a
step, add a new version instead of changing what the old one accepts or returns.

## 4. Send the request

```ts
// packages/integrations/src/example-posts/get-post/get-post.executor.ts
import {
  NodeExecutorFailure,
  withProviderCredential,
  type NodeExecutionInvocation,
} from '@pertexo/node-sdk/server';
import {
  classifySecureHttpError,
  classifySecureHttpResponse,
} from '../../http/outcome-policy.js';
import { HttpRequestExecutorError } from '../../http/request/request.errors.js';
import type { ProviderHttpClient } from '../../providers/http-client.js';
import { inspectProviderHttpError } from '../../providers/http.errors.js';
import { createProviderBeforeDispatch } from '../../providers/provider-dispatch-fence.js';
import { registerProviderExecutor } from '../../providers/provider-executor.js';
import { PROVIDER_STEP_TIMEOUT } from '../../providers/provider-timeout.js';
import {
  connectionLookupFailure,
  providerFailure,
} from '../../providers/provider.errors.js';
import {
  EXAMPLE_POSTS_CONNECTION,
  EXAMPLE_POSTS_ORIGIN,
} from '../connections.definition.js';
import { GET_POST } from './get-post.definition.js';
import {
  getPostOutputSchema,
  type GetPostInput,
  type GetPostOutput,
} from './get-post.schemas.js';

type Client = Pick<ProviderHttpClient, 'execute'>;

const MAX_RESPONSE_BYTES = 64 * 1024;
const NO_PROVIDER_KEY = { providerKeyPresent: false };
const failure = providerFailure(NodeExecutorFailure);

export function createGetPostExecutor(client: Client) {
  return registerProviderExecutor(GET_POST, undefined, (invocation) =>
    getPost(client, invocation),
  );
}

async function getPost(
  client: Client,
  invocation: NodeExecutionInvocation<unknown, unknown>,
): Promise<GetPostOutput> {
  // The registry has already checked the input against the step's schema.
  const { postId } = invocation.input as GetPostInput;
  const { runtime, signal } = invocation;
  const connections = runtime?.connections;
  const assertCurrent = connections?.assertCurrent;
  const connectionId =
    invocation.connectionRefs[EXAMPLE_POSTS_CONNECTION.slot.key];
  if (
    runtime === undefined ||
    connections === undefined ||
    assertCurrent === undefined ||
    connectionId === undefined
  )
    throw failure('failed', 'configuration', { possiblyDispatched: false });

  const expected = {
    connectionId,
    expectedProviderKey: 'example_posts',
    expectedAuthType: EXAMPLE_POSTS_CONNECTION.authType,
  };
  let resolved;
  try {
    resolved = await connections.resolve({
      ...expected,
      purpose: 'example_posts.get_post.execute',
      signal,
    });
  } catch (error: unknown) {
    throw connectionLookupFailure(error, { failure, runtime, signal });
  }

  return withProviderCredential(
    resolved,
    {
      connectionId,
      providerKey: expected.expectedProviderKey,
      authTypes: [expected.expectedAuthType],
      schema: EXAMPLE_POSTS_CONNECTION.schema,
      refuse: (reason) =>
        failure('failed', reason, { possiblyDispatched: false }),
    },
    async ({ apiKey }) => {
      const response = await send(client, {
        url: `${EXAMPLE_POSTS_ORIGIN}/posts/${String(postId)}`,
        method: 'GET',
        headers: {
          accept: 'application/json',
          [EXAMPLE_POSTS_CONNECTION.auth.name]: apiKey,
        },
        // The client removes these values from anything the service echoes.
        sensitiveValues: [
          apiKey,
          ...(runtime.callbacks?.sensitiveValues() ?? []),
        ],
        signal,
        timeoutMillis: PROVIDER_STEP_TIMEOUT.defaultMillis,
        maxRedirects: 0,
        maxResponseBytes: MAX_RESPONSE_BYTES,
        beforeDispatch: createProviderBeforeDispatch({
          ...expected,
          assertCurrent,
          secretVersionId: resolved.secretVersionId,
          signal,
          runtime,
        }),
      });
      return readPost(response.body);
    },
  );
}

async function send(client: Client, request: Parameters<Client['execute']>[0]) {
  let response;
  try {
    response = await client.execute(request);
  } catch (error: unknown) {
    const httpError = inspectProviderHttpError(error);
    if (httpError === undefined) throw error;
    throw new HttpRequestExecutorError(
      classifySecureHttpError(httpError, 'safe', NO_PROVIDER_KEY),
      { possiblyDispatched: httpError.possiblyDispatched },
    );
  }
  const decision = classifySecureHttpResponse(response.status, 'safe', {
    ...NO_PROVIDER_KEY,
    headers: response.headers,
  });
  if (decision.kind !== 'succeeded')
    throw new HttpRequestExecutorError(decision, { possiblyDispatched: true });
  return response;
}

function readPost(body: Uint8Array): GetPostOutput {
  try {
    const { id, title } = JSON.parse(new TextDecoder().decode(body)) as Record<
      string,
      unknown
    >;
    return getPostOutputSchema.parse({ id, title });
  } catch {
    // The parser's message can quote the response, so it stays out of the run.
    throw failure('failed', 'provider', { possiblyDispatched: true });
  }
}
```

Four rules keep a step safe. Reviewers look for them, and the repository's checks
catch some of them:

- **Use the client you are given.** It blocks unsafe addresses and limits time and
  size. Never call `fetch`.
- **Open the credential with `withProviderCredential`.** It checks the credential
  and wipes it from memory afterwards.
- **Pass `beforeDispatch`.** It records that the request is about to leave. After a
  crash, Pertexo then knows whether the service may have received it.
- **Say what a failure means.** The two `classify` functions turn an error into
  "try again", "failed" or "outcome unknown". For an `unsafe` step, pass `'unsafe'`
  to both.

Never put the service's own error text in a failure: it can contain private data.

## 5. Add it to the list

```ts
// packages/integrations/src/example-posts/example-posts.module.ts
import type { IntegrationModule } from '../providers/integration-module.js';
import { EXAMPLE_POSTS_CONNECTION } from './connections.definition.js';
import { GET_POST_REGISTRATION } from './get-post/get-post.definition.js';
import { createGetPostExecutor } from './get-post/get-post.executor.js';

export const EXAMPLE_POSTS_MODULE = {
  key: 'example_posts',
  presentation: { name: 'Example Posts', icon: 'globe', group: 'action' },
  connections: [EXAMPLE_POSTS_CONNECTION],
  steps: [
    {
      registration: GET_POST_REGISTRATION,
      createExecutor: ({ fixedEndpointHttpClient }) =>
        createGetPostExecutor(fixedEndpointHttpClient),
    },
  ],
} satisfies IntegrationModule;
```

`icon` is one of `key`, `plug`, `sparkles`, `globe`, `hash`, `mail`, `database` or
`webhook`. Then add the module to `packages/integrations/src/modules.ts`:

```ts
import { EXAMPLE_POSTS_MODULE } from './example-posts/example-posts.module.js';

export const INTEGRATION_MODULES = Object.freeze([
  // …the existing modules
  EXAMPLE_POSTS_MODULE,
] as const satisfies readonly IntegrationModule[]);
```

## 6. Test it

Give the step a stand-in client and check what it returns, what it sends and how
it fails.

```ts
// packages/integrations/test/example-posts/get-post.test.ts
import type { NodeExecutionRuntime } from '@pertexo/node-sdk/server';
import { expect, it } from 'vitest';
import { createGetPostExecutor } from '../../src/example-posts/get-post/get-post.executor.js';
import type { ProviderHttpRequest } from '../../src/providers/http-client.js';

const connectionId = '22222222-2222-4222-8222-222222222222';

it('reads the post the workflow asked for', async () => {
  const { output, sent } = await getPost(200, { id: 7, title: 'Hello' });

  expect(output).toEqual({ id: 7, title: 'Hello' });
  expect(sent).toMatchObject({
    method: 'GET',
    url: 'https://api.example.com/posts/7',
    headers: { 'X-Api-Key': 'test-key' },
  });
});

it('fails for good when the service refuses the key', async () => {
  await expect(getPost(401, {})).rejects.toMatchObject({
    kind: 'failed',
    errorKind: 'authentication',
  });
});

it('asks for a retry when the service is down', async () => {
  await expect(getPost(500, {})).rejects.toMatchObject({ kind: 'retry' });
});

async function getPost(status: number, reply: unknown) {
  let sent: ProviderHttpRequest | undefined;
  const executor = createGetPostExecutor({
    execute: async (request) => {
      await request.beforeDispatch();
      sent = request;
      return {
        status,
        headers: {},
        body: new TextEncoder().encode(JSON.stringify(reply)),
        bodyEncoding: 'utf8',
        finalUrl: request.url,
        redirectCount: 0,
      };
    },
  });
  const output = await executor.execute({
    config: {},
    input: { postId: 7 },
    connectionRefs: { example_posts_api_key: connectionId },
    signal: new AbortController().signal,
    runtime: runtime(),
  });
  return { output, sent };
}

function runtime(): NodeExecutionRuntime {
  return {
    workspaceId: 'workspace',
    runId: 'run',
    nodeRunId: 'node-run',
    attemptId: 'attempt',
    attemptNumber: 1,
    nodeId: 'get-post',
    invocationKey: 'get-post',
    sideEffectClass: 'safe',
    beforeDispatch: () => Promise.resolve(),
    connections: {
      assertCurrent: () => Promise.resolve(),
      resolve: () =>
        Promise.resolve({
          connectionId,
          providerKey: 'example_posts',
          authType: 'example_posts_api_key',
          secretVersionId: '33333333-3333-4333-8333-333333333333',
          secret: new TextEncoder().encode(
            JSON.stringify({
              type: 'example_posts_api_key',
              apiKey: 'test-key',
            }),
          ),
        }),
    },
  };
}
```

```sh
pnpm --filter @pertexo/integrations test
pnpm build
pnpm --filter @pertexo/node-catalog test
pnpm check
```

Then restart `pnpm dev`, point the origin at a test account of the real service,
add the connection, and run the step in a workflow.

## Larger integrations

Read one that already does what you need, in `packages/integrations/src`:

| Folder | What it shows |
| --- | --- |
| `slack` | An `unsafe` step, errors inside a successful answer, and a list to pick from |
| `email` | Two ways to sign in, and file attachments |
| `http` | OAuth2, paging, and a trigger that watches for new data |
| `database` | A service that isn't HTTP |

A step that doesn't talk to a service belongs in `packages/nodes-core`.

## Propose it

Open an issue first, so nobody writes something that won't be merged. Then read
[CONTRIBUTING.md](../../CONTRIBUTING.md) and the
[package rules](../../packages/integrations/AGENTS.md). In the pull request, say
which service it reaches, what it sends there and what it can change.

Pertexo is open source under the [Apache License 2.0](../../LICENSE), and so is
what you contribute. You can also keep your changes to yourself.

## Next

- [Ways to extend Pertexo](extending.md)
- [The design behind integrations](../adr/095-integration-modules.md)
