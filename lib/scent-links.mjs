export const SHOP_ORIGIN = 'https://novaonlineshop.vercel.app';
const scentCode = /^NV-(?:00[1-9]|0[12][0-9]|03[0-2])$/;
export function normalizeScentCode(value) {
  const text = String(value ?? '').normalize('NFKC').trim().toUpperCase().replace(/[‐‑‒–—−]/g, '-');
  const match = text.match(/^(?:NV\s*-?\s*)?(\d{1,3})$/);
  if (!match) return null;
  const code = 'NV-' + match[1].padStart(3,'0');
  return scentCode.test(code) ? code : null;
}
export function scentPath(value) {
  const code = normalizeScentCode(value);
  return code ? '/scent/' + code : null;
}
export function scentLinkState(pathname, search = '') {
  const route = String(pathname ?? '').match(/^\/scent\/([^/]+)\/?$/);
  const detail = route ? normalizeScentCode(route[1]) : null;
  const raw = pathname === '/' ? new URLSearchParams(search).get('q')?.trim().slice(0, 100) : '';
  return { detail, query: normalizeScentCode(raw) ?? raw ?? '' };
}
