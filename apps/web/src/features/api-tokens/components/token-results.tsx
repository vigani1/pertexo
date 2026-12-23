import {
  Empty,
  EmptyDescription,
  EmptyMedia,
  EmptyTitle,
} from '@/components/patterns/states/empty';
import { KeyRoundIcon } from 'lucide-react';
import { LoadMore } from '@/components/patterns/lists/load-more';
import { QueryView } from '@/components/patterns/states/query-view';
import type {
  InfiniteData,
  UseInfiniteQueryResult,
} from '@tanstack/react-query';
import type {
  ApiTokenListResponse,
  ApiTokenMetadata,
} from '@pertexo/contracts';
import { Skeleton } from '@/components/ui/skeleton';
import { TokenList } from './token-list';

export function TokenResults({
  query,
  onRevoke,
}: Readonly<{
  query: UseInfiniteQueryResult<InfiniteData<ApiTokenListResponse>>;
  onRevoke?: (token: ApiTokenMetadata) => void;
}>) {
  return (
    <>
      <QueryView
        query={query}
        resource="API tokens"
        loading={<Skeleton className="h-24 w-full" />}
        isEmpty={(data) => data.pages.every((page) => page.items.length === 0)}
        empty={
          <Empty>
            <EmptyMedia>
              <KeyRoundIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>No API tokens yet</EmptyTitle>
            <EmptyDescription>
              Each script or tool gets its own token, with only the scopes it
              needs.
            </EmptyDescription>
          </Empty>
        }
      >
        {(data) => (
          <TokenList
            tokens={data.pages.flatMap((page) => page.items)}
            {...(onRevoke === undefined ? {} : { onRevoke })}
          />
        )}
      </QueryView>
      <LoadMore
        subject="tokens"
        label="Load more tokens"
        hasNextPage={query.hasNextPage}
        loading={query.isFetchingNextPage}
        failed={query.isFetchNextPageError}
        error={query.error}
        onLoadMore={() => void query.fetchNextPage()}
      />
    </>
  );
}
