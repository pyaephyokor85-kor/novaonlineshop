import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/scent-advisor.mjs';
import catalog from '../data/nova-catalog.json' with { type: 'json' };

const stale = { favoriteFamilies: ['amber','woody','amber'], preferredNotes: ['vanilla','amber'], dislikes: ['floral'] };
const history = [
  { from:'user', text:'NV-010 က ဘယ်လိုအနံ့လဲ' },
  { from:'nova', text:'NV-010 Le Male Elixir က vanilla နွေးနွေးပါ။' },
];
async function ask(message, extras = {}) {
  let status, result;
  await handler({ method:'POST', body:{message, ...extras} }, {
    status(value) { status = value; return this; },
    json(value) { result = value; return this; },
  });
  assert.equal(status, 200);
  assert.ok(result.recommendations.length <= 1);
  return result;
}
const context = { profile:stale, history, purchaseHistory:[{productId:'NV-010'}] };
for (const [title, message, audience] of [
  ['girlfriend with sweet and gentle request', 'ရည်းစားလက်ဆောင် ချိုနူးမိန်းကလေးဆန် မပြင်းတာ ၃ ခု ညွှန်းပေး', /^(?:Women|Unisex)$/u],
  ['mother gift despite stale male preference', 'အမေ့အတွက် မွေးနေ့လက်ဆောင် အနံ့မပြင်းနူးညံ့ လူကြီးဆန်တာ', /^(?:Women|Unisex)$/u],
  ['boyfriend gift', 'ကောင်လေးလက်ဆောင် သင်းသင်းလေး ရွေးပေးပါ', /^(?:Men|Unisex)$/u],
  ['gift replaces a mismatched explicit SKU', 'NV-010 လို့ကြားဖူးတယ် ဒါပေမယ့် အမေ့လက်ဆောင် အနံ့မပြင်းတာ ရွေးပေးပါ', /^(?:Women|Unisex)$/u],
]) test(title + ': one first-turn canonical recommendation', async () => {
  const result = await ask(message, context);
  const [card] = result.recommendations;
  assert.ok(card);
  assert.match(card.category, audience);
  assert.ok(result.reply.includes(card.id + ' ' + card.name));
  assert.match(result.reply, /၆ နာရီခန့်/u);
  assert.doesNotMatch(result.reply, /ဘရို|ဘယ်ဘက်ကို ပိုကြိုက်လဲ/u);
  assert.equal(card.longevityHours, 6);
});

test('headache concern explains tester without promising a symptom-free scent', async () => {
  const result = await ask('ကျွန်မ မိန်းကလေးပါ။ အနံ့ပြင်းတာ ခေါင်းကိုက်တတ်လို့ မပြင်းတာ ရွေးပေး', context);
  assert.match(result.recommendations[0].category, /^(?:Women|Unisex)$/u);
  assert.match(result.reply, /အာမမခံနိုင်.*စက္ကူစ/u);
  assert.doesNotMatch(result.reply, /ဘရို/u);
});

test('promotion and delivery each return a direct answer, without guessed terms or cards', async () => {
  const promo = await ask('NV-010 promotion ရှိလား');
  assert.deepEqual(promo.recommendations, []);
  assert.match(promo.reply, /Live Board/u);
  assert.deepEqual(promo.action, { label:'Live Board ကြည့်ရန်', href:'/?section=live-board' });
  assert.doesNotMatch(promo.reply, /[0-9]+%|NV-010/u);
  const shipping = await ask('ရန်ကုန် ပို့ခ ဘယ်လောက်လဲ');
  assert.deepEqual(shipping.recommendations, []);
  assert.match(shipping.reply, /Viber 09668781312.*Telegram @Nova_266/u);
  assert.doesNotMatch(shipping.reply, /COD|ကျပ်/u);
});

test('specific 6-hour answer uses NV-029 canonical product identity and family', async () => {
  const result = await ask('NV-029 ဘယ်လောက်ခံလဲ', context);
  const item = catalog.find(item => item.id === 'NV-029');
  assert.deepEqual(result.recommendations, []);
  assert.match(result.reply, /^NV-029 Oud Sublime က ၆ နာရီခန့်/u);
  assert.ok(result.reply.includes(item.familyLabel || item.scentType));
  assert.equal((result.reply.match(/၆ နာရီ/gu) || []).length, 1);
  assert.doesNotMatch(result.reply, /Arabic woody|7–10/u);
});

test('specific order names exactly one item and provides contacts', async () => {
  const result = await ask('NV-005 10ml ယူမယ်', context);
  assert.deepEqual(result.recommendations.map(x=>x.id), ['NV-005']);
  assert.match(result.reply, /NV-005 Acqua Marine.*15,000/u);
  assert.match(result.reply, /Viber 09668781312.*Telegram @Nova_266/u);
  assert.match(result.reply, /အော်ဒါမတင်ရသေး/u);
  assert.doesNotMatch(result.reply, /NV-010|NV-001/u);
});

test('comparison mentions both in order but gives exactly one eligible card', async () => {
  const result = await ask('NV-005 vs NV-001 ဘာကွာလဲ၊ ရုံးတက်ဖို့ ဘယ်ဟာရွေးမလဲ', context);
  assert.ok(result.reply.indexOf('NV-005 Acqua Marine') < result.reply.indexOf('NV-001 Blue Essence'));
  assert.match(result.reply, /NV-005 Acqua Marine/u);
  assert.match(result.reply, /NV-001 Blue Essence/u);
  assert.equal(result.recommendations.length, 1);
  assert.ok(['NV-001','NV-005'].includes(result.recommendations[0].id));
});

test('answers budget against actual sizes including Burmese numerals; never promises shipping', async () => {
  const low = await ask('10ml ကို ဘတ်ဂျက် ၁၂၀၀၀ ကျပ်အောက် ရမလား');
  assert.match(low.reply, /15,000.*မဝင်/u);
  assert.deepEqual(low.recommendations, []);
  const fit = await ask('ဘတ်ဂျက် ၂၀,၀၀၀ ကျပ်နဲ့ မိန်းကလေးသုံးဖို့ အနံ့ရွေးပေး', context);
  assert.match(fit.reply, /15,000.*ဘတ်ဂျက်ထဲ ဝင်.*ပို့ခ မပါ/u);
  assert.match(fit.recommendations[0].category, /^(?:Women|Unisex)$/u);
  const size = await ask('NV-005 30ml ဘတ်ဂျက် ၃၅,၀၀၀ ကျပ်');
  assert.match(size.reply, /35,000.*ဘတ်ဂျက်ထဲ ဝင်/u);
});

test('explicit canonical answer and an interview first pick', async () => {
  const miss = await ask('NV-009 က ဘယ်လိုအနံ့လဲ', context);
  assert.match(miss.reply, /^NV-009 Miss Charm/u);
  assert.doesNotMatch(miss.reply, /Wood & Sea Salt/u);
  const interview = await ask('အင်တာဗျူးသွားဖို့ အနံ့မပြင်းတာ', context);
  assert.equal(interview.recommendations.length, 1);
  assert.match(interview.reply, /အင်တာဗျူး.*သင်းသင်းလေး/u);
  assert.match(interview.reply, /tester/u);
});

test('overfull model answer yields only first eligible card and no extra scent text', async t => {
  const key = process.env.NOVA_AI_AGENT;
  t.after(() => { if (key === undefined) delete process.env.NOVA_AI_AGENT; else process.env.NOVA_AI_AGENT = key; });
  process.env.NOVA_AI_AGENT = 'test-key';
  t.mock.method(globalThis, 'fetch', async () => ({
    ok:true, status:200,
    json:async () => ({ choices:[{message:{content:JSON.stringify({
      reply:'NV-001 Blue Essence, NV-005 Acqua Marine or NV-021 Wood & Sea Salt.',
      recommendationIds:['NV-001', 'NV-005', 'NV-021'],
    })}}] }),
  }));
  const result = await ask('Recommend a fresh perfume.');
  assert.deepEqual(result.recommendations.map(x=>x.id), ['NV-001']);
  assert.doesNotMatch(result.reply, /NV-005|NV-021/u);
  assert.match(result.reply, /NV-001 Blue Essence/u);
});
