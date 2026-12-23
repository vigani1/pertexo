import { BellIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { NoticeSubscription } from '@pertexo/contracts';
import type { WorkspaceApiScope } from '@/lib/api/workspace-scope';
import { useNotificationSubscriptionSave } from '../../data/notice-preferences.mutations';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldLabel as Label } from '@/components/ui/field';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { QueryView } from '@/components/patterns/states/query-view';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetBody,
  SheetClose,
  SheetFooter,
} from '@/components/ui/sheet';
import { notificationSubscriptionQueryOptions } from '../../data/notice-preferences.queries';
import type { NoticeSubject } from '../../data/notice-preferences.api';
import { NotificationSaveFeedback } from './feedback';
function SubscriptionEditor({
  scope,
  subject,
  snapshot,
}: {
  scope: WorkspaceApiScope;
  subject: NoticeSubject;
  snapshot: NoticeSubscription;
}) {
  const id = useId();
  const cache = useQueryClient();
  const [draft, setDraft] = useState(snapshot);
  const [saved, setSaved] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [error, setError] = useState<string>();
  const command = useNotificationSubscriptionSave(
    scope,
    subject,
    (accepted) => {
      setDraft(accepted);
      setSaved(true);
    },
  );
  const locked = command.pending || command.uncertain || reloading;
  const changed =
    draft.followed !== snapshot.followed || draft.muted !== snapshot.muted;
  async function reload() {
    setReloading(true);
    try {
      const latest = await cache.query(
        notificationSubscriptionQueryOptions(scope, subject),
      );
      setDraft(latest);
      setSaved(false);
      setError(undefined);
      command.reset();
    } catch {
      setError('Current choices could not be loaded. Your edits are kept.');
    } finally {
      setReloading(false);
    }
  }
  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        void command.send({
          expectedRevision: draft.revision,
          followed: draft.followed,
          muted: draft.muted,
        });
      }}
    >
      <SheetBody className="flex flex-col gap-4">
        {subject.subjectKind === 'workflow' ? (
          <div className="flex items-center gap-3">
            <Checkbox
              id={`${id}-follow`}
              checked={draft.followed}
              disabled={locked}
              onCheckedChange={(value) => {
                setDraft((current) => ({ ...current, followed: value }));
                setSaved(false);
                command.reset();
              }}
            />
            <Label htmlFor={`${id}-follow`}>Follow this workflow</Label>
          </div>
        ) : null}
        <div className="flex items-center gap-3">
          <Checkbox
            id={`${id}-mute`}
            checked={draft.muted}
            disabled={locked}
            onCheckedChange={(value) => {
              setDraft((current) => ({ ...current, muted: value }));
              setSaved(false);
              command.reset();
            }}
          />
          <Label htmlFor={`${id}-mute`}>Mute its notices for me</Label>
        </div>
        <p className="text-sm text-muted-foreground">
          {subject.subjectKind === 'workflow'
            ? 'Following adds its notices to your Inbox. '
            : null}
          Muting hides its notices and stops their email for you. Shared alerts
          and requests waiting for you keep working.
        </p>
        {snapshot.revision !== draft.revision ? (
          <Notice tone="warning">
            These choices changed elsewhere. Load the latest before saving.
          </Notice>
        ) : null}
        {error === undefined ? null : <Notice tone="warning">{error}</Notice>}
        <NotificationSaveFeedback
          error={command.error}
          cause={command.cause}
          uncertain={command.uncertain}
          expired={command.expired}
          pending={command.pending}
          retry={command.retry}
          saved={saved}
        />
      </SheetBody>
      <SheetFooter>
        <SheetClose render={<Button type="button" variant="ghost" />}>
          {changed ? 'Cancel' : 'Close'}
        </SheetClose>
        {snapshot.revision !== draft.revision ? (
          <Button
            type="button"
            variant="outline"
            disabled={locked}
            onClick={() => void reload()}
          >
            Load the latest choices
          </Button>
        ) : null}
        <Button
          type="submit"
          variant="primary"
          disabled={locked || snapshot.revision !== draft.revision || !changed}
        >
          Save
        </Button>
      </SheetFooter>
    </form>
  );
}
function SubscriptionContent({
  scope,
  subject,
}: {
  scope: WorkspaceApiScope;
  subject: NoticeSubject;
}) {
  const query = useQuery(notificationSubscriptionQueryOptions(scope, subject));
  return (
    <QueryView query={query} resource="Personal choices">
      {(snapshot) => (
        <SubscriptionEditor
          scope={scope}
          subject={subject}
          snapshot={snapshot}
        />
      )}
    </QueryView>
  );
}
export function NoticeSubjectActions({
  scope,
  subject,
  name,
}: {
  scope: WorkspaceApiScope;
  subject: NoticeSubject;
  name: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* Sized to its words: in a column it would stretch into a bar. */}
      <Button
        type="button"
        variant="outline"
        className="w-fit"
        onClick={() => {
          setOpen(true);
        }}
      >
        <BellIcon aria-hidden="true" data-icon="inline-start" />
        Personal notifications…
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Notifications for {name}</SheetTitle>
            <SheetDescription>
              Only your Inbox and email choices change.
            </SheetDescription>
          </SheetHeader>
          {open ? (
            <SubscriptionContent scope={scope} subject={subject} />
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}
