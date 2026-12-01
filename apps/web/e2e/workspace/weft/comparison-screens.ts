import type { Screen } from './screens';
import { createWorkspaceFixture } from '../../../test/support/fixtures/identity';
import { approvalId, installCoreFlowRoutes } from '../core-flow-layout-fixture';
import { workspaceId } from '../../workflow-editor/support';
import { installUsageReview } from './settings-data';
import { connections } from './workspace-data';

const root = `/w/${workspaceId}`;

export const comparisonScreens: readonly Screen[] = [
  {
    name: 'approval-fjord',
    path: `${root}/approvals/${approvalId}`,
    prepare: (page) => installCoreFlowRoutes(page, { live: true }),
    ready: (page) => page.getByRole('heading', { name: /^Pay Fjord/u }),
  },
  {
    name: 'workspace-picker-lifecycle',
    path: '/workspaces',
    prepare: async (page) => {
      const items = [
        createWorkspaceFixture({
          id: workspaceId,
          name: 'Northwind Ops',
          capabilities: ['workspace:read'],
        }),
        createWorkspaceFixture({
          id: '70000000-0000-4000-8000-000000000001',
          name: 'Northwind Staging',
          role: 'builder',
          status: 'suspended',
          capabilities: ['workspace:read'],
        }),
        createWorkspaceFixture({
          id: '70000000-0000-4000-8000-000000000002',
          name: 'Hale & Rowe Logistics',
          role: 'owner',
          status: 'pending_deletion',
          capabilities: ['workspace:read', 'workspace:manage'],
        }),
      ];
      await page.route('**/v1/workspaces?**', (route) =>
        route.fulfill({ json: { items, nextCursor: null } }),
      );
    },
    ready: (page) =>
      page.getByRole('button', { name: /Restore.*Hale & Rowe Logistics/u }),
  },
  {
    name: 'connection-reconnect',
    path: `${root}/connections?connection=${connections[1]?.id ?? ''}`,
    ready: (page) => page.getByText('This connection needs reconnecting.'),
  },
  {
    name: 'settings-edit-name',
    path: `${root}/settings`,
    open: async (page) => {
      await page.getByRole('button', { name: 'Rename workspace' }).click();
    },
    ready: (page) => page.getByRole('textbox', { name: 'Workspace name' }),
  },
  {
    name: 'usage-dense',
    path: `${root}/settings/usage`,
    prepare: (page) => installUsageReview(page, 'dense'),
    ready: (page) => page.getByRole('link', { name: 'View failed runs' }),
  },
  {
    name: 'usage-quiet',
    path: `${root}/settings/usage`,
    prepare: (page) => installUsageReview(page, 'quiet'),
    ready: (page) =>
      page
        .getByRole('region', { name: 'Runs per day' })
        .getByText('No runs in this period.', { exact: true }),
  },
];
