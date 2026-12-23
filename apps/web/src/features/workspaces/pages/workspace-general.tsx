import {
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
} from '@/components/patterns/page-header';
import type {
  AccessibleWorkspace,
  UserProfileResponse,
} from '@pertexo/contracts';
import { useState, type ReactNode } from 'react';
import { CopyButton } from '@/components/ui/copy-button';
import type { ApiClient } from '@/lib/api/client';
import { formatDate, formatDateTime } from '@/lib/format/time';
import { SettingRow, SettingsGroup } from '@/components/patterns/settings/row';
import { WorkspaceLifecycleControls } from '../components/settings/workspace-danger-zone';
import { WorkspaceLeave } from '../components/settings/workspace-leave';
import { WorkspaceNameField } from '../components/settings/workspace-name-field';
import { WorkspaceAccess } from '../components/settings/workspace-access';
import { WorkspaceMark } from '../components/shell/workspace-mark';
import { ROLE_SUMMARIES, withArticle } from '../model/workspace-roles';

/**
 * Workspace settings: its identity (the name edited in place), what lives in
 * it, what your role lets you do, then deleting and leaving behind a clearly
 * fenced danger zone.
 */
export function WorkspaceGeneralPage({
  apiClient,
  user,
  workspace,
  onWorkspaceChanged,
  onLeft,
  assistantSettings,
  automaticPauseSettings,
}: Readonly<{
  apiClient: ApiClient;
  user: UserProfileResponse;
  workspace: AccessibleWorkspace;
  assistantSettings?: ReactNode;
  automaticPauseSettings?: ReactNode;
  onWorkspaceChanged: () => void | Promise<void>;
  /** The person left; their sessions have ended. */
  onLeft: () => void | Promise<void>;
}>) {
  const canManage = workspace.capabilities.includes('workspace:manage');
  // The name as it's being typed: the mark is woven from it live.
  const [draftName, setDraftName] = useState<string>();
  const markName =
    draftName === undefined || draftName.trim() === ''
      ? workspace.name
      : draftName.trim();
  const workspaceUrl = `${window.location.origin}/w/${workspace.id}`;
  return (
    <div className="flex flex-col gap-11">
      <PageHeader>
        <div className="min-w-0">
          <PageHeaderTitle>General</PageHeaderTitle>
          <PageHeaderDescription className="wrap-anywhere">
            What {workspace.name} is called, who you are in it and how it
            behaves by default. Created{' '}
            <time
              dateTime={workspace.createdAt}
              title={formatDateTime(workspace.createdAt)}
            >
              {formatDate(workspace.createdAt)}
            </time>
            .
          </PageHeaderDescription>
        </div>
      </PageHeader>

      <SettingsGroup title="How it’s known">
        <SettingRow
          title="Name"
          description="Everyone in the workspace sees it."
          action={
            <>
              <WorkspaceMark
                name={markName}
                size="list"
                editing={draftName !== undefined}
              />
              <WorkspaceNameField
                apiClient={apiClient}
                userId={user.id}
                workspace={workspace}
                nameClassName="text-sm font-semibold wrap-anywhere"
                onDraftChange={setDraftName}
                onWorkspaceChanged={() => {
                  void onWorkspaceChanged();
                }}
              />
            </>
          }
        />
        <SettingRow
          title="Handle"
          description="Its short, unique name. Renaming the workspace doesn’t change it."
          action={
            <CopyableValue
              value={workspace.slug}
              label="Copy workspace handle"
            />
          }
        />
        <SettingRow
          title="Workspace URL"
          description="The address of this workspace in Pertexo."
          action={
            <CopyableValue value={workspaceUrl} label="Copy workspace URL" />
          }
        />
        <SettingRow
          title="Workspace ID"
          description="What support and the API ask for."
          action={
            <CopyButton
              value={workspace.id}
              display={workspace.id}
              label="Copy workspace ID"
            />
          }
        />
      </SettingsGroup>

      <SettingsGroup title="Your access">
        <SettingRow
          title={`You’re ${withArticle(workspace.role)}`}
          description={ROLE_SUMMARIES[workspace.role]}
          action={<WorkspaceAccess workspace={workspace} />}
        />
      </SettingsGroup>

      {assistantSettings}
      {automaticPauseSettings === undefined ? null : (
        <SettingsGroup title="Automatic pause">
          {automaticPauseSettings}
        </SettingsGroup>
      )}
      {canManage || workspace.status === 'active' ? (
        <SettingsGroup title="Hard to undo">
          {workspace.status === 'active' ? (
            <WorkspaceLeave
              apiClient={apiClient}
              workspace={workspace}
              onLeft={onLeft}
            />
          ) : null}
          {canManage ? (
            <WorkspaceLifecycleControls
              apiClient={apiClient}
              workspace={workspace}
              userId={user.id}
              onCompleted={onWorkspaceChanged}
            />
          ) : null}
        </SettingsGroup>
      ) : null}
    </div>
  );
}

/** Shown whole, wrapping on a phone, with the copy button beside it. */
function CopyableValue({
  value,
  label,
}: Readonly<{ value: string; label: string }>) {
  return (
    <span className="flex min-w-0 items-center gap-1">
      <span className="min-w-0 font-mono text-xs wrap-anywhere text-muted-foreground">
        {value}
      </span>
      <CopyButton value={value} label={label} className="shrink-0" />
    </span>
  );
}
