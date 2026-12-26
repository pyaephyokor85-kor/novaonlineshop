import { processSamplePublic } from '../lib/sample-campaign.mjs';
import { customerMedia, productPhoto } from '../lib/customer-media.mjs';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const query = new URL(req.url || '/', 'http://localhost').searchParams;
  if (query.get('view') === 'samples') { const result = await processSamplePublic(req); return res.status(result.status).json(result.body); }
  if (req.method !== 'GET' && !(req.method === 'HEAD' && query.get('view') === 'product-image')) return res.status(405).json({ error: 'GET required' });
  const result = await customerMedia();
  if (query.get('view') === 'product-image') {
    const code = query.get('code') || '';
    if (!/^NV-(?:00[1-9]|0[12][0-9]|03[0-2])$/.test(code)) return res.status(404).json({error:'Unknown scent'});
    res.setHeader('Location',productPhoto(code,result.body.media));
    return res.status(302).end();
  }
  return res.status(result.status).json(result.body);
}
