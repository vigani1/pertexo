import type { ExecutorIdentity } from '@pertexo/node-sdk';
import {
  CORE_NUMBER_REGISTRATION,
  CORE_TEXT_REGISTRATION,
} from './utilities.definition.js';
import { inlineNumber } from './number/number-kernel.js';
import { inlineText } from './text/text-kernel.js';
import {
  attemptStepRefusal,
  inlineCoreExecutor,
} from '../../catalog/inline-registration.js';
import {
  NodeExecutorFailure,
  type NodeExecutionInvocation,
  type NodeExecutorRegistration,
} from '@pertexo/node-sdk/server';
import { boundedUtilityResult } from './utility-result.js';
import { transformText } from './text/transform-text.js';
import { formatNumber } from './number/format-number.js';
import { transformCrypto } from './crypto/transform-crypto.js';
import { transformXml } from './xml/transform-xml.js';
import { extractHtml } from './html/extract-html.js';
import { signHmac } from './hmac/sign-hmac.js';
import type { TextConfig, TextInput } from './text/text.schemas.js';
import type { NumberConfig } from './number/number.schemas.js';
import type { CryptoConfig } from './crypto/crypto.schemas.js';
import type { XmlConfig } from './xml/xml.schemas.js';
import type { HtmlConfig } from './html/html.schemas.js';

type Invocation = NodeExecutionInvocation<unknown, unknown>;
function utilityExecutor(
  executor: ExecutorIdentity,
  execute: (invocation: Invocation) => unknown,
): NodeExecutorRegistration {
  return Object.freeze({
    executor: Object.freeze(executor),
    execute: async (invocation: Invocation) => {
      try {
        invocation.signal.throwIfAborted();
        const result = await execute(invocation);
        invocation.signal.throwIfAborted();
        return boundedUtilityResult(result);
      } catch (error) {
        if (invocation.signal.aborted)
          throw new NodeExecutorFailure({
            kind: 'canceled',
            errorKind: 'canceled',
            possiblyDispatched: false,
          });
        const refusal = attemptStepRefusal(error);
        if (refusal instanceof NodeExecutorFailure) throw refusal;
        // Bad input has its own refusal above, so this is a defect of ours;
        // telling the user to check their data would only mislead them.
        throw new NodeExecutorFailure({
          kind: 'failed',
          errorKind: 'internal',
          possiblyDispatched: false,
        });
      }
    },
  });
}
const textExecutor = utilityExecutor(
  CORE_TEXT_REGISTRATION.manifest.executor,
  (i) => transformText(i.config as TextConfig, i.input as TextInput, i.signal),
);
const numberExecutor = utilityExecutor(
  CORE_NUMBER_REGISTRATION.manifest.executor,
  (i) =>
    formatNumber(
      i.config as NumberConfig,
      (i.input as { value: number }).value,
    ),
);
export const UTILITY_EXECUTORS = Object.freeze([
  inlineCoreExecutor(textExecutor, { executeInline: inlineText }),
  inlineCoreExecutor(numberExecutor, { executeInline: inlineNumber }),
  utilityExecutor({ key: 'core.crypto', version: 1 }, (i) =>
    transformCrypto(
      i.config as CryptoConfig,
      (i.input as { value?: string }).value,
    ),
  ),
  utilityExecutor({ key: 'core.hmac', version: 1 }, signHmac),
  utilityExecutor({ key: 'core.xml', version: 1 }, (i) =>
    transformXml(
      i.config as XmlConfig,
      (i.input as { value: unknown }).value,
      i.signal,
    ),
  ),
  utilityExecutor({ key: 'core.html', version: 1 }, (i) =>
    extractHtml(
      i.config as HtmlConfig,
      (i.input as { value: string }).value,
      i.signal,
    ),
  ),
]);
