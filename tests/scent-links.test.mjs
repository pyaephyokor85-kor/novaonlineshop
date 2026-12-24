import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { normalizeScentCode, scentLinkState, scentPath, SHOP_ORIGIN } from '../lib/scent-links.mjs';
import { filterStorefront } from '../lib/storefront-discovery.mjs';

const catalog = JSON.parse(readFileSync(new URL('../data/nova-catalog.json', import.meta.url), 'utf8'));
const sitemap = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
test('printed QR URLs seed search and match exactly the requested product', () => {
  for (const p of catalog) {
    const entry = scentLinkState('/', '?q='+p.id.toLowerCase()+'&utm_source=qr');
    assert.deepEqual(entry, {detail:null,query:p.id});
    assert.deepEqual(filterStorefront(catalog,{query:entry.query}).map(x=>x.id),[p.id]);
  }
  assert.equal(normalizeScentCode('nv029'), 'NV-029');
  assert.deepEqual(scentLinkState('/promo/new-year','?q=NV-029'), {detail:null,query:''});
  assert.equal(scentLinkState('/','?q=%20').query,'');
  assert.equal(scentLinkState('/scent/NV-999','').detail,null);
});
test('all 32 canonical product links are routable and listed once, plus home', () => {
  const locs = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g),m=>m[1]);
  assert.deepEqual(locs,[SHOP_ORIGIN+'/',...catalog.map(p=>SHOP_ORIGIN+scentPath(p.id))]);
  const productRoute = config.routes.find(r=>r.dest==='/scent/$1.html');
  const route = new RegExp(productRoute.src);
  for (const p of catalog) {
    const url = scentPath(p.id);
    assert.equal(route.exec(url)?.[1],p.id);
    assert.equal(scentLinkState(url,'?q=NV-999').detail,p.id);
  }
  for (const x of ['NV-000','NV-033','unknown','../admin']) assert.equal(route.test('/scent/'+x),false);
  assert.ok(config.routes.findIndex(r=>r.handle==='filesystem') < config.routes.indexOf(productRoute));
  assert.ok(config.routes.findIndex(r=>r.status===404) > config.routes.indexOf(productRoute));
});
test('NV-003 catalog has the merchant-confirmed Vanilla Gourmand family', () => {
  const p = catalog.find(p=>p.id==='NV-003');
  assert.equal(p.familyLabel,'Vanilla Gourmand');
  assert.equal(p.scentType,'Vanilla Gourmand');
  assert.deepEqual(p.family,['vanilla','gourmand']);
});
