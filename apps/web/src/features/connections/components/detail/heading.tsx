import type { ConnectionResponse } from '@pertexo/contracts';
import { LockIcon } from 'lucide-react';
import { useConnectionDefinitions } from '@/features/catalog/public';
import { describeConnectionKind } from '../../model/connection-providers';
import { ProviderTile } from '../provider-tile';

/** The open connection's name, what it is and who can use it. */
export function ConnectionHeading({
  connection,
}: Readonly<{ connection: ConnectionResponse }>) {
  const definitions = useConnectionDefinitions();
  return (
    <header className="flex items-center gap-3">
      <ProviderTile provider={connection.providerKey} size="lg" />
      <div className="min-w-0">
        <h2
          id="connection-name"
          className="truncate font-heading text-2xl font-semibold"
        >
          {connection.name}
        </h2>
        <p className="text-meta text-subtle-foreground">
          {describeConnectionKind(
            definitions,
            connection.providerKey,
            connection.authType,
          )}
          , stored encrypted
        </p>
        {connection.accessMode === 'restricted' ? (
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <LockIcon aria-hidden="true" className="size-3" />
            Only chosen people can use it
          </p>
        ) : null}
      </div>
    </header>
  );
}
