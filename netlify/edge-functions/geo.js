// Returns the visitor's country from the IP (Netlify geolocation). No external service.
export default async (request, context) => {
  const g = (context && context.geo) || {};
  const body = { country: (g.country && g.country.code) || '', city: g.city || '' };
  return new Response(JSON.stringify(body), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });
};
export const config = { path: '/api/geo' };
