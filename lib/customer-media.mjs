import snapshot from '../data/nova-photo-snapshot.json' with { type: 'json' };
import { publicMedia } from './storefront-media.mjs';
export const productionMediaURL = 'https://novaonlineshop.vercel.app/api/storefront-media';
const codePattern = /^NV-(?:00[1-9]|0[12][0-9]|03[0-2])$/;
export const missingPhoto = '/og/scent-unavailable.svg';
export const freshAquaticPhoto = '/og/nv-029-fresh-aquatic.jpg';
// Stage the corrected, wood-free image while the admin still holds this exact old image.
// A subsequent approved Admin upload overrides the staged asset automatically.
const previous029 = snapshot['NV-029'];
export function snapshotPhoto(code) { return code === 'NV-029' ? freshAquaticPhoto : snapshot[code] || missingPhoto; }
const hiddenBoardIds = new Set(['slide-1794863127900','slide-1795216322999','slide-1795216384529','slide-1795216436922','slide-1795216532347']);
export const newYearBoardItem = {
  id: 'slide-new-year-gift', kind: 'slide', title: 'NOVA New Year Promotion',
  description: '10ml တစ်ပုလင်း ဝယ်လျှင် 2ml နှစ်ပုလင်း လက်ဆောင်ရရှိပါမယ်။ 10ml — 15,000 Ks။ ပို့ခ သီးခြားဖြစ်ပါတယ်။',
  image_url: '/og/new-year-gift.jpg', enabled: true, deleted: false, cta: 'discover', sort_order: -10,
};
// Never point a particular NV code at a different SKU's file.
export function approvedPhotoURL(code, value) {
  if (!codePattern.test(code) || typeof value !== 'string') return null;
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && /^[a-z0-9-]+\.supabase\.co$/i.test(u.hostname)
      && !u.username && !u.password && u.pathname.startsWith('/storage/v1/object/public/nova-storefront-media/' + code + '/')
      && /\.(?:jpe?g|png|webp)$/i.test(u.pathname) ? u.href : null;
  } catch { return null; }
}
export function productPhoto(code, rows) {
  if (!codePattern.test(code)) return missingPhoto;
  const row = rows?.find(r => r?.kind === 'product' && r.id === code);
  if (row?.deleted || row?.enabled === false) return missingPhoto;
  if (code === 'NV-029' && (!row?.image_url || row.image_url === previous029 || row.image_url === freshAquaticPhoto)) return freshAquaticPhoto;
  return approvedPhotoURL(code, row?.image_url) || snapshotPhoto(code);
}
export function withCustomerBoard(rows = []) {
  const visible = Array.isArray(rows) ? rows.filter(r => r?.kind === 'product' || (r?.kind === 'slide' && r.enabled && !r.deleted && !hiddenBoardIds.has(r.id) && String(r.description || '').trim() !== '#0')) : [];
  // Owner explicitly approved and requested this already-live New Year offer in the Preview.
  // Keep it in the board even when the preview database has no slides. No order or stock writes here.
  return [...visible.filter(r => r.id !== newYearBoardItem.id), newYearBoardItem].sort((a,b)=>(a.sort_order||0)-(b.sort_order||0));
}
let previewCache;
export async function customerMedia({env = process.env, fetchImpl = fetch, now = Date.now()} = {}) {
  let rows;
  if (env.VERCEL_ENV === 'preview') {
    // Public GET only: preview customer cards use the store's existing, owner-approved
    // public images and announcements. Test checkout, admin writes, and inventory stay isolated.
    if (previewCache?.fetchImpl === fetchImpl && now < previewCache.expires) rows = previewCache.rows;
    else {
      try {
        const response = await fetchImpl(productionMediaURL, {headers:{Accept:'application/json'}, signal:AbortSignal.timeout(6500)});
        if (!response.ok) throw Error('Public media unavailable');
        const result = await response.json();
        if (!Array.isArray(result.media)) throw Error('Invalid media feed');
        rows = result.media;
        previewCache = {rows, expires: now + 30000, fetchImpl};
      } catch { rows = previewCache?.fetchImpl === fetchImpl ? previewCache.rows : []; }
    }
  } else {
    const result = await publicMedia({env, fetchImpl});
    if (result.status === 200) rows = result.body.media;
  }
  // The verified 32-image snapshot is from the same public feed, never old bundled photos.
  const resolved = new Map(Object.keys(snapshot).map(id => [id, {
    id, kind:'product', title:'', description:'', enabled:true, deleted:false,
    image_url:snapshotPhoto(id), cta:'discover', sort_order:0,
  }]));
  for(const r of rows || []) {
    if (r?.kind === 'product' && codePattern.test(r.id)) {
      const image_url = productPhoto(r.id, [r]);
      resolved.set(r.id, {...r, image_url: image_url === missingPhoto ? null : image_url});
    }
  }
  return {status:200,body:{media:withCustomerBoard([...resolved.values(), ...(rows||[]).filter(r=>r?.kind==='slide')])}};
}
