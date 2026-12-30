interface Page {
  readonly slug: string;
  readonly label: string;
  /** The file it is written from, when that isn't a guide of the same name. */
  readonly source?: string;
  /** Made from the source instead of copied. */
  readonly generated?: true;
}

interface Section {
  readonly label: string;
  readonly pages: readonly Page[];
}

/**
 * The docs' table of contents: the one list of pages that become public.
 * `slug` is the page's address under /docs/. A page comes from
 * docs/guides/<slug>.md unless `source` names another file in the repository.
 */
export const NAVIGATION = [
  {
    label: 'Start here',
    pages: [
      { slug: 'quickstart', label: 'Try it on your machine' },
      { slug: 'getting-started', label: 'Your first workflow' },
      { slug: 'how-pertexo-works', label: 'How Pertexo works' },
      { slug: 'templates', label: 'Templates and copies' },
    ],
  },
  {
    label: 'Start a run',
    pages: [
      { slug: 'webhooks', label: 'Webhooks' },
      { slug: 'webhook-responses', label: 'Answer a webhook' },
      { slug: 'schedules', label: 'Schedules' },
      { slug: 'forms', label: 'Forms' },
      { slug: 'polling', label: 'Watch for new data' },
      { slug: 'event-coordination', label: 'Bursts and duplicates' },
    ],
  },
  {
    label: 'Build the steps',
    pages: [
      { slug: 'data-transforms', label: 'Work with data' },
      { slug: 'branches', label: 'Branches' },
      { slug: 'for-each', label: 'Repeat for each item' },
      { slug: 'call-workflow', label: 'Call another workflow' },
      { slug: 'approvals', label: 'Approvals' },
      { slug: 'callbacks', label: 'Wait' },
      { slug: 'code', label: 'Code' },
      { slug: 'data-tables', label: 'Data tables' },
      { slug: 'files', label: 'Files' },
      { slug: 'variables', label: 'Variables' },
      { slug: 'canvas-notes', label: 'Canvas notes' },
      { slug: 'organize-workflows', label: 'Folders, tags, search' },
    ],
  },
  {
    label: 'Test and run',
    pages: [
      { slug: 'testing', label: 'Test a workflow' },
      { slug: 'pinned-samples', label: 'Sample data' },
      { slug: 'runs', label: 'Read a run' },
      { slug: 'run-values', label: 'Find a run by value' },
      { slug: 'step-retries', label: 'When a step fails' },
      { slug: 'error-workflows', label: 'When a workflow fails' },
      { slug: 'concurrency', label: 'Runs at once' },
      { slug: 'versions', label: 'Versions and archive' },
    ],
  },
  {
    label: 'Connect services',
    pages: [
      { slug: 'connections', label: 'Connections' },
      { slug: 'http-requests', label: 'HTTP requests' },
      { slug: 'oauth2-connections', label: 'OAuth2 sign-in' },
      { slug: 'email', label: 'Email' },
      { slug: 'slack', label: 'Slack' },
      { slug: 'postgresql', label: 'PostgreSQL' },
    ],
  },
  {
    label: 'AI',
    pages: [
      { slug: 'ai-models', label: 'Models' },
      { slug: 'ai-agents', label: 'Agents' },
      { slug: 'ai-guardrails', label: 'Guardrails and checks' },
      { slug: 'authoring-assistant', label: 'The assistant' },
      { slug: 'mcp', label: 'MCP' },
    ],
  },
  {
    label: 'Work as a team',
    pages: [
      { slug: 'workspaces', label: 'Workspaces and roles' },
      { slug: 'sharing', label: 'Sharing' },
      { slug: 'collaboration', label: 'Comments and presence' },
      { slug: 'environments', label: 'Environments' },
      { slug: 'notifications', label: 'Notifications' },
      { slug: 'audit', label: 'Audit and publishing' },
      { slug: 'usage', label: 'Usage' },
      { slug: 'two-factor-sign-in', label: 'Two-factor sign-in' },
      { slug: 'single-sign-on', label: 'Single sign-on' },
    ],
  },
  {
    label: 'API and CLI',
    pages: [
      { slug: 'automation', label: 'Tokens and the CLI' },
      { slug: 'api-conventions', label: 'API conventions' },
      {
        slug: 'api-reference',
        label: 'API reference',
        source: 'packages/contracts/artifacts/public-api.openapi.json',
        generated: true,
      },
    ],
  },
  {
    label: 'Extend Pertexo',
    pages: [
      { slug: 'extending', label: 'Ways to extend' },
      {
        slug: 'community-integration-authoring',
        label: 'Build an integration',
      },
      { slug: 'integration-file', label: 'Integration file' },
      { slug: 'built-in-integrations', label: 'Integrations in code' },
    ],
  },
  {
    label: 'Run it yourself',
    pages: [
      { slug: 'self-hosting', label: 'Overview' },
      { slug: 'infrastructure', label: 'Infrastructure' },
      {
        slug: 'install-on-a-server',
        label: 'Install on a server',
        source: 'docs/operations/single-server.md',
      },
      {
        slug: 'upgrading',
        label: 'Upgrade',
        source: 'docs/operations/upgrading.md',
      },
      {
        slug: 'recovery',
        label: 'Backups and recovery',
        source: 'docs/operations/recovery.md',
      },
      {
        slug: 'system-mail',
        label: 'System mail',
        source: 'docs/operations/system-mail.md',
      },
      {
        slug: 'encryption-keys',
        label: 'Encryption keys',
        source: 'docs/operations/encryption-keys.md',
      },
      {
        slug: 'operator-commands',
        label: 'Operator commands',
        source: 'docs/operations/operator-commands.md',
      },
      {
        slug: 'monitoring',
        label: 'Monitoring and alerts',
        source: 'docs/operations/observability-alerts.md',
      },
    ],
  },
] as const satisfies readonly Section[];

export type GuideSlug = (typeof NAVIGATION)[number]['pages'][number]['slug'];

/** What each page is called, by its slug. */
export const PAGE_LABELS = new Map<GuideSlug, string>(
  NAVIGATION.flatMap(({ pages }) =>
    pages.map(({ slug, label }) => [slug, label] as const),
  ),
);

/** Where the docs open: the first guide, beside the list of all of them. */
export const DOCS_HOME = `/docs/${NAVIGATION[0].pages[0].slug}/`;

export const REPOSITORY = 'https://github.com/vigani1/pertexo';

/** The repository file a page is written from. */
export const sourceOf = ({ slug, source }: Page) =>
  source ?? `docs/guides/${slug}.md`;
