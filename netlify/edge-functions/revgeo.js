// Reverse geocoding for the booking form: coordinates -> Arabic area / street / building.
// Called only by our site; the server asks OpenStreetMap Nominatim (low volume, identified User-Agent).
export default async (request) => {
  const u = new URL(request.url);
  const lat = parseFloat(u.searchParams.get('lat')), lon = parseFloat(u.searchParams.get('lon'));
  const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, max-age=600' } });
  if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return json({ error: 'bad coords' }, 400);
  const q = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(6)}&lon=${lon.toFixed(6)}&zoom=18&addressdetails=1&accept-language=ar`;
  try {
    const r = await fetch(q, { headers: { 'User-Agent': 'freshaa1.netlify.app home-services booking form', 'Referer': 'https://freshaa1.netlify.app/' } });
    if (!r.ok) return json({ error: 'upstream ' + r.status }, 502);
    const d = await r.json(), a = d.address || {};
    const pick = (...k) => { for (const x of k) if (a[x] && !/[A-Za-z]{3,}/.test(a[x])) return a[x]; for (const x of k) if (a[x]) return a[x]; return ''; };
    return json({
      area: pick('neighbourhood', 'residential', 'quarter', 'suburb', 'city_district', 'hamlet', 'village', 'town', 'city'),
      street: a.road || a.pedestrian || a.footway || '',
      building: a.house_number || '',
      city: pick('city', 'town', 'village', 'state'),
      country: (a.country_code || '').toUpperCase()
    });
  } catch (e) { return json({ error: 'failed' }, 502); }
};
export const config = { path: '/api/revgeo' };
