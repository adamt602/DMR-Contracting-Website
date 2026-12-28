import type { APIRoute } from 'astro';
import { getApprovedPolicyIds } from '../lib/crewdeck';
import { getProjects } from '../lib/projects';

export const GET: APIRoute = async ({ site }) => {
  const paths = [
    '/',
    '/projects',
    ...(await getProjects()).map(({ url }) => url),
    '/gallery',
    '/get-a-quote',
    '/crewdeck',
    ...(await getApprovedPolicyIds()).map((id) => `/crewdeck/${id}`),
  ];
  const urls = paths.map((path) => `  <url><loc>${new URL(path, site).href}</loc></url>`);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
};
