import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import process from 'node:process';

import { importGuides } from './scripts/import-guides.mjs';
import { DOCS_HOME } from './src/content/navigation.ts';

const site = process.env.SITE_URL;

export default defineConfig({
  // The public address, for the sitemap, canonical links and social cards.
  // Without one the site still builds; those three are left out.
  site,
  trailingSlash: 'always',
  redirects: { '/docs/': DOCS_HOME },
  integrations: [
    starlight({
      title: 'Pertexo',
      description: 'Guides for Pertexo, workflow automation you host yourself.',
      favicon: '/favicon.ico',
      head: site
        ? [
            {
              tag: 'meta',
              attrs: {
                property: 'og:image',
                content: new URL('/social.png', site).href,
              },
            },
          ]
        : [],
      disable404Route: true,
      pagefind: true,
      sidebar: importGuides(),
      customCss: [
        './src/styles/fonts.css',
        './src/styles/theme.css',
        './src/styles/docs.css',
      ],
      tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 3 },
      expressiveCode: {
        themes: ['vitesse-dark', 'vitesse-light'],
        styleOverrides: {
          borderRadius: '0.75rem',
          borderColor: 'var(--border)',
          codeBackground: 'var(--well)',
          codeFontFamily: 'var(--font-mono)',
          codeFontSize: '0.8125rem',
          codeLineHeight: '1.7',
          codePaddingBlock: '1rem',
          codePaddingInline: '1.125rem',
          frames: {
            frameBoxShadowCssValue: 'none',
            terminalBackground: 'var(--well)',
            terminalTitlebarBackground: 'var(--well)',
            terminalTitlebarBorderBottomColor: 'transparent',
            editorBackground: 'var(--well)',
            editorTabBarBackground: 'var(--well)',
          },
        },
        defaultProps: { frame: 'none' },
      },
      components: {
        Header: './src/components/docs-header.astro',
        PageTitle: './src/components/docs-page-title.astro',
        ThemeProvider: './src/components/theme-provider.astro',
        ThemeSelect: './src/components/theme-toggle.astro',
      },
    }),
  ],
});
