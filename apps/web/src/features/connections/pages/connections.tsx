import { useConnectionDefinitions } from '@/features/catalog/public';
import { connectionDefinition } from '../model/connection-providers';
import { useConnectionReadScope } from '../data/connection-read-scope';
import {
  isWorkspaceBrowsable,
  roleLimitSentence,
  whoCan,
} from '@/features/workspaces/public';
import {
  FailedReadState,
  QueryView,
} from '@/components/patterns/states/query-view';
import { SkeletonRows } from '@/components/patterns/states/loading';
import type {
  AccessibleWorkspace,
  UserProfileResponse,
} from '@pertexo/contracts';
import { useInfiniteQuery } from '@tanstack/react-query';
import { PlugIcon, PlusIcon } from 'lucide-react';
import { useState, type ComponentProps } from 'react';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderMeta,
  PageHeaderTitle,
} from '@/components/patterns/page-header';
import { UnavailablePage } from '@/components/patterns/states/unavailable-page';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyDescription,
  EmptyMedia,
  EmptyTitle,
} from '@/components/patterns/states/empty';
import { StatusMark } from '@/components/patterns/status/status-mark';
import type { ApiClient } from '@/lib/api/client';
import { isApiError } from '@/lib/api/error';
import { AddConnectionSheet } from '../components/add-connection/sheet';
import { ConnectionCollection } from '../components/connection-collection';
import { ConnectionDetail } from '../components/detail/panel';
import { ListDetail } from '@/components/patterns/lists/list-detail';
import { ProviderSockets } from '../components/provider-sockets';
import { connectionsInfiniteQueryOptions } from '../data/connections.queries';
import { isReadAccessLost } from '@/lib/api/read-denial';
import type { ConnectionsSearch } from '../model/connections-search';
import { sentenceStart } from '@/lib/format/sentence';
import {
  countByStatus,
  type ConnectionCounts,
} from '../model/connection-counts';

/** The title, how many connections work, and Add for people who manage them. */
function ConnectionsHeader({
  counts,
  hasConnections,
  canManage,
  onAdd,
}: Readonly<{
  counts: ConnectionCounts;
  hasConnections: boolean;
  canManage: boolean;
  onAdd: () => void;
}>) {
  return (
    <PageHeader>
      <div>
        <PageHeaderTitle>Connections</PageHeaderTitle>
        <p className="mt-3 max-w-[60ch] text-sm text-muted-foreground">
          Steps such as HTTP request, Send Slack message, Send email and HMAC
          signature pick a connection, and so do Slack and email alerts. Secrets
          are stored encrypted and never shown again.
        </p>
        {hasConnections ? (
          <PageHeaderMeta>
            <span>
              <b className="text-foreground">{counts.active}</b> active
            </span>
            {counts.reconnect > 0 ? (
              <StatusMark tone="attention">
                {counts.reconnect} needs reconnecting
              </StatusMark>
            ) : null}
          </PageHeaderMeta>
        ) : null}
      </div>
      {canManage ? (
        <PageHeaderActions>
          <Button type="button" variant="primary" onClick={onAdd}>
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            Add connection
          </Button>
        </PageHeaderActions>
      ) : null}
    </PageHeader>
  );
}

/** The list, or why there is none: it failed to load, or nothing is connected. */
function ConnectionsBody({
  connections,
  items,
  canManage,
  onConnect,
  ...collection
}: Readonly<
  Omit<ComponentProps<typeof ConnectionCollection>, 'query'> & {
    connections: ComponentProps<typeof ConnectionCollection>['query'];
    onConnect: ComponentProps<typeof ProviderSockets>['onConnect'];
  }
>) {
  return (
    <QueryView
      query={connections}
      resource="Connections"
      loading={<SkeletonRows label="Loading connections" />}
      error={(failed) => (
        <FailedReadState title="Connections couldn’t be loaded" {...failed} />
      )}
      isEmpty={() =>
        collection.view === 'current' &&
        items.length === 0 &&
        !connections.hasNextPage
      }
      empty={
        <Empty>
          <EmptyMedia treatment="symbol">
            <PlugIcon aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Nothing connected yet</EmptyTitle>
          <EmptyDescription>
            {canManage
              ? 'Choose a service to make it available to your workflows.'
              : `${sentenceStart(whoCan('connection:manage'))} can connect Slack, HTTPS APIs and email here.`}
          </EmptyDescription>
          {canManage ? (
            <div className="mt-3 w-full">
              <ProviderSockets onConnect={onConnect} />
            </div>
          ) : null}
        </Empty>
      }
    >
      {() => (
        <ConnectionCollection
          query={connections}
          items={items}
          canManage={canManage}
          {...collection}
        />
      )}
    </QueryView>
  );
}

/**
 * Where Pertexo plugs into Slack, HTTPS APIs and email — and whether each
 * connection still works. Lenses (add, detail) and the revoked view are URL
 * state owned by the route.
 */
type ConnectionsPageProps = Readonly<{
  apiClient: ApiClient;
  user: UserProfileResponse;
  workspace: AccessibleWorkspace;
  search: ConnectionsSearch;
  onSearchChange: (next: ConnectionsSearch) => void;
}>;

export function ConnectionsPage(props: ConnectionsPageProps) {
  return (
    <ConnectionsSession
      key={`${props.user.id}:${props.workspace.id}:${props.workspace.status}:${props.workspace.capabilities.join(',')}`}
      {...props}
    />
  );
}

function ConnectionsSession({
  apiClient,
  user,
  workspace,
  search,
  onSearchChange,
}: ConnectionsPageProps) {
  const [sharingLocked, setSharingLocked] = useState(false);
  const canRead = workspace.capabilities.includes('connection:read');
  const canBrowse = canRead && isWorkspaceBrowsable(workspace);
  const canTest = workspace.capabilities.includes('connection:use');
  const canManage = workspace.capabilities.includes('connection:manage');
  const canReadUsage = workspace.capabilities.includes('workflow:read');
  useConnectionReadScope({
    userId: user.id,
    workspaceId: workspace.id,
    canBrowse,
    canReadUsage,
  });
  const connections = useInfiniteQuery({
    ...connectionsInfiniteQueryOptions(apiClient, user.id, workspace.id),
    enabled: canBrowse,
  });
  const scope = { apiClient, userId: user.id, workspaceId: workspace.id };
  const items = connections.data?.pages.flatMap((page) => page.items) ?? [];
  const counts = countByStatus(items);
  const definitions = useConnectionDefinitions();

  const unavailable = unavailableCopy({
    canBrowse,
    role: workspace.role,
    error: connections.isError ? connections.error : undefined,
  });
  if (unavailable !== undefined)
    return <UnavailablePage heading="Connections" {...unavailable} />;

  const openAdd = (add: NonNullable<ConnectionsSearch['add']>) => {
    onSearchChange({ ...search, add });
  };
  const withoutLens = {
    ...(search.view === undefined ? {} : { view: search.view }),
  };

  const visible = items.filter((item) =>
    search.view === 'revoked'
      ? item.status === 'revoked'
      : item.status !== 'revoked',
  );
  const chosenId = search.connection ?? visible[0]?.id;

  return (
    <div className="flex flex-col gap-10">
      <ConnectionsHeader
        counts={counts}
        hasConnections={items.length > 0}
        canManage={canManage}
        onAdd={() => {
          openAdd('any');
        }}
      />

      <ListDetail
        showing={search.connection === undefined ? 'list' : 'detail'}
        backLabel="All connections"
        backDisabled={sharingLocked}
        onBack={() => {
          onSearchChange(withoutLens);
        }}
        list={
          <ConnectionsBody
            connections={connections}
            items={items}
            revokedCount={counts.revoked}
            canManage={canManage}
            onConnect={openAdd}
            view={search.view === 'revoked' ? 'revoked' : 'current'}
            onViewChange={(view) => {
              if (sharingLocked) return;
              onSearchChange(view === 'revoked' ? { view: 'revoked' } : {});
            }}
            selectedId={chosenId}
            onOpen={(connection) => {
              if (sharingLocked) return;
              onSearchChange({ ...withoutLens, connection });
            }}
          />
        }
        detail={
          chosenId === undefined ? null : (
            <ConnectionDetail
              scope={scope}
              onCloseLockChange={setSharingLocked}
              connectionId={chosenId}
              placeholder={items.find((item) => item.id === chosenId)}
              permissions={{
                canTest,
                canManage,
                canReadUsage,
                canFollow: workspace.status === 'active',
              }}
            />
          )
        }
      />
      {canManage ? (
        <AddConnectionSheet
          scope={scope}
          workspaceName={workspace.name}
          request={
            search.add === 'any' ||
            connectionDefinition(definitions, search.add) !== undefined
              ? search.add
              : undefined
          }
          onClose={() => {
            onSearchChange(withoutLens);
          }}
        />
      ) : null}
    </div>
  );
}

/** Why the page can't show connections, if it can't. */
function unavailableCopy({
  canBrowse,
  role,
  error,
}: Readonly<{
  canBrowse: boolean;
  role: AccessibleWorkspace['role'];
  error: unknown;
}>): Readonly<{ title: string; description: string }> | undefined {
  if (!canBrowse)
    return {
      title: 'Connections are unavailable',
      description: roleLimitSentence(
        role,
        'connection:read',
        'see this workspace’s connections',
      ),
    };
  if (isApiError(error) && error.problem?.code === 'connection.not_configured')
    return {
      title: 'Connections need server configuration',
      description:
        'This server has no connection encryption provider configured. Enable local connection encryption for development, or configure AWS KMS on the server. Alerts need a connection too.',
    };
  if (error !== undefined && isReadAccessLost(error))
    return {
      title: 'Connections are unavailable',
      description:
        'This workspace’s connections don’t exist, or you don’t have access to them.',
    };
  return undefined;
}
