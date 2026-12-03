import type { WorkflowPortableManifest } from '@pertexo/workflow-model';

import { CONTROLLED_HTTP_NOTIFICATION_MANIFEST } from './manifests/controlled-http-notification.js';
import { SCHEDULE_BOUNDED_BATCH_MANIFEST } from './manifests/schedule-bounded-batch.js';
import { WEBHOOK_VALIDATION_ROUTING_MANIFEST } from './manifests/webhook-validation-routing.js';
import { FIRST_RUN_GREETING_MANIFEST } from './manifests/first-run-greeting.js';

/** The example a new workspace's guided first run creates: nothing to set up. */
export const FIRST_RUN_TEMPLATE_ID = 'first-run-greeting';

export type CuratedTemplateSetupValueKind =
  'https_endpoint' | 'slack_channel_id';
export interface CuratedTemplateSetupTarget {
  readonly nodeId: string;
  readonly location: 'config' | 'literalInput';
  readonly key: string;
  readonly valueKind: CuratedTemplateSetupValueKind;
}
export interface CuratedWorkflowTemplate {
  readonly templateId: string;
  readonly templateVersion: number;
  readonly baseManifestDigest: string;
  readonly title: string;
  readonly description: string;
  readonly inputSummary: string;
  readonly effectsSummary: string;
  readonly boundsSummary: string;
  readonly manifest: WorkflowPortableManifest;
  readonly setupTargets: readonly CuratedTemplateSetupTarget[];
}

function freezeJson<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value)) freezeJson(child);
    Object.freeze(value);
  }
  return value;
}

const templates: CuratedWorkflowTemplate[] = [
  {
    templateId: 'webhook-validation-routing',
    templateVersion: 3,
    baseManifestDigest:
      '1f8e127217c9b42070e5b237be34a3736ff1d85e05702bfc75c9316c5ae6af8d',
    title: 'Validate and route a webhook',
    description:
      'Check that each incoming request is the kind you expect, then accept it or turn it away.',
    inputSummary:
      'A webhook request with JSON like {"type":"notification"}. Anything else is turned away.',
    effectsSummary:
      'Only checks and routes the request; it calls no outside service. It runs once you publish it and give the webhook an address.',
    boundsSummary:
      'Up to five step runs, no loops; runs stop after five minutes.',
    manifest: WEBHOOK_VALIDATION_ROUTING_MANIFEST,
    setupTargets: [],
  },
  {
    templateId: 'schedule-bounded-batch',
    templateVersion: 3,
    baseManifestDigest:
      '073a96bfd76bcfab9c8eb82d3b174bfd3cf7a6e29d7ca3e66d63e5d4ab3120c9',
    title: 'Work through a small batch on a schedule',
    description:
      'Every hour, go through a short list one item at a time. Copy the pattern for your own lists.',
    inputSummary:
      'An hourly schedule. The list holds two fixed example items, not data from the trigger.',
    effectsSummary:
      'Only sets values inside the run; it calls no outside service. It runs once you publish it and turn the schedule on.',
    boundsSummary:
      'At most three items, one at a time, six step runs in all; runs stop after five minutes.',
    manifest: SCHEDULE_BOUNDED_BATCH_MANIFEST,
    setupTargets: [],
  },
  {
    templateId: 'controlled-http-notification',
    templateVersion: 3,
    baseManifestDigest:
      '3f86748662595c2e6a9d08f33deb51ca9dc94a83ccc7c9244f8e6d71af7c24f2',
    title: 'Check an endpoint and notify Slack',
    description:
      'Call an HTTPS address you choose and post to a Slack channel when it answers 200.',
    inputSummary:
      'A webhook starts it. Before creating it, enter your address and channel and pick an HTTP and a Slack connection.',
    effectsSummary:
      'Once published and run, it makes one GET request and may send one Slack message. Other 2xx answers skip Slack; errors fail the run or leave its outcome unknown. The sample values don’t run until you replace them.',
    boundsSummary:
      'No redirects or loops; one-second timeouts, answers up to 1,024 bytes, six step runs in all; runs stop after five minutes.',
    manifest: CONTROLLED_HTTP_NOTIFICATION_MANIFEST,
    setupTargets: [
      {
        nodeId: 'controlled-http',
        location: 'config',
        key: 'url',
        valueKind: 'https_endpoint',
      },
      {
        nodeId: 'slack-notification',
        location: 'literalInput',
        key: 'channelId',
        valueKind: 'slack_channel_id',
      },
    ],
  },
  {
    templateId: FIRST_RUN_TEMPLATE_ID,
    templateVersion: 2,
    baseManifestDigest:
      '0ae20aa5554335d6d853263bc05532732eea1b53b8a090f865df784f3bdf59d7',
    title: 'Say hello: your first run',
    description:
      'Click Run and watch three steps finish. Nothing to connect or set up first.',
    inputSummary: 'A click on Run. It needs no input.',
    effectsSummary:
      'Only builds a short message inside the run; it calls no outside service and sends nothing.',
    boundsSummary: 'Three step runs, no loops; runs stop after five minutes.',
    manifest: FIRST_RUN_GREETING_MANIFEST,
    setupTargets: [],
  },
];

/** Public instructional assets, not capability/selection authority or a safety assertion. */
export const CURATED_WORKFLOW_TEMPLATES: readonly CuratedWorkflowTemplate[] =
  freezeJson(templates);
