const HTTP_METHODS = new Set([
  'get',
  'put',
  'post',
  'delete',
  'options',
  'head',
  'patch',
  'trace',
]);
const MAX_FIELD_DEPTH = 2;

export function renderApiReference(openapi) {
  const title = 'API reference';
  const description =
    'Find the HTTP routes that accept a personal Pertexo API token and see what each route expects and returns.';
  const groups = new Map((openapi.tags ?? []).map(({ name }) => [name, []]));

  for (const [path, pathItem] of Object.entries(openapi.paths)) {
    for (const [method, operation] of Object.entries(pathItem)) {
      if (!HTTP_METHODS.has(method)) continue;
      const tag = operation.tags?.[0] ?? 'Other';
      if (!groups.has(tag)) groups.set(tag, []);
      groups
        .get(tag)
        .push(renderOperation(openapi, path, method, pathItem, operation));
    }
  }

  const body = [
    'Use your Pertexo origin as the base URL, for example `https://app.example.com`. The paths below already include `/v1`.',
    'Send `Authorization: Bearer YOUR_API_TOKEN`. See [API tokens and the CLI](automation.md) for setup and [API conventions](api-conventions.md) for errors, pagination and retries.',
    ...Array.from(groups, ([tag, operations]) =>
      operations.length
        ? [`## ${escapeMarkdown(tag)}`, ...operations].join('\n\n')
        : '',
    ).filter(Boolean),
  ].join('\n\n');

  return { title, description, body: `${body}\n` };
}

function renderOperation(openapi, path, method, pathItem, operation) {
  const sections = [
    `### ${escapeMarkdown(operation.summary ?? operation.operationId)}`,
    ['```http', `${method.toUpperCase()} ${path}`, '```'].join('\n'),
  ];
  if (operation.description)
    sections.push(escapeMarkdown(operation.description));

  const scopes = operation['x-pertexo-api-token-scopes'];
  if (scopes?.length)
    sections.push(
      `**Token scopes** ${scopes.map((scope) => `\`${scope}\``).join(', ')}`,
    );

  const parameters = new Map();
  for (const item of [
    ...(pathItem.parameters ?? []),
    ...(operation.parameters ?? []),
  ]) {
    const parameter = resolve(openapi, item);
    parameters.set(`${parameter.in}/${parameter.name}`, parameter);
  }
  const parameterRows = Array.from(parameters.values(), (parameter) => {
    const schema = resolve(openapi, parameter.schema ?? {});
    return [
      parameter.name,
      parameter.in,
      typeLabel(parameter.schema ?? {}),
      yesNo(parameter.required),
      parameter.description ?? meaning(schema),
    ];
  });
  sections.push(
    parameterRows.length
      ? `**Parameters**\n\n${table(['Name', 'In', 'Type', 'Required', 'Meaning'], parameterRows)}`
      : '**Parameters** None.',
  );

  if (operation.requestBody) {
    const request = resolve(openapi, operation.requestBody);
    sections.push(
      renderContent(
        openapi,
        `Request body (${request.required ? 'required' : 'optional'})`,
        request,
      ),
    );
  }

  const statuses = Object.entries(operation.responses);
  for (const [status, value] of statuses) {
    if (/^[23](?:\d\d|XX)$/u.test(status)) {
      sections.push(
        renderContent(openapi, `Response ${status}`, resolve(openapi, value)),
      );
    }
  }
  const errors = statuses.filter(
    ([status]) => /^[45](?:\d\d|XX)$/u.test(status) || status === 'default',
  );
  sections.push(
    `**Possible errors** ${errors.length ? errors.map(([status]) => `\`${status}\``).join(', ') : 'None listed.'}`,
  );
  return sections.join('\n\n');
}

function renderContent(openapi, label, { description, content }) {
  const sections = [`**${label}**`];
  if (description) sections.push(escapeMarkdown(description));
  if (!Object.keys(content ?? {}).length) sections.push('No body.');
  for (const [media, { schema }] of Object.entries(content ?? {})) {
    sections.push(`\`${media}\``);
    if (!schema) continue;
    const rows = fields(openapi, schema);
    if (!rows.length)
      rows.push([
        '(body)',
        typeLabel(schema),
        '—',
        meaning(resolve(openapi, schema)),
      ]);
    sections.push(table(['Field', 'Type', 'Required', 'Meaning'], rows));
  }
  return sections.join('\n\n');
}

function fields(openapi, input, parent = '', depth = 1) {
  const schema = resolve(openapi, input);
  const variants = schema.oneOf ?? schema.anyOf;
  if (variants) {
    return variants.flatMap((variant, index) => {
      const prefix = `${parent}${parent ? ' ' : ''}(variant ${index + 1})`;
      const rows = fields(openapi, variant, prefix, depth);
      return rows.length
        ? rows
        : [
            [
              prefix,
              typeLabel(variant),
              '—',
              meaning(resolve(openapi, variant)),
            ],
          ];
    });
  }
  if (schema.items) return fields(openapi, schema.items, `${parent}[]`, depth);
  return Object.entries(schema.properties ?? {}).flatMap(([name, property]) => {
    const field = parent ? `${parent}.${name}` : name;
    const row = [
      field,
      typeLabel(property),
      yesNo(schema.required?.includes(name)),
      meaning(resolve(openapi, property)),
    ];
    return depth < MAX_FIELD_DEPTH
      ? [row, ...fields(openapi, property, field, depth + 1)]
      : [row];
  });
}

function typeLabel(input) {
  if (input.$ref) return pointerParts(input.$ref).at(-1);
  if (input.items) return `array of ${typeLabel(input.items)}`;
  if (input.oneOf || input.anyOf)
    return [
      ...new Set(
        (input.oneOf ?? input.anyOf).map((variant) => typeLabel(variant)),
      ),
    ].join(' or ');
  if (Object.hasOwn(input, 'const')) return JSON.stringify(input.const);
  if (Array.isArray(input.type)) return input.type.join(' or ');
  return input.format
    ? `${input.type} (${input.format})`
    : (input.type ?? 'any JSON value');
}

function meaning(schema) {
  if (schema.description) return schema.description;
  if (schema.enum)
    return `One of ${schema.enum.map((value) => JSON.stringify(value)).join(', ')}.`;
  if (Object.hasOwn(schema, 'default'))
    return `Default ${JSON.stringify(schema.default)}.`;
  if (schema.minimum !== undefined && schema.maximum !== undefined)
    return `From ${schema.minimum} to ${schema.maximum}.`;
  if (schema.maxLength !== undefined)
    return `Up to ${schema.maxLength} characters.`;
  if (schema.maxItems !== undefined) return `Up to ${schema.maxItems} items.`;
  return '—';
}

function resolve(openapi, value) {
  if (!value.$ref) return value;
  const target = pointerParts(value.$ref).reduce(
    (node, key) => node?.[key],
    openapi,
  );
  if (target === undefined)
    throw new Error(`Unresolved OpenAPI reference ${value.$ref}`);
  return resolve(openapi, target);
}

function pointerParts(reference) {
  if (!reference.startsWith('#/'))
    throw new Error(
      `Expected a local OpenAPI reference, received ${reference}`,
    );
  return decodeURIComponent(reference.slice(2))
    .split('/')
    .map((part) => part.replaceAll('~1', '/').replaceAll('~0', '~'));
}

function table(columns, rows) {
  return [
    columns,
    columns.map(() => '---'),
    ...rows.map((row) =>
      row.map((cell) => escapeMarkdown(cell).replace(/\s+/gu, ' ')),
    ),
  ]
    .map((row) => `| ${row.join(' | ')} |`)
    .join('\n');
}

function yesNo(value) {
  return value ? 'Yes' : 'No';
}

function escapeMarkdown(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('|', '&#124;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;')
    .replaceAll('<', '&lt;');
}
