import type {
  ConnectionResponse,
  FailureNotificationDestinationResponse,
} from '@pertexo/contracts';
import type { UseQueryResult } from '@tanstack/react-query';
import { SettingsGroup } from '@/components/patterns/settings/row';
import { BellIcon, PlusIcon } from 'lucide-react';
import {
  FailedReadState,
  QueryView,
} from '@/components/patterns/states/query-view';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyActions,
  EmptyDescription,
  EmptyMedia,
  EmptyTitle,
} from '@/components/patterns/states/empty';
import { SkeletonRows } from '@/components/patterns/states/loading';
import type { FailureNotificationDestinationList } from '../data/failure-notifications.api';
import type { ChannelNames } from '../model/channel-names';
import type { DestinationMutationScope } from '../data/failure-notifications.mutations';
import { DestinationRow } from './destination-row';

/** The destinations list with its loading, failed, stale and empty states. */
export function DestinationCollection({
  query,
  items,
  connections,
  channelNames,
  scope,
  canManage,
  onAdd,
  onEdit,
}: Readonly<{
  query: UseQueryResult<FailureNotificationDestinationList>;
  items: readonly FailureNotificationDestinationResponse[];
  connections: readonly ConnectionResponse[];
  channelNames: ChannelNames;
  scope: DestinationMutationScope;
  canManage: boolean;
  onAdd: () => void;
  onEdit: (destinationId: string) => void;
}>) {
  return (
    <QueryView
      query={query}
      resource="Alert destinations"
      loading={<SkeletonRows label="Loading alert destinations" rows={2} />}
      error={(failed) => (
        <FailedReadState
          title="Alert destinations couldn’t be loaded"
          {...failed}
        />
      )}
      isEmpty={() => items.length === 0}
      empty={
        <Empty>
          <EmptyMedia>
            <BellIcon aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>No alert destinations yet</EmptyTitle>
          <EmptyDescription>
            {canManage
              ? 'Add a Slack or email destination, then select it under When it fails in Workflow Settings.'
              : 'A workspace administrator can add Slack or email destinations for workflow failures.'}
          </EmptyDescription>
          {canManage ? (
            <EmptyActions>
              <Button type="button" variant="primary" onClick={onAdd}>
                <PlusIcon data-icon="inline-start" aria-hidden="true" />
                Add destination
              </Button>
            </EmptyActions>
          ) : null}
        </Empty>
      }
    >
      {() => (
        <SettingsGroup title="Alert destinations">
          {items.map((destination) => (
            <DestinationRow
              key={destination.id}
              scope={scope}
              destination={destination}
              connections={connections}
              channelNames={channelNames}
              canManage={canManage}
              onEdit={onEdit}
            />
          ))}
        </SettingsGroup>
      )}
    </QueryView>
  );
}
