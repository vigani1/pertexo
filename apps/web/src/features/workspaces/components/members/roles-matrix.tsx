import { Fragment } from 'react';
import { CheckIcon, MinusIcon } from 'lucide-react';
import { SettingRow } from '@/components/patterns/settings/row';
import { cn } from '@/lib/class-names';
import {
  ROLE_MATRIX,
  WORKSPACE_ROLES,
  withArticle,
  type WorkspaceRole,
} from '../../model/workspace-roles';
import { ROLE_NAMES } from '../../model/role-words';

/**
 * What each role can do, with the current role highlighted.
 */
export function RolesMatrix({
  yourRole,
}: Readonly<{ yourRole: WorkspaceRole }>) {
  return (
    <SettingRow
      layout="section"
      title="What each role can do"
      description={`You’re ${withArticle(yourRole)}. Your column is highlighted.`}
    >
      <table className="w-full max-w-3xl border-collapse text-xs">
        <caption className="sr-only">Workspace role permissions</caption>
        <thead>
          <tr>
            <th scope="col" className="sr-only">
              Ability
            </th>
            {WORKSPACE_ROLES.map((role) => (
              <th
                key={role}
                scope="col"
                className={cn(
                  'px-0.5 pb-2 text-center max-sm:w-1/5 text-micro font-semibold text-subtle-foreground sm:w-20 sm:text-caption',
                  role === yourRole && 'text-accent-foreground',
                )}
              >
                {ROLE_NAMES[role]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROLE_MATRIX.map((row) => (
            <Fragment key={row.ability}>
              {/* Phones: the ability gets a line of its own above its beads,
                  instead of wrapping four lines deep beside them. The row
                  header below still names the row for screen readers. */}
              <tr
                aria-hidden="true"
                className="border-t border-border sm:hidden"
              >
                <td
                  colSpan={WORKSPACE_ROLES.length + 1}
                  className="pt-2 text-muted-foreground"
                >
                  {row.ability}
                </td>
              </tr>
              <tr className="sm:border-t sm:border-border">
                <th
                  scope="row"
                  className="py-2 pr-2 text-left font-normal text-muted-foreground max-sm:sr-only"
                >
                  {row.ability}
                </th>
                {WORKSPACE_ROLES.map((role) => {
                  const allowed = row.roles.includes(role);
                  const Mark = allowed ? CheckIcon : MinusIcon;
                  return (
                    <td
                      key={role}
                      className={cn(
                        'h-9 text-center',
                        role === yourRole && 'bg-action-soft',
                      )}
                    >
                      <Mark
                        aria-hidden="true"
                        className={cn(
                          'inline-block size-4',
                          allowed
                            ? 'text-foreground'
                            : 'text-subtle-foreground',
                        )}
                      />
                      <span className="sr-only">{allowed ? 'Yes' : 'No'}</span>
                    </td>
                  );
                })}
              </tr>
            </Fragment>
          ))}
        </tbody>
      </table>
    </SettingRow>
  );
}
