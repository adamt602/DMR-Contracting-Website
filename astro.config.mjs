import { defineConfig } from 'astro/config';
import staticRedirects from './src/integrations/static-redirects.ts';
import legacyRedirects from './src/data/legacy-redirects.json' with { type: 'json' };

export default defineConfig({
  site: 'https://www.dmrcontractinginc.com',
  output: 'static',
  trailingSlash: 'never',
  build: {
    // Emit `crewdeck.html`, which GitHub Pages serves at `/crewdeck` without a redirect.
    format: 'file',
  },
  // Keep normal HTML whitespace rules; the default strips spaces between inline elements.
  compressHTML: true,
  integrations: [staticRedirects(legacyRedirects)],
});
