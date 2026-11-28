import { randomUUID } from 'node:crypto';
import { copyFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import {
  MIGRATIONS_DIRECTORY,
  migrateDatabase,
} from '../../../src/migrations/migrate-database.js';
import { seedWorkflow, withDatabase } from './upgrade-fixture.js';

const migration = '0016_workflow_owned_input_cases.sql';

it('preserves case identities, revisions and JSON when removing the version binding', async () => {
  await withDatabase(
    async ({ admin, config, directory }) => {
      const { ownerId, workspaceId, workflowId } = await seedWorkflow(admin);
      const versionId = randomUUID();
      const caseId = randomUUID();
      const checksum = `wf:sha256:${'a'.repeat(64)}`;
      const createdAt = new Date('2026-01-01T12:00:00Z');
      const updatedAt = new Date('2026-01-02T12:00:00Z');
      await admin.query(
        `insert into app.workflow_versions
       (id,workspace_id,workflow_id,version_number,graph_json,checksum,executable_json,published_by)
       values ($1,$2,$3,1,'{}',$4,'{}',$5)`,
        [versionId, workspaceId, workflowId, checksum, ownerId],
      );
      await admin.query(
        `insert into app.workflow_input_cases
       (id,workspace_id,workflow_id,workflow_version_id,version_checksum,name,revision,created_at,updated_at)
       values ($1,$2,$3,$4,$5,'Retained case',2,$6,$7)`,
        [
          caseId,
          workspaceId,
          workflowId,
          versionId,
          checksum,
          createdAt,
          updatedAt,
        ],
      );
      const payloads = [
        {
          input: '{"order":1}',
          expectations: '{"assertions":[],"outcome":"succeeds"}',
        },
        {
          input: '{"order":2}',
          expectations: '{"assertions":[],"outcome":"fails"}',
        },
      ];
      for (const [index, { input, expectations }] of payloads.entries())
        await admin.query(
          `insert into app.workflow_input_case_payloads
         (workspace_id,case_id,revision,input,expectations,canonical_bytes)
         values ($1,$2,$3,$4,$5,octet_length($4::text)+octet_length($5::text))`,
          [workspaceId, caseId, index + 1, input, expectations],
        );

      await copyFile(
        join(MIGRATIONS_DIRECTORY, migration),
        join(directory, migration),
      );
      await migrateDatabase(config, directory);

      const { rows } = await admin.query(
        `select c.id, c.workspace_id, c.workflow_id, c.name,
                c.revision as case_revision, c.created_at, c.updated_at,
                p.revision, p.input, p.expectations
       from app.workflow_input_cases c
       join app.workflow_input_case_payloads p on p.workspace_id=c.workspace_id and p.case_id=c.id
       where c.id=$1 order by p.revision`,
        [caseId],
      );
      expect(rows).toEqual(
        payloads.map((payload, index) => ({
          id: caseId,
          workspace_id: workspaceId,
          workflow_id: workflowId,
          name: 'Retained case',
          case_revision: 2,
          created_at: createdAt,
          updated_at: updatedAt,
          revision: index + 1,
          ...payload,
        })),
      );
      await expect(
        admin.query(
          'delete from app.workflow_versions where id=$1 returning id',
          [versionId],
        ),
      ).resolves.toMatchObject({ rows: [{ id: versionId }] });
    },
    { before: migration },
  );
});
