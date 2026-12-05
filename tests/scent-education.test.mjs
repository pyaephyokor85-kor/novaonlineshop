import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/scent-advisor.mjs';
import { scentEducationReply } from '../lib/scent-education.mjs';

async function ask(message, history = []) {
  let status, body;
  await handler({ method: 'POST', body: { message, history } }, {
    status(code) { status = code; return this; },
    json(result) { body = result; }
  });
  assert.equal(status, 200);
  return body;
}

test('three stages are explained separately with practical examples and no exact time promises', async () => {
  const result = await ask('ရေမွှေး note 3ခု အသေးစိတ် ရှင်းပြပါ');
  assert.deepEqual(result.recommendations, []);
  for (const word of ['Top note', 'Heart note', 'Base note', 'သံပရာ', 'စံပယ်', 'စန္ဒကူး', 'တဖြည်းဖြည်း']) assert.ok(result.reply.includes(word));
  assert.doesNotMatch(result.reply, /\d+\s*နာရီ|catalog|verified/iu);
});

test('one note is explained without repeating all three, even on follow-up', async () => {
  const history = [{ from: 'user', text: 'Heart note က ဘာလဲ' }, { from: 'nova', text: 'ခဏကြာတဲ့အချိန်ပါ။' }];
  const result = await ask('ပိုရှင်းပြပါ', history);
  assert.match(result.reply, /Heart note/);
  assert.doesNotMatch(result.reply, /Top note|Base note/);
  assert.deepEqual(result.recommendations, []);
});

test('families and stages answer separately or together as requested', async () => {
  const overview = await ask('scent family အသေးစိတ် ရှင်းပြပါ');
  assert.match(overview.reply, /ရေမွှေးတစ်ပုလင်းလုံး/);
  assert.doesNotMatch(overview.reply, /Top note/);
  const both = await ask('note ၃ ခု နဲ့ scent family အသေးစိတ် သိချင်တယ်');
  assert.match(both.reply, /Top note/);
  assert.match(both.reply, /Scent family/);
  assert.deepEqual(both.recommendations, []);
});

test('family words, spelling variants and descriptions get Burmese examples, not cards', async () => {
  for (const [message, expected] of [
    ['woody ဆိုတာ ဘယ်လိုအနံ့လဲ', /ခဲတံ/],
    ['smoky ကရော', /မီးဖို/],
    ['lather ဆိုတာ ဘာလဲ', /သားရေအိတ်/],
    ['floral sweet ဆိုတာ', /ပန်းနံ့.*ချိုနံ့/],
    ['မိုးရွာပြီး မြေစိုနံ့လေးကို ကြိုက်တယ်', /Earthy ဘက်နဲ့ နီး/],
    ['မီးဖိုငြိမ်းခါစ ထင်းနံ့နဲ့ သားရေအိတ်နံ့ကို ကြိုက်တယ်', /Smoky နဲ့ Leather/],
  ]) {
    const result = await ask(message);
    assert.match(result.reply, expected);
    assert.doesNotMatch(result.reply, /NV-\d|catalog|verified/iu);
    assert.deepEqual(result.recommendations, []);
  }
});

test('a customer who cannot name a smell gets one neutral discovery question', async () => {
  const result = await ask('ဘာနံ့ကြိုက်မှန်း မသိဘူး');
  assert.match(result.reply, /သစ်သားခြောက်.*သားရေအိတ်.*ပန်းစည်း/);
  assert.equal((result.reply.match(/\?/g) || []).length, 1);
  assert.deepEqual(result.recommendations, []);
});

test('scent glossary never intercepts an explicit recommendation, stock, price or English preference', () => {
  for (const message of ['woody ရနံ့ တစ်မျိုး ရွေးပေးပါ', 'floral sweet ရှိလား', 'woody ဈေးဘယ်လောက်လဲ', 'I hate oud', 'I want a fresh daytime scent', 'smoky နံ့ ဘာရေမွှေးသုံးရမလဲ']) {
    assert.equal(scentEducationReply(message), null, message);
  }
});
