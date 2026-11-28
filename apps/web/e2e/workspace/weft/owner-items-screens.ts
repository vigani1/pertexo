import { createWorkflowInputCaseTag } from '@pertexo/contracts';
import { openAssistant } from '../../workflow-editor/actions';
import { installAssistantProposal } from '../core-flow-assistant-fixture';
import { chooseTestAction } from '../../support/fixtures';
import { workflowSummary } from '../../workflow-editor/support';
import type { Page } from '@playwright/test';
import {
  editorUrl,
  workflowId,
  workspaceId,
} from '../../workflow-editor/support';
import { installWorkflowTabRoutes } from './workflow-data';
import type { Screen } from './screens';

const hub = editorUrl.replace(/\/$/u, '');

export const ownerItemsScreens: readonly Screen[] = [
  {
    name: 'draft-assistant',
    path: hub,
    prepare: installAssistantProposal,
    open: async (page) => {
      await openAssistant(page);
      const panel = page.getByRole('complementary', { name: 'Assistant' });
      await panel
        .getByLabel('What should the workflow do?')
        .fill('Send a note to Finance.');
      await panel.getByRole('button', { name: 'Send to model' }).click();
    },
    ready: (page) => page.getByRole('heading', { name: 'Draft changes' }),
  },
  {
    name: 'webhook-regenerate',
    path: `${hub}/triggers`,
    open: confirmWebhookRegeneration,
    ready: (page) =>
      page.getByRole('dialog', { name: 'Regenerate webhook address?' }),
  },
  {
    name: 'webhook-reveal',
    path: `${hub}/triggers`,
    open: async (page) => {
      await confirmWebhookRegeneration(page);
      await page
        .getByRole('dialog', { name: 'Regenerate webhook address?' })
        .getByRole('button', { name: 'Regenerate address' })
        .click();
    },
    ready: (page) => page.getByRole('button', { name: 'Copy webhook address' }),
  },
  {
    name: 'draft-test-input-cases',
    path: hub,
    prepare: async (page) => {
      const api = `**/v1/workspaces/${workspaceId}/workflows/${workflowId}`;
      await page.route(api, (route) =>
        route.fulfill({ json: workflowSummary('Invoice intake') }),
      );
      await page.route(`${api}/input-cases?**`, (route) =>
        route.fulfill({ json: { items: [] } }),
      );
      await page.route(`${api}/draft/tests/prepare`, (route) =>
        route.fulfill({
          json: { draftRevision: 1, samples: [], effectfulSteps: [] },
        }),
      );
    },
    open: async (page) => {
      await chooseTestAction(page, 'Test workflow');
      await page.getByRole('button', { name: 'New input case' }).click();
    },
    ready: (page) =>
      page
        .getByRole('dialog', { name: 'Test workflow' })
        .getByLabel('Case name'),
  },
  {
    name: 'published-run-input-case',
    path: hub,
    prepare: async (page) => {
      await installWorkflowTabRoutes(page, 'manual-only');
      const api = `**/v1/workspaces/${workspaceId}/workflows/${workflowId}/input-cases`;
      const id = '50000000-0000-4000-8000-000000000010';
      const record = {
        id,
        workspaceId,
        workflowId,
        revision: 1,
        name: 'Sample invoice',
        representationTag: createWorkflowInputCaseTag(id, 1),
        createdAt: '2026-11-28T10:00:00.000Z',
        updatedAt: '2026-11-28T10:00:00.000Z',
      };
      await page.route(`${api}?**`, (route) =>
        route.fulfill({ json: { items: [record] } }),
      );
      await page.route(`${api}/${id}`, (route) =>
        route.fulfill({
          headers: { ETag: record.representationTag },
          json: { case: { ...record, input: { invoice: 'SAMPLE-01' } } },
        }),
      );
    },
    open: async (page) => {
      await page
        .getByRole('button', { name: 'Test and run actions', exact: true })
        .click();
      await page
        .getByRole('menuitem', { name: 'Run with input…', exact: true })
        .click();
      await page.getByRole('button', { name: 'Load Sample invoice' }).click();
    },
    ready: (page) => page.getByText(/with “Sample invoice”/u),
  },
];

async function confirmWebhookRegeneration(page: Page) {
  await page
    .getByRole('article', { name: 'Webhook: New invoice' })
    .getByText('Manage', { exact: true })
    .click();
  await page.getByRole('button', { name: 'Regenerate address' }).click();
}
