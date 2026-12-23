import { useId, useState } from 'react';
import type { FederationSettings } from '@pertexo/contracts';
import { RowList } from '@/components/patterns/lists/row';
import { SettingActions, SettingRow } from '@/components/patterns/settings/row';
import { LabelledField } from '@/components/ui/field';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { ProgressButton } from '@/components/ui/progress-button';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { describeCommandError } from '@/lib/api/error-copy';
import { useProviderTest } from '../../data/sign-in-journeys';
import type { FederationScope } from '../../data/federation-settings.api';
type Organization = NonNullable<FederationSettings['organization']>;
export function TestProvider({
  scope,
  organization,
  provider,
  editable,
  navigateToProvider,
}: Readonly<{
  scope: FederationScope;
  organization: Organization;
  provider: Organization['providers'][number];
  editable: boolean;
  navigateToProvider: (url: string) => void;
}>) {
  const id = useId(),
    requests = useProviderTest(scope);
  const [chosen, setChosen] = useState<string | null>(null),
    [error, setError] = useState<string>();
  const verified = organization.domains.filter(
      (domain) => domain.verifiedAt !== null,
    ),
    domainId = chosen ?? verified[0]?.id;
  async function test() {
    if (requests.pending || domainId === undefined) return;
    setError(undefined);
    const outcome = await requests.run({ provider, domainId });
    if (outcome.kind === 'done') navigateToProvider(outcome.value);
    else if (outcome.kind === 'failed')
      setError(
        describeCommandError(outcome.cause, 'starting the provider test'),
      );
  }
  return (
    <RowList>
      <SettingRow
        title="Test sign-in"
        description="A test checks the real provider, keeps your current session and grants no accounts or memberships."
      >
        <LabelledField id={id} label="Test domain">
          {(control) => (
            <Select
              items={verified.map((domain) => ({
                value: domain.id,
                label: domain.domain,
              }))}
              value={domainId ?? null}
              onValueChange={setChosen}
              disabled={!editable || requests.pending || verified.length === 0}
            >
              <SelectTrigger {...control}>
                <SelectValue placeholder="Verify a DNS domain first" />
              </SelectTrigger>
              <SelectContent>
                {verified.map((domain) => (
                  <SelectItem key={domain.id} value={domain.id}>
                    {domain.domain}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </LabelledField>
        <SettingActions>
          <ProgressButton
            type="button"
            variant="outline"
            pending={requests.pending}
            pendingLabel="Opening provider…"
            disabled={!editable || requests.pending || domainId === undefined}
            onClick={() => void test()}
          >
            Test sign-in
          </ProgressButton>
        </SettingActions>
        {provider.enabled ? null : (
          <p className="text-xs text-muted-foreground">
            You can test sign-in while this provider is off.
          </p>
        )}
        {error === undefined ? null : <Notice tone="warning">{error}</Notice>}
      </SettingRow>
    </RowList>
  );
}
