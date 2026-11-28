import { users, workspaceMemberships } from '@pertexo/database/schema';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { QueryBuilder, type AnyPgColumn } from 'drizzle-orm/pg-core';

export function workflowMemberName(
  workspaceId: AnyPgColumn,
  userId: AnyPgColumn,
) {
  const member = new QueryBuilder()
    .select({ name: users.displayName })
    .from(workspaceMemberships)
    .innerJoin(
      users,
      and(
        eq(users.id, workspaceMemberships.userId),
        eq(users.status, 'active'),
      ),
    )
    .where(
      and(
        eq(workspaceMemberships.workspaceId, workspaceId),
        eq(workspaceMemberships.userId, userId),
        inArray(workspaceMemberships.status, ['active', 'suspended']),
      ),
    );
  return sql<string | null>`(${member})`;
}
