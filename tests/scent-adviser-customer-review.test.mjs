import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import handler from '../api/scent-advisor.mjs';

const stale = { favoriteFamilies: ['fresh', 'woody', 'Fresh'], preferredNotes: ['fresh', 'woody'], dislikes: ['floral'], moods: [], occasions: [] };
const priorMen = [{ productId: 'NV-001' }, { productId: 'NV-005' }];
async function ask(message, fields = {}) {
  let status, payload;
  await handler({ method: 'POST', body: { message, ...fields } }, {
    status(code) { status = code; return this; },
    json(value) { payload = value; },
  });
  assert.equal(status, 200);
  assert.match(payload.reply, /၆ နာရီခန့်|approximately 6 hours/iu);
  return payload;
}
for (const [label, prompt] of [
  ['mother birthday', 'အမေ့မွေးနေ့လက်ဆောင်၊ အနံ့မပြင်း၊ လူကြီးဆန်'],
  ['woman, light scent', 'မိန်းကလေးသုံးဖို့ အနံ့မပြင်းတာ'],
  ['woman speaking for herself', 'ကျွန်မအတွက် သင်းသင်းလေး ရွေးပေးပါ'],
  ['woman gift with named preference', 'အမေ့အတွက် လက်ဆောင် ပန်းနံ့လေး ရွေးပေးပါ'],
]) test(label + ' gets a suitable single answer on the first turn', async () => {
  const result = await ask(prompt, { profile: stale, purchaseHistory: priorMen });
  assert.equal(result.recommendations.length, 1);
  assert.equal(result.recommendations[0].category, 'Women');
  assert.equal(result.recommendations[0].longevityHours, 6);
  assert.ok(result.reply.includes(result.recommendations[0].id));
  for (const key of ['family','notes','matchedFamilies','matchedNotes','seasonalMatches']) assert.ok(Array.isArray(result.recommendations[0][key]));
  assert.doesNotMatch(result.reply, /NV-001|ဘရို|လတ်ဆတ်တာလား၊ ချိုနွေးတာလား/iu);
  assert.deepEqual(result.profile.dislikes, []);
});
test('explicit self preference starts a clean profile without duplicate family/note chips', async () => {
  const result = await ask('သစ်သားနံ့လေး ကြိုက်တယ် ရွေးပေးပါ', {profile:stale});
  const tags = [...result.profile.favoriteFamilies,...result.profile.preferredNotes];
  assert.equal(new Set(tags).size, tags.length);
  assert.ok(tags.includes('woody'));
  assert.ok(!tags.includes('fresh'));
});
test('ordering instructions explain COD, delivery confirmation and both support contacts', async () => {
  const result = await ask('ဘယ်လို order လုပ်ရမလဲ');
  assert.deepEqual(result.recommendations, []);
  assert.match(result.reply, /COD/u);
  assert.match(result.reply, /ပို့ခ/u);
  assert.match(result.reply, /09668781312/u);
  assert.match(result.reply, /@Nova_266/u);
});
test('explicit purchase intents preserve single canonical code, price and name', async () => {
  for (const [prompt,id,name,price] of [
    ['NV-005 10ml ယူမယ်','NV-005','Acqua Marine','15,000'],
    ['NV ၀၀၉ 30ml မှာမယ်','NV-009','Miss Charm','35,000'],
    ['NV-021 30ml ယူမယ်','NV-021','Wood & Sea Salt','35,000'],
  ]) {
    const result = await ask(prompt, {profile:stale});
    assert.deepEqual(result.recommendations.map(p=>[p.id,p.code,p.name]),[[id,id,name]]);
    assert.ok(result.reply.includes(price));
    assert.match(result.reply,/အော်ဒါမတင်ရသေး/);
  }
  const bad = await ask('NV-999 10ml ယူမယ်');
  assert.deepEqual(bad.recommendations, []);
});
test('duration and warm price replies do not suggest a product', async () => {
  assert.deepEqual((await ask('ဘယ်လောက်ကြာခံလဲ')).recommendations, []);
  const pricing = await ask('ဈေးဘယ်လောက်လဲ');
  assert.deepEqual(pricing.recommendations, []);
  assert.match(pricing.reply,/15,000.*35,000/u);
  assert.match(pricing.reply,/ဘယ်ဘက်ကို ပိုကြိုက်လဲ/u);
});
test('storefront exposes localized chips, a canonical code, wear time and bounded user-local history', () => {
  const app = readFileSync(new URL('../App.tsx', import.meta.url),'utf8');
  assert.match(app,/advisorTags\(\[\.\.\.profile\.favoriteFamilies, \.\.\.profile\.preferredNotes\]/);
  assert.match(app,/\{item\.id\} · \{products\.find/);
  assert.match(app,/အနံ့ခံချိန် ၆ နာရီခန့်/);
  assert.match(app,/AsyncStorage\.getItem\(advisorHistoryKey\(id\)\)/);
  assert.match(app,/AsyncStorage\.setItem\(advisorHistoryKey\(id\), value\)/);
  assert.doesNotMatch(app,/CURATED FOR YOUR PROFILE|Your fragrance profile|မင်္ဂလာပါ ဘရို/u);
});
