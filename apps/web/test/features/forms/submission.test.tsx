import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw/http';
import { expect, it } from 'vitest';
import { formConfigSchema } from '@pertexo/workflow-model';
import { FormPage } from '@/features/forms/pages/published-form';
import { formQueryOptions } from '@/features/forms/data/forms.queries';
import type { FormScope } from '@/features/forms/data/forms.api';
import { createApiClient } from '@/lib/api/client';
import { createQueryClient } from '@/app/query-client';
import { mockServer } from '../../support/mock-server';
import { testFetch } from '../../support/render-app';
const publicId = '11111111-1111-4111-8111-111111111111',
  versionId = '22222222-2222-4222-8222-222222222222';
const path = `http://pertexo.test/v1/forms/${publicId}`;
const form = formConfigSchema.parse({});
function mount() {
  const scope: FormScope = {
    apiClient: createApiClient({
      fetch: testFetch,
      readCsrfToken: () => undefined,
    }),
    target: {
      kind: 'public',
      publicId,
      capability: 'a'.repeat(43),
      authority: 'b'.repeat(64),
    },
  };
  const cache = createQueryClient();
  render(
    <QueryClientProvider client={cache}>
      <FormPage scope={scope} />
    </QueryClientProvider>,
  );
  return { cache, key: formQueryOptions(scope).queryKey };
}
it('keeps the accepted plain receipt after schema changes and a later read failure', async () => {
  let unavailable = false;
  mockServer.use(
    http.get(path, () =>
      unavailable
        ? new HttpResponse(null, { status: 503 })
        : HttpResponse.json({ versionId, form }),
    ),
    http.post(`${path}/submit`, () =>
      HttpResponse.json({
        accepted: true,
        replayed: false,
        thankYouMessage: '<b>Received</b>',
      }),
    ),
  );
  const { cache, key } = mount(),
    user = userEvent.setup();
  await user.type(
    await screen.findByLabelText('Message', { exact: true }),
    'Original',
  );
  await user.click(screen.getByRole('button', { name: 'Send response' }));
  await screen.findByRole('heading', { name: 'Response sent' });
  expect(screen.getByText('<b>Received</b>', { exact: true })).toBeVisible();
  expect(document.querySelector('b')).toBeNull();
  act(() => {
    cache.setQueryData(key, {
      versionId: publicId,
      form: { ...form, title: 'New publication' },
    });
  });
  unavailable = true;
  await act(async () => {
    await cache.refetchQueries({ queryKey: key });
  });
  expect(screen.getByRole('heading', { name: 'Response sent' })).toBeVisible();
  expect(screen.getByText('<b>Received</b>', { exact: true })).toBeVisible();
  expect(
    screen.queryByText('The form could not be loaded.', { exact: false }),
  ).toBeNull();
});
it('retains an uncertain original command across a schema refresh', async () => {
  const writes: { key: string | null; body: unknown }[] = [];
  mockServer.use(
    http.get(path, () => HttpResponse.json({ versionId, form })),
    http.post(`${path}/submit`, async ({ request }) => {
      writes.push({
        key: request.headers.get('Idempotency-Key'),
        body: await request.json(),
      });
      return writes.length === 1
        ? new HttpResponse(null, { status: 503 })
        : HttpResponse.json({
            accepted: true,
            replayed: true,
            thankYouMessage: 'Original accepted message.',
          });
    }),
  );
  const { cache, key } = mount(),
    user = userEvent.setup();
  await user.type(
    await screen.findByLabelText('Message', { exact: true }),
    'Original',
  );
  await user.click(screen.getByRole('button', { name: 'Send response' }));
  await screen.findByRole('button', { name: 'Retry same response' });
  act(() => {
    cache.setQueryData(key, {
      versionId: publicId,
      form: { ...form, title: 'New publication' },
    });
  });
  await screen.findByRole('heading', { name: 'New publication' });
  await user.click(screen.getByRole('button', { name: 'Retry same response' }));
  await waitFor(() => {
    expect(writes).toHaveLength(2);
  });
  await screen.findByRole('heading', { name: 'Response sent' });
  expect(writes[1]).toEqual(writes[0]);
  expect(writes[0]?.body).toEqual({
    versionId,
    values: { message: 'Original' },
  });
  expect(
    screen.getByText('Original accepted message.', { exact: true }),
  ).toBeVisible();
});

it('keeps entered values after a definite busy response and uses a new key for a fresh attempt', async () => {
  const keys: (string | null)[] = [];
  mockServer.use(
    http.get(path, () => HttpResponse.json({ versionId, form })),
    http.post(`${path}/submit`, ({ request }) => {
      keys.push(request.headers.get('Idempotency-Key'));
      return HttpResponse.json(
        keys.length === 1
          ? {
              accepted: false,
              skipped: true,
              reason: 'concurrency_limit',
              replayed: false,
            }
          : { accepted: true, replayed: false, thankYouMessage: 'Received.' },
      );
    }),
  );
  mount();
  const user = userEvent.setup();
  await user.type(
    await screen.findByLabelText('Message', { exact: true }),
    'Keep this response',
  );
  await user.click(screen.getByRole('button', { name: 'Send response' }));
  expect(
    await screen.findByText('This workflow is busy.', { exact: false }),
  ).toBeVisible();
  expect(screen.getByLabelText('Message', { exact: true })).toHaveValue(
    'Keep this response',
  );
  expect(screen.queryByRole('heading', { name: 'Response sent' })).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Send response' }));
  await screen.findByRole('heading', { name: 'Response sent' });
  expect(keys).toHaveLength(2);
  expect(keys[1]).not.toBe(keys[0]);
});

it.each([
  ['pending', 'debounced', null, 'Accepted for later. No run has started yet.'],
  [
    'skipped',
    'deduplicated',
    'duplicate_key',
    'An event with this key was already accepted in this window.',
  ],
  [
    'refused',
    'refused',
    'coordination_full',
    'The workspace has too many pending events or active keys. Try again shortly.',
  ],
] as const)(
  'presents a %s coordinated receipt without an acceptance message or redirect',
  async (status, outcome, reason, detail) => {
    mockServer.use(
      http.get(path, () => HttpResponse.json({ versionId, form })),
      http.post(`${path}/submit`, () =>
        HttpResponse.json({
          accepted: false,
          coordinated: true,
          eventId: publicId,
          outcome,
          status,
          reason,
          replayed: false,
        }),
      ),
    );
    mount();
    const user = userEvent.setup();
    await user.type(
      await screen.findByLabelText('Message', { exact: true }),
      'Order update',
    );
    await user.click(screen.getByRole('button', { name: 'Send response' }));
    expect(await screen.findByText(detail, { exact: true })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Response sent' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Continue' })).toBeNull();
    if (status === 'refused') {
      expect(screen.getByLabelText('Message', { exact: true })).toHaveValue(
        'Order update',
      );
    } else {
      await user.click(
        screen.getByRole('button', { name: 'Send another response' }),
      );
    }
    expect(
      await screen.findByLabelText('Message', { exact: true }),
    ).toBeVisible();
  },
);

it('keeps a coordinated capacity refusal editable and sends a fresh attempt with the retained answers', async () => {
  const writes: { key: string | null; body: unknown }[] = [];
  mockServer.use(
    http.get(path, () => HttpResponse.json({ versionId, form })),
    http.post(`${path}/submit`, async ({ request }) => {
      writes.push({
        key: request.headers.get('Idempotency-Key'),
        body: await request.json(),
      });
      return HttpResponse.json(
        writes.length === 1
          ? {
              accepted: false,
              coordinated: true,
              eventId: publicId,
              outcome: 'refused',
              status: 'refused',
              reason: 'coordination_full',
              replayed: false,
            }
          : { accepted: true, replayed: false, thankYouMessage: 'Received' },
      );
    }),
  );
  mount();
  const user = userEvent.setup();
  await user.type(
    await screen.findByLabelText('Message', { exact: true }),
    'Keep my answers',
  );
  await user.click(screen.getByRole('button', { name: 'Send response' }));
  await screen.findByText(
    'The workspace has too many pending events or active keys. Try again shortly.',
  );
  expect(screen.getByLabelText('Message', { exact: true })).toHaveValue(
    'Keep my answers',
  );
  await user.click(screen.getByRole('button', { name: 'Send response' }));
  await screen.findByRole('heading', { name: 'Response sent' });
  expect(writes).toHaveLength(2);
  expect(writes[1]?.key).not.toBe(writes[0]?.key);
  expect(writes[1]?.body).toEqual(writes[0]?.body);
});

it('places a safe server field instruction on the retained response and focuses its correction', async () => {
  mockServer.use(
    http.get(path, () => HttpResponse.json({ versionId, form })),
    http.post(`${path}/submit`, () =>
      HttpResponse.json(
        {
          type: 'urn:pertexo:problem:form.invalid',
          title: 'Check the form fields',
          status: 400,
          code: 'form.invalid',
          requestId: 'field-refusal',
          errors: [
            {
              path: 'message',
              code: 'invalid_value',
              message:
                'A file is no longer available. Remove it and upload it again.',
            },
          ],
        },
        {
          status: 400,
          headers: { 'content-type': 'application/problem+json' },
        },
      ),
    ),
  );
  mount();
  const user = userEvent.setup();
  const message = await screen.findByLabelText('Message', { exact: true });
  await user.type(message, 'Retain these answers');
  await user.click(screen.getByRole('button', { name: 'Send response' }));
  expect(
    await screen.findByText(
      'A file is no longer available. Remove it and upload it again.',
    ),
  ).toBeVisible();
  expect(message).toHaveValue('Retain these answers');
  expect(message).toHaveAttribute('aria-invalid', 'true');
  expect(message).toHaveFocus();
});
