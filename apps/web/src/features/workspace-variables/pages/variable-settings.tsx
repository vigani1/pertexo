import { useState } from 'react';
import { VariableUsageDialog } from '../components/variable-usage';
import { useQuery } from '@tanstack/react-query';
import type {
  AccessibleWorkspace,
  WorkspaceVariablesResponse,
} from '@pertexo/contracts';
import { WORKSPACE_VARIABLE_LIMITS } from '@pertexo/workflow-model';
import {
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
} from '@/components/patterns/page-header';
import { COLLAPSED_LIST_COUNT } from '@/components/patterns/lists/show-all';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/input';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { QueryView } from '@/components/patterns/states/query-view';
import { variablesQueryOptions } from '../data/variables.queries';
import type { WorkspaceApiScope } from '@/lib/api/workspace-scope';
import { VariablesEditor } from '../components/variables-editor';
import { variableMatches, variableRows } from '../model/variable-draft';
import { Disclosure } from '@/components/ui/disclosure';
import { whoCan } from '@/features/workspaces/public';
import { FORMAT_LOCALE } from '@/lib/format/locale';

function VariableFilter({
  value,
  onChange,
}: Readonly<{ value: string; onChange: (value: string) => void }>) {
  return (
    <div className="relative w-full sm:w-64">
      <SearchInput
        aria-label="Filter variables"
        placeholder="Filter by name or value"
        value={value}
        onChange={(event) => {
          onChange(event.currentTarget.value);
        }}
      />
    </div>
  );
}

/** What members who can't change shared variables see. */
function ReadOnlyVariables({
  snapshot,
  filter,
  onInspect,
}: Readonly<{
  snapshot: WorkspaceVariablesResponse;
  filter: string;
  onInspect: (name: string) => void;
}>) {
  return (
    <>
      <Notice>
        Only {whoCan('variable:manage')} in an active workspace can change
        shared variables.
      </Notice>
      <dl className="divide-y divide-border">
        {variableRows(snapshot.values, snapshot.descriptions)
          .filter((row) => variableMatches(row, filter))
          .map(({ name, value, description }) => (
            <div
              key={name}
              className="flex min-w-0 flex-col gap-1 py-3 sm:flex-row sm:gap-6"
            >
              <dt className="min-w-0 font-mono text-sm [overflow-wrap:anywhere]">
                {name}
              </dt>
              <dd className="break-words whitespace-pre-wrap text-sm">
                <p>{value}</p>
                {description === '' ? null : (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {description}
                  </p>
                )}
              </dd>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  onInspect(name);
                }}
              >
                References
              </Button>
            </div>
          ))}
      </dl>
      {Object.keys(snapshot.values).length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No workspace variables configured.
        </p>
      ) : null}
    </>
  );
}

export function WorkspaceVariablesPage({
  scope,
  workspace,
}: Readonly<{ scope: WorkspaceApiScope; workspace: AccessibleWorkspace }>) {
  const [inspected, setInspected] = useState<string>();
  const [filter, setFilter] = useState('');
  const query = useQuery(variablesQueryOptions(scope));
  const editable =
    workspace.status === 'active' &&
    workspace.capabilities.includes('variable:manage');
  const filterControl = (snapshot: WorkspaceVariablesResponse) =>
    Object.keys(snapshot.values).length > COLLAPSED_LIST_COUNT ? (
      <VariableFilter value={filter} onChange={setFilter} />
    ) : null;
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader>
        <div className="min-w-0">
          <PageHeaderTitle>Variables</PageHeaderTitle>
          <PageHeaderDescription>
            Values every member and workflow can read, as{' '}
            <code translate="no">$vars.NAME</code> in a step’s mappings. A run
            keeps the values it started with. Secrets belong in Connections.
          </PageHeaderDescription>
          <Disclosure
            className="mt-2"
            summary="Limits"
            contentClassName="text-xs"
            appearance={{ size: 'xs' }}
          >
            <p className="max-w-lg leading-relaxed">
              Up to {WORKSPACE_VARIABLE_LIMITS.count} names,{' '}
              {WORKSPACE_VARIABLE_LIMITS.textCharacters.toLocaleString(
                FORMAT_LOCALE,
              )}{' '}
              characters per text value and{' '}
              {WORKSPACE_VARIABLE_LIMITS.bytes / 1024} KB in all. A replay, a
              recovery or a child workflow keeps the values its run started
              with.
            </p>
          </Disclosure>
        </div>
      </PageHeader>
      <QueryView query={query} resource="Workspace variables">
        {(snapshot) =>
          editable ? (
            <VariablesEditor
              scope={scope}
              snapshot={snapshot}
              filter={filter}
              filterControl={filterControl(snapshot)}
            />
          ) : (
            <>
              {filterControl(snapshot)}
              <ReadOnlyVariables
                snapshot={snapshot}
                filter={filter}
                onInspect={setInspected}
              />
            </>
          )
        }
      </QueryView>
      {inspected === undefined ? null : (
        <VariableUsageDialog
          scope={scope}
          name={inspected}
          onClose={() => {
            setInspected(undefined);
          }}
        />
      )}
    </div>
  );
}
