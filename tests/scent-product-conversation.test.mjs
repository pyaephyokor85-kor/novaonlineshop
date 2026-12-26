
import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/scent-advisor.mjs';
import catalog from '../data/nova-catalog.json' with { type: 'json' };

async function ask(message, history) {
  let status, data;
  const result = { status(value) { status=value; return this; }, json(value) { data=value; return this; } };
  await handler({method:'POST',body:{message, history}}, result);
  assert.equal(status, 200);
  return data;
}
const chat = (text, from='user') => ({from,text});
for (const product of catalog) {
  test(product.id + ' explains the scent and gives advice with its own card', async () => {
    const result = await ask(product.id + ' က ဘယ်လိုအနံ့လဲ');
    assert.deepEqual(result.recommendations.map(p=>p.id),[product.id]);
    assert.match(result.reply,/^[^\n]+\n\n[^\n]+\n\nကြာရှည်ခံချိန်: ၆ နာရီခန့်/u);
    assert.ok(result.reply.includes(product.name));
    assert.doesNotMatch(result.reply,/ကျပ်|COD|မှာယူရန်|ဝယ်လိုက်/u);
    assert.equal(result.fallback,false);
    const follow = await ask('ရုံးမှာသုံးလို့ အဆင်ပြေလား', [chat(product.id + ' က ဘယ်လိုအနံ့လဲ'),chat(result.reply,'nova')]);
    assert.deepEqual(follow.recommendations.map(p=>p.id),[product.id]);
    assert.ok(follow.reply.includes(product.name));
  });
}
test('Burmese numerals, code without hyphen, and scent typo', async () => {
  assert.deepEqual((await ask('nv၀၀၃ ကဘယ်လိုအနံလည်း')).recommendations.map(p=>p.id),['NV-003']);
});
test('sweetness and lighter alternative keep the correct card', async () => {
  const history=[chat('NV-028 က ဘယ်လိုအနံ့လဲ')];
  assert.match((await ask('ဒီအနံ့ ချိုလား',history)).reply,/ချိုတဲ့ဘက်/);
  const lighter = await ask('ပိုပေါ့တာလေး ရှိလား',history);
  assert.deepEqual(lighter.recommendations.map(p=>p.id), ['NV-016']);
  assert.match(lighter.reply,/White Tea Bliss/);
  const nested = await ask('ရုံးမှာသုံးလို့ အဆင်ပြေလား',[...history,chat('ချိုလား')]);
  assert.deepEqual(nested.recommendations.map(p=>p.id),['NV-028']);
});
test('unknown SKU and unrelated intervening turns do not pick a stale product', async () => {
  const missing = await ask('NV-999 က ဘယ်လိုအနံ့လဲ');
  assert.deepEqual(missing.recommendations,[]);
  assert.match(missing.reply,/မတွေ့/);
  const intervening = await ask('ချိုလား',[chat('NV-028 က ဘယ်လိုအနံ့လဲ'),chat('ကျေးဇူးပါ')]);
  assert.doesNotMatch(intervening.reply,/Candy Love/);
});
test('Vanilla Gourmand and corrected Fresh Aquatic descriptions', async () => {
  assert.match((await ask('NV-003 က ဘယ်လိုအနံ့လဲ')).reply,/ဗနီလာ/);
  assert.match((await ask('NV-029 က ဘယ်လိုအနံ့လဲ')).reply,/Fresh Aquatic/);
});
test('after offering a lighter scent, office advice follows the actual offered scent', async () => {
  const question = chat('NV-028 က ဘယ်လိုအနံ့လဲ');
  const start = await ask(question.text);
  const alternativeRequest = chat('ပိုပေါ့တာလေး ရှိလား');
  const history = [question, chat(start.reply, 'nova'), alternativeRequest];
  const answer = await ask(alternativeRequest.text, history.slice(0, -1));
  const followUp = 'ဒါဆို ရုံးမှာ သုံးလို့ရလား';
  const next = await ask(followUp, [...history, chat(answer.reply, 'nova')]);
  assert.deepEqual(next.recommendations.map(p=>p.id), ['NV-016']);
  assert.match(next.reply, /White Tea Bliss/);
  assert.doesNotMatch(next.reply, /Candy Love/);
  const missing = await ask(followUp, history);
  assert.deepEqual(missing.recommendations, []);
  assert.match(missing.reply, /ဘယ်ရနံ့ကို ဆိုလိုတာလဲ/);
});
