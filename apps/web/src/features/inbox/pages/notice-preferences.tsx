import { QueryView } from '@/components/patterns/states/query-view';
import { useQuery } from '@tanstack/react-query';
import { SettingRow, SettingsGroup } from '@/components/patterns/settings/row';
import type { WorkspaceApiScope } from '@/lib/api/workspace-scope';
import {
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
} from '@/components/patterns/page-header';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { notificationPreferencesQueryOptions } from '../data/notice-preferences.queries';
import { NotificationScheduleEditor } from '../components/preferences/schedule-editor';
import { NotificationRoute } from '../components/preferences/route';
import {
  describePersonalChoice,
  describeSchedule,
} from '../model/email-schedule';
import { whoCan } from '@/features/workspaces/public';
import { sentenceStart } from '@/lib/format/sentence';
const defaultsHint = `${sentenceStart(whoCan('notification:manage_defaults'))} set it for everyone who hasn’t chosen.`;

export function NotificationPreferencesPage({
  scope,
  paused = false,
}: {
  scope: WorkspaceApiScope;
  /** A suspended workspace shows the choices but can't change them. */
  paused?: boolean;
}) {
  const query = useQuery(notificationPreferencesQueryOptions(scope));
  return (
    <div className="flex flex-col gap-6">
      <PageHeader>
        <div className="min-w-0">
          <PageHeaderTitle>Notifications</PageHeaderTitle>
          <PageHeaderDescription>
            Choose how often email reaches you. Your Inbox always has
            everything; alerts sent to Slack or a shared address are set up in
            Alerts.
          </PageHeaderDescription>
        </div>
      </PageHeader>
      <QueryView query={query} resource="Notification choices">
        {(data) => (
          <>
            {data.emailUnavailableReason === null ? null : (
              <Notice tone="warning">
                Email isn’t set up on this server. Ask the person running
                Pertexo to configure it. Your Inbox still works.
              </Notice>
            )}
            <NotificationRoute snapshot={data} />
            <SettingsGroup title="Email delivery">
              <SettingRow
                title="Your email"
                description={describePersonalChoice(data)}
              >
                {paused ? null : (
                  <NotificationScheduleEditor
                    scope={scope}
                    snapshot={data}
                    target="personal"
                    hint="Immediate messages are grouped within a minute. Hourly digests arrive at the next hour; daily ones in your time zone. New changes only."
                  />
                )}
              </SettingRow>
              <SettingRow
                title="Workspace default"
                description={`Members get: ${describeSchedule(data.defaults).toLowerCase()}, unless they choose their own.`}
              >
                {data.canManageDefaults && !paused ? (
                  <NotificationScheduleEditor
                    scope={scope}
                    snapshot={data}
                    target="defaults"
                    hint={defaultsHint}
                  />
                ) : (
                  <p className="text-meta text-muted-foreground">
                    {defaultsHint}
                  </p>
                )}
              </SettingRow>
            </SettingsGroup>
          </>
        )}
      </QueryView>
    </div>
  );
}
