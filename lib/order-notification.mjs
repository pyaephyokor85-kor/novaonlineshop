import pricing from '../data/shop-pricing.json' with { type: 'json' };
import { createNovaOrder, validateIdempotencyKey, processPublicDiscountRequest } from './order-management.mjs';

const DEFAULT_MAX_QUANTITY = 99;
const MAX_TEXT_LENGTH = 500;

function text(value, field) {
  if (typeof value !== 'string') throw new Error(`${field} is required`);
  const result = value.trim();
  if (!result) throw new Error(`${field} is required`);
  if (result.length > MAX_TEXT_LENGTH) throw new Error(`${field} is too long`);
  return result;
}

export function validateOrder(body, catalogProducts, maxQuantity = DEFAULT_MAX_QUANTITY) {
  const customerName = text(body?.customerName, 'Customer name');
  const phone = text(body?.phone, 'Phone');
  const address = text(body?.address, 'Address');
  const productId = typeof body?.product?.id === 'string' ? body.product.id.trim() : '';
  const product = (Array.isArray(catalogProducts) ? catalogProducts : []).find(item => item.id === productId || item.code === productId);
  if (!product) throw new Error('Unknown NOVA product');
  if (typeof body?.size !== 'string' || !Object.hasOwn(pricing.sizes, body.size)) throw new Error('Size must be one of 10ml or 30ml');
  if (body.paymentMethod !== undefined && body.paymentMethod !== 'COD') throw new Error('Payment method must be COD');
  const quantity = body.quantity === undefined ? 1 : Number(body.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > maxQuantity) throw new Error(`Quantity must be a whole number between 1 and ${maxQuantity}`);
  const giftOffer = body.promotion === 'new-year';
  if (body.promotion !== undefined && (!giftOffer || body.size !== '10ml')) throw new Error('Invalid promotion or bottle size');
  const orderedProduct = giftOffer
    ? { ...product, name: `${product.name} (New Year gift: 2ml x ${2 * quantity} free total)` }
    : product;
  const unitPrice = pricing.sizes[body.size];
  return { customerName, phone, address, product: orderedProduct, quantity, size: body.size, paymentMethod: 'COD', unitPrice, total: unitPrice * quantity };
}

export function orderMessage(order, now = new Date(), snapshot = null) {
  const subtotal = Number(snapshot?.subtotal ?? order.total);
  const discountPercent = Number(snapshot?.discount_percent ?? 0);
  const discountAmount = Number(snapshot?.discount_amount ?? 0);
  const merchandiseTotal = Number(snapshot?.total ?? subtotal - discountAmount);
  return [
    order.items && (!order.cartCheckout || order.trial) ? 'NOVA TEST ORDER — ပို့ဆောင်ရန်မလိုပါ' : 'NOVA NEW ORDER', '',
    snapshot?.order_number ? `Order: ${snapshot.order_number}` : null,
    ...(order.items ? order.items.map(line => `${line.product.id} ${line.product.name} · ${line.size} × ${line.quantity} · ${line.total.toLocaleString('en-US')} Ks`) : [
    `Product: ${order.product.id} — ${order.product.name}`,
    `Size: ${order.size}`,
    `Unit price: ${order.unitPrice.toLocaleString('en-US')} Ks`,
    `Quantity: ${order.quantity}`]),
    `Merchandise subtotal: ${subtotal.toLocaleString('en-US')} Ks`,
    discountPercent > 0 ? `Discount (${discountPercent}%): −${discountAmount.toLocaleString('en-US')} Ks` : null,
    `COD merchandise total: ${merchandiseTotal.toLocaleString('en-US')} Ks`,
    'Payment: COD — အိမ်ရောက်ငွေချေ',
    'Delivery fee: Unconfirmed (not included in merchandise total)', '',
    `Customer: ${order.customerName}`,
    `Phone: ${order.phone}`,
    `Address: ${order.address}`, '',
    `Received: ${now.toLocaleString('en-GB', { timeZone: 'Asia/Yangon' })}`,
  ].filter(value => value !== null).join('\n');
}

async function sendTelegram(order, snapshot, { fetchImpl, env }) {
  const token = env.TELEGRAM_BOT_TOKEN;
  const chatId = env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return false;
  try {
    const telegram = await fetchImpl(`https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: chatId, text: orderMessage(order, new Date(), snapshot) }) });
    const result = await telegram.json().catch(() => ({}));
    return Boolean(telegram.ok && result.ok);
  } catch { return false; }
}

export async function processOrderNotification(req, { catalogProducts, fetchImpl = globalThis.fetch, env = process.env } = {}) {
  const query = new URL(req.url || '/', 'http://localhost').searchParams;
  const dbURL=String(env.EXPO_PUBLIC_NOVA_PREVIEW_SUPABASE_URL || env.SUPABASE_URL || env.EXPO_PUBLIC_SUPABASE_URL || '').replace(/\/$/,'');
  const serviceAvailable=Boolean(env.NOVA_PREVIEW_SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_ROLE_KEY);
  // Fail closed if a Preview deployment accidentally points at production (or vice versa).
  const liveEnabled = env.VERCEL_ENV === 'production' && dbURL==='https://vmmefkzpturglwymikwd.supabase.co' && serviceAvailable && env.NOVA_ATELIER_CHECKOUT_ENABLED === 'true' && env.NOVA_ORDER_STORAGE_ENABLED === 'true';
  const designatedTrial = env.VERCEL_ENV === 'preview' && env.VERCEL_GIT_COMMIT_REF === 'preview/atelier-checkout-release-20261224';
  const trialEnabled = env.VERCEL_ENV === 'preview' && dbURL==='https://oyltitzhofwwfelrpfet.supabase.co' && serviceAvailable && (env.NOVA_ATELIER_TRIAL_CHECKOUT_ENABLED === 'true' || designatedTrial) && env.NOVA_ORDER_STORAGE_ENABLED === 'true';
  const giftEnabled = env.NOVA_ATELIER_NEW_YEAR_GIFT_ENABLED === 'true' || (designatedTrial && env.NOVA_ATELIER_NEW_YEAR_GIFT_ENABLED !== 'false');
  if (req.method === 'GET' && query.get('atelierCheckout') === 'config') {
    if (!liveEnabled && !trialEnabled) return {status:200,body:{enabled:false,trial:false,promotion:false}};
    const discount=await processPublicDiscountRequest({method:'GET'},{env,fetchImpl});
    if(discount.status!==200) return {status:503,body:{enabled:false,trial:false,error:'Checkout pricing is unavailable'}};
    return {status:200,body:{enabled:liveEnabled,trial:trialEnabled,promotion:giftEnabled,discountPercent:discount.body.enabled?discount.body.percent:0}};
  }
  if (req.method !== 'POST') return { status: 405, body: { error: 'POST required' } };
  let body;
  let order;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const trial = query.has('atelierTrial');
    const checkoutMode=query.get('atelierCheckout');
    if (checkoutMode==='live'||checkoutMode==='trial') {
      const isTrial=checkoutMode==='trial';
      if(isTrial ? !trialEnabled : !liveEnabled) return {status:403,body:{error:'Checkout is not enabled for this environment'}};
      if(!Array.isArray(body.items)||body.items.length<1||body.items.length>64)throw Error('Invalid cart');
      const expectedTotal=body.expectedTotal;
      const expectedDiscount=body.expectedDiscount;
      if(!Number.isSafeInteger(expectedTotal)||expectedTotal<0||typeof expectedDiscount!=='number'||!Number.isFinite(expectedDiscount)||expectedDiscount<0||expectedDiscount>100)throw Error('Review cart total');
      if(typeof body.promotion!=='boolean'||body.promotion!==giftEnabled) return {status:409,body:{error:'Promotion changed; please review cart again'}};
      const contact=isTrial ? {customerName:'TEST ORDER — NOVA Atelier',phone:'TEST ONLY',address:'TEST ORDER · Do not deliver · ပို့ဆောင်ရန်မလိုပါ'} :
        {customerName:text(body.customerName,'Customer name'),phone:text(body.phone,'Phone'),address:text(body.address,'Address')};
      if(contact.customerName.length>200||contact.phone.length>80)throw Error('Contact details are too long');
      const items=body.items.map(line=>validateOrder({...contact,product:line?.product,size:line?.size,quantity:line?.quantity,paymentMethod:body.paymentMethod,promotion:giftEnabled&&line?.size==='10ml'?'new-year':undefined},catalogProducts,20));
      if(new Set(items.map(line=>line.product.id+'/'+line.size)).size!==items.length)throw Error('Duplicate cart variant');
      const total=items.reduce((sum,line)=>sum+line.total,0);
      if(total-Math.round(total*expectedDiscount/100)!==expectedTotal)throw Error('Review cart total');
      order={...contact,items,total,expectedTotal,expectedDiscount,cartCheckout:true,trial:isTrial};
    } else if (trial || body?.items !== undefined) {
      if (!trial || !Array.isArray(body?.items) || env.VERCEL_ENV !== 'preview' || env.NOVA_ORDER_STORAGE_ENABLED !== 'true') {
        return { status: 403, body: { error: 'Preview cart checkout only' } };
      }
      if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 64) throw new Error('Invalid cart');
      const customer = { customerName: 'TEST ORDER — NOVA Atelier', phone: 'TEST ONLY', address: 'TEST ORDER · Do not deliver · ပို့ဆောင်ရန်မလိုပါ' };
      const items = body.items.map(line => validateOrder({ product: line?.product, size: line?.size, quantity: line?.quantity, ...customer, paymentMethod: body.paymentMethod }, catalogProducts));
      if (new Set(items.map(line => line.product.id + '/' + line.size)).size !== items.length) throw new Error('Duplicate cart variant');
      order = { ...customer, items, total: items.reduce((sum, line) => sum + line.total, 0) };
    } else {
      order = validateOrder(body, catalogProducts);
    }
  } catch (error) {
    const message = error instanceof SyntaxError ? 'Invalid JSON' : (error.message || 'Invalid order.');
    return { status: 400, body: { error: message } };
  }

  if (env.NOVA_ORDER_STORAGE_ENABLED === 'true') {
    try { validateIdempotencyKey(body.idempotencyKey); }
    catch (error) { return { status: 400, body: { error: error.message } }; }
    let snapshot;
    try { snapshot = await createNovaOrder(order, body.idempotencyKey, { env, fetchImpl }); }
    catch (error) {
      const missing = /not configured|disabled|required/i.test(String(error?.message || ''));
      const conflict=order.cartCheckout && /stock cannot become negative|cart price changed/i.test(String(error?.message||''));
      return { status: conflict ? 409 : missing ? 503 : 502, body: { error: conflict ? 'Stock or price changed; please review your cart.' : order.cartCheckout ? 'Order could not be confirmed; retry with the same cart.' : error?.message || 'Preview order storage failed.' } };
    }
    const notificationSent = snapshot.duplicate ? false : await sendTelegram(order, snapshot, { fetchImpl, env });
    return { status: 201, body: { ok: true, orderId: snapshot.order_id, orderNumber: snapshot.order_number, status: snapshot.status, subtotal: Number(snapshot.subtotal), discountPercent: Number(snapshot.discount_percent), discountAmount: Number(snapshot.discount_amount), total: Number(snapshot.total), size: snapshot.size, unitPrice: Number(snapshot.unit_price), paymentMethod: 'COD', deliveryFeeIncluded: false, duplicate: Boolean(snapshot.duplicate), notificationSent } };
  }

  const token = env.TELEGRAM_BOT_TOKEN;
  const chatId = env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return { status: 503, body: { error: 'Telegram notification is not configured yet.' } };
  try {
    const telegram = await fetchImpl(`https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: chatId, text: orderMessage(order) }) });
    const result = await telegram.json().catch(() => ({}));
    if (!telegram.ok || !result.ok) return { status: 502, body: { error: 'Telegram could not receive the order notification.' } };
    return { status: 200, body: { ok: true } };
  } catch { return { status: 502, body: { error: 'Order notification service is unavailable.' } }; }
}

export function createVercelOrderHandler({ catalogProducts, fetchImpl, env } = {}) {
  return async function handler(req, res) {
    if (req.method === 'OPTIONS') return res.status(204).end();
    const result = await processOrderNotification(req, { catalogProducts, fetchImpl, env });
    return res.status(result.status).json(result.body);
  };
}
