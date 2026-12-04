import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/scent-advisor.mjs';

async function ask(message, history = []) {
  let status;
  let result;
  await handler({ method: 'POST', body: { message, history } }, {
    status(code) { status = code; return this; },
    json(payload) { result = payload; }
  });
  assert.equal(status, 200);
  return result;
}

async function withModel(reply, ids, fn) {
  const old = globalThis.fetch;
  const key = process.env.NOVA_AI_AGENT;
  process.env.NOVA_AI_AGENT = 'test-key';
  globalThis.fetch = async (_url, opts) => {
    const body = JSON.parse(opts.body);
    assert.match(body.messages[0].content, /answer the specific question first/);
    return { ok: true, status: 200, json: async () => ({
      choices: [{ message: { content: JSON.stringify({ reply, recommendationIds: ids }) } }]
    }) };
  };
  try { await fn(); }
  finally {
    globalThis.fetch = old;
    if (key === undefined) delete process.env.NOVA_AI_AGENT;
    else process.env.NOVA_AI_AGENT = key;
  }
}

test('Burmese perfume basics give short advice without sales cards', async () => {
  const result = await ask('ရေမွှေးအကြောင်း ဘာတွေ သိသင့်လဲ');
  assert.match(result.reply, /စစချင်းနမ်းပြီး မဆုံးဖြတ်/);
  assert.ok(result.reply.length < 300);
  assert.deepEqual(result.recommendations, []);
});

test('specific longevity question takes priority over general introduction', async () => {
  const result = await ask('ရေမွှေးအကြောင်း မေးချင်လို့၊ ကြာကြာခံအောင် ဘယ်လိုလုပ်ရမလဲ');
  assert.match(result.reply, /lotion/);
  assert.deepEqual(result.recommendations, []);
});

test('standalone price is unchanged and does not show cards', async () => {
  const result = await ask('10ml ဈေးဘယ်လောက်လဲ');
  assert.match(result.reply, /၁၅,၀၀၀|15,000/);
  assert.doesNotMatch(result.reply, /30ml/);
  assert.deepEqual(result.recommendations, []);
});

test('general knowledge accepts short conversational Burmese, no cards', async () => {
  const reply = 'ရနံ့တွေ ပေါင်းလိုက်တဲ့အခါ ထွက်လာတဲ့ အနံ့တစ်ခုကို accord လို့ခေါ်တာပါ။';
  await withModel(reply, [], async () => {
    const result = await ask('ရေမွှေး accord ဆိုတာ ဘာလဲ');
    assert.equal(result.reply, reply);
    assert.equal(result.fallback, false);
    assert.deepEqual(result.recommendations, []);
  });
});

test('malformed or unsolicited long knowledge responses never go to the chat', async () => {
  for (const reply of ['ရေမွှေးအကြောင်း မTEST စမ်းပါ။', '◌ရနံ့ ဝေးဝေးသွားပါတယ်။', ('ရေမွှေးအကြောင်း ပြောပြပါမယ်။ ').repeat(50)]) {
    await withModel(reply, [], async () => {
      const result = await ask('ရေမွှေး accord ဆိုတာ ဘာလဲ');
      assert.notEqual(result.reply, reply);
      assert.deepEqual(result.recommendations, []);
      assert.equal(result.fallback, true);
    });
  }
});

test('unsolicited model product cards are rejected for a knowledge question', async () => {
  await withModel('NOVA ရေမွှေး ဒီတစ်မျိုး သုံးကြည့်ပါ။', ['NV-005'], async () => {
    const result = await ask('ရေမွှေး accord ဆိုတာ ဘာလဲ');
    assert.deepEqual(result.recommendations, []);
    assert.equal(result.fallback, true);
  });
});

test('a clean recommendation can still produce exactly one correct card', async () => {
  const reply = 'ရုံးတက်ဖို့ဆို NV-005 Acqua Marine လေး စမ်းကြည့်ပါ။';
  await withModel(reply, ['NV-005'], async () => {
    const result = await ask('ရုံးတက်ဖို့ NV-005 တစ်မျိုးတည်း အကြံပေးပါ');
    assert.equal(result.reply, reply);
    assert.deepEqual(result.recommendations.map(item => item.id), ['NV-005']);
  });
});
