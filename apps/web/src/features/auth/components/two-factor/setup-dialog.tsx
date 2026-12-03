import { SheetFooter } from '@/components/ui/sheet';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { QrCode } from '@/components/ui/qr-code';
import type { ApiClient } from '@/lib/api/client';
import { isApiError } from '@/lib/api/error';
import { Button } from '@/components/ui/button';
import { ProgressButton } from '@/components/ui/progress-button';
import {
  Sheet,
  SheetContent,
  SheetBody,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { useFieldValues } from '@/components/ui/use-field-validation';
import { CopyButton } from '@/components/ui/copy-button';
import { PasswordField } from '../../forms/password-field';
import { currentPasswordProblem } from '../../forms/field-rules';
import {
  useTwoFactorChange,
  type TwoFactorAction,
} from '../../data/two-factor/two-factor.mutations';
import { AccountCommandFailure } from '../account/section';
import { TwoFactorCodeForm } from './code-form';
import { useTwoFactorVerification } from '../../data/two-factor/two-factor-verification.mutations';
import { RecoveryCodes } from './recovery-codes';

type Stage =
  | Readonly<{ kind: 'password' }>
  | Readonly<{ kind: 'verify'; uri: string; codes: readonly string[] }>
  | Readonly<{ kind: 'codes'; codes: readonly string[] }>;

function EnrollmentKey({ uri }: Readonly<{ uri: string }>) {
  const secret = new URL(uri).searchParams.get('secret') ?? '';
  return (
    <div className="flex flex-col items-start gap-3">
      <QrCode value={uri} label="Scan this QR code in your authenticator app" />
      <p className="text-sm text-muted-foreground">
        Can’t scan? Enter this key in your authenticator:
      </p>
      <div className="flex max-w-full items-center gap-2">
        <code className="break-all text-sm">{secret}</code>
        <CopyButton value={secret} label="Copy authenticator key" />
      </div>
    </div>
  );
}

const ACTION_COPY: Readonly<
  Record<TwoFactorAction, Readonly<{ title: string; description: string }>>
> = {
  enable: {
    title: 'Turn on two-factor sign-in',
    description:
      'Use an authenticator app to protect email and password sign-in. Your SSO or social provider manages its own verification.',
  },
  disable: {
    title: 'Turn off two-factor sign-in',
    description:
      'Your password will be the only check for email sign-in. Other devices stay signed in.',
  },
  regenerate: {
    title: 'Get new recovery codes',
    description: 'These replace all previous recovery codes.',
  },
};

type TwoFactorSetupProps = Readonly<{
  apiClient: ApiClient;
  action: TwoFactorAction;
  onClose: () => void;
  closing: boolean;
  onComplete: () => void;
}>;

export function TwoFactorSetupDialog({
  apiClient,
  action,
  onClose,
  closing,
  onComplete,
}: TwoFactorSetupProps) {
  const [stage, setStage] = useState<Stage>({ kind: 'password' });
  const change = useTwoFactorChange(apiClient, action);
  const { failure } = change;
  const verification = useTwoFactorVerification({
    apiClient,
    method: 'totp',
    purpose: 'enrollment',
    onVerified: () => {
      if (stage.kind === 'verify')
        setStage({ kind: 'codes', codes: stage.codes });
    },
  });
  const busy = change.pending || verification.pending || closing;
  // The code field goes once the code is verified; the codes step takes
  // focus on its title, so a screen reader starts reading there.
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (stage.kind === 'codes') title.current?.focus();
  }, [stage.kind]);
  const fields = useFieldValues(
    { password: currentPasswordProblem },
    { password: '' },
  );
  const copy = ACTION_COPY[action];
  async function submit() {
    if (busy) return;
    const values = fields.validate();
    if (values === undefined) return;
    const outcome = await change.run(values.password);
    if (outcome.kind === 'superseded') return;
    fields.reset();
    if (outcome.kind === 'failed') return;
    const result = outcome.value;
    if (result.kind === 'enabled')
      setStage({ kind: 'verify', uri: result.uri, codes: result.codes });
    else if (result.kind === 'regenerated')
      setStage({ kind: 'codes', codes: result.codes });
    else onComplete();
  }
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open && !busy && stage.kind !== 'codes') onClose();
      }}
    >
      <SheetContent
        closeLabel="Dismiss drawer"
        closeDisabled={busy || stage.kind === 'codes'}
        aria-busy={busy || undefined}
      >
        <SheetHeader>
          <SheetTitle ref={title} tabIndex={-1} className="outline-none">
            {stage.kind === 'codes' ? 'Save your recovery codes' : copy.title}
          </SheetTitle>
          <SheetDescription>{copy.description}</SheetDescription>
        </SheetHeader>
        <SetupStage
          stage={stage}
          password={
            <PasswordSetup
              fields={fields}
              busy={busy}
              closing={closing}
              action={action}
              failure={failure}
              onSubmit={submit}
              onClose={onClose}
            />
          }
          verification={verification}
          busy={busy}
          onClose={onClose}
          onComplete={onComplete}
          closing={closing}
        />
      </SheetContent>
    </Sheet>
  );
}

function PasswordSetup({
  fields,
  busy,
  closing,
  action,
  failure,
  onSubmit,
  onClose,
}: Readonly<{
  fields: ReturnType<typeof useFieldValues<'password'>>;
  busy: boolean;
  closing: boolean;
  action: TwoFactorAction;
  failure: unknown;
  onSubmit: () => Promise<void>;
  onClose: () => void;
}>) {
  const { title } = ACTION_COPY[action];
  return (
    <form
      noValidate
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        void onSubmit();
      }}
    >
      <SheetBody className="flex flex-col gap-4">
        <PasswordField
          id="two-factor-password"
          label="Current password"
          autoComplete="current-password"
          disabled={busy}
          {...fields.field('password')}
          {...fields.control('password')}
        />
        {failure === undefined ? null : (
          <AccountCommandFailure
            error={failure}
            action="changing two-factor sign-in"
            message={
              isApiError(failure) && failure.status === 400
                ? 'Your current password wasn’t accepted. Check it and try again.'
                : undefined
            }
          />
        )}
      </SheetBody>
      <SheetFooter>
        <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>
          Cancel
        </Button>
        <ProgressButton
          type="submit"
          variant={action === 'disable' ? 'destructive' : 'primary'}
          pending={busy}
          pendingLabel={closing ? 'Finishing…' : 'Confirming…'}
        >
          {action === 'enable' ? 'Continue' : title}
        </ProgressButton>
      </SheetFooter>
    </form>
  );
}

function SetupStage({
  stage,
  password,
  verification,
  busy,
  onClose,
  onComplete,
  closing,
}: Readonly<{
  stage: Stage;
  password: ReactNode;
  verification: ReturnType<typeof useTwoFactorVerification>;
  busy: boolean;
  onClose: () => void;
  onComplete: () => void;
  closing: boolean;
}>) {
  if (stage.kind === 'password') return password;
  if (stage.kind === 'verify')
    return (
      <TwoFactorCodeForm
        layout="drawer"
        intro={<EnrollmentKey uri={stage.uri} />}
        verification={verification}
        secondaryAction={
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={onClose}
          >
            Cancel setup
          </Button>
        }
      />
    );
  return (
    <RecoveryCodes codes={stage.codes} onDone={onComplete} pending={closing} />
  );
}
