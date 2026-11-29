import catalogProducts from '../data/nova-catalog.json' with { type: 'json' };
import { createVercelOrderHandler } from '../lib/order-notification.mjs';

const orderHandler = createVercelOrderHandler({ catalogProducts });
export default function handler(req, res) {
  const trial = new URL(req.url || '/', 'http://localhost').searchParams.has('atelierTrial');
  if (trial && (process.env.VERCEL_ENV !== 'preview' || process.env.NOVA_ORDER_STORAGE_ENABLED !== 'true')) {
    return res.status(403).json({ error: 'This trial requires the Preview order database.' });
  }
  return orderHandler(req, res);
}
