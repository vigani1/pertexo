import type { WorkflowPromotionMode } from '@pertexo/contracts';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { RowList } from '@/components/patterns/lists/row';
import { SettingRow } from '@/components/patterns/settings/row';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { Textarea } from '@/components/ui/textarea';
import { ANY_ADMINISTRATOR } from '@/features/workspaces/public';
const modeNames: Readonly<Record<WorkflowPromotionMode, string>> = {
  draft: 'Create drafts',
  publish: 'Publish',
  request_approval: 'Request approval',
};

const modeWords: Readonly<Record<WorkflowPromotionMode, string>> = {
  draft: 'They arrive as drafts. Someone there tests and publishes them.',
  publish: 'They arrive and go live there at once.',
  request_approval: 'They arrive as drafts and ask for approval to go live.',
};

export function PromotionActionFields({
  mode,
  note,
  disabled,
  requireApproval,
  onMode,
  onNote,
}: {
  mode: WorkflowPromotionMode;
  note: string;
  disabled: boolean;
  requireApproval: boolean;
  onMode: (mode: WorkflowPromotionMode) => void;
  onNote: (note: string) => void;
}) {
  return (
    <RowList aria-label="How to promote">
      <SettingRow title="Target action" description={modeWords[mode]}>
        <Select
          value={mode}
          disabled={disabled}
          onValueChange={(value) => {
            if (value !== null) onMode(value);
          }}
        >
          <SelectTrigger aria-label="Target action" className="w-full">
            <SelectValue>{modeNames[mode]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="draft">Create drafts</SelectItem>
            {requireApproval ? (
              <SelectItem value="request_approval">Request approval</SelectItem>
            ) : (
              <SelectItem value="publish">Publish</SelectItem>
            )}
          </SelectContent>
        </Select>
        {mode === 'publish' ? (
          <Notice tone="warning">
            Publishing makes these versions live and can activate their
            schedules. Target webhook secrets and public form access are kept;
            new form triggers start as members-only.
          </Notice>
        ) : null}
      </SettingRow>
      {mode === 'request_approval' ? (
        <SettingRow
          title="Review note"
          description={`An ${ANY_ADMINISTRATOR} in the target workspace must review the promoted draft. You cannot approve your own request.`}
        >
          <Textarea
            aria-label="Review note"
            value={note}
            maxLength={1000}
            disabled={disabled}
            onChange={(event) => {
              onNote(event.target.value);
            }}
          />
        </SettingRow>
      ) : null}
    </RowList>
  );
}
