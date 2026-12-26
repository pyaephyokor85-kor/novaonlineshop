import productAdvice from '../data/nova-product-advice.my.json' with { type: 'json' };

const describe = /ဘယ်\s*လို\s*(?:အ)?[နဏ]ံ(?:့)?|ဘာ\s*(?:အ)?[နဏ]ံ(?:့)?|အနံ့.{0,7}(?:ဘယ်လို|ဘာလဲ|ရှင်းပြ)|ရနံ့.{0,7}(?:ဘယ်လို|ရှင်းပြ)|ရနံ့အကြောင်း|အနံ့အကြောင်း|(?:အနံ့|ရနံ့)\s*(?:လေး)?\s*(?:ပြော|ရှင်း)ပြ|ဘယ်လိုရနံ|what does .{1,65} smell like|describe (?:the scent|nv)/iu;
const commerce = /ဈေး|စျေး|ဘယ်လောက်|ပို့ခ|ပို့ပေး|ငွေချေ|အော်ဒါ|ဝယ်|မှာယူ|မှာချင်|ပစ္စည်းရှိ|လက်ကျန်|ပါဝင်ပစ္စည်း|အကြာကြီး|ဘယ်နှနာရီ|compare|price|stock|ingredients|lasts|\bcod\b/iu;
const compare = /ဘယ်ဟာ|ဘာကွာ|နှိုင်း|တခြား|အစားထိုး|similar|alternative|ပို.{0,12}(?:ပေး|ရှိ)|နဲ့တူ/iu;
const fit = /ရုံး|အလုပ်|နေ့တိုင်း|နေ့စဉ်|ညစာ|ချိန်းတွေ့|ပါတီ|ညနေ|office|daily|date night|party/iu;
const fitRequest = /အဆင်ပြေ|ရလား|လို့ရ|ကိုက်|သင့်|သင့်|ကောင်းလား|အတွက်လား|သုံးလား|ဆွတ်လား|ယူသင်|သုံးရင်|ဆွတ်ရင်|ရော|လား|လဲ|[\?？]/iu;
const sweet = /^(?:(?:အဲဒါ|ဒါ|ဒီတစ်ခု|ဒီအနံ့|အဲဒီအနံ့|ဒါဆို)\s*(?:က|ရော)?\s*)?(?:အချို|ချို)\s*(?:လား|သလား|လဲ|မှာလား|အီလား|လွန်းလား|တာလား|တာများလား|မျိုးလား)[။?？\s]*$/iu;
const lighter = /^(?:(?:ဒီ(?:တစ်ခု|အနံ့|ဟာ)|အဲ(?:ဒါ|ဒီအနံ့)|ဒါဆို)(?:ထက်|ထက်တော့)?\s*)?(?:ဒီထက်\s*)?ပို\s*(?:ပေါ့|လတ်ဆတ်|မချို)\s*(?:တာ|တဲ့(?:ရနံ့|အနံ့)?(?:မျိုး)?|မယ့်(?:ဟာ|အနံ့)?)\s*(?:လေး)?\s*(?:ရှိလား|ရွေးပေး|ညွှန်းပေး|ပြောပြပါ|ပြပါ|ရော)[။?？\s]*$/iu;
const guide = /^(?:(?:အဲဒါ|အဲဒီအနံ့|ဒီအနံ့|ဒါဆို|ဒါ)\s*(?:က|ရော)?\s*)?(?:ဘယ်သူ.{0,10}ကိုက်|ဘယ်လိုလူ.{0,14}(?:ကြိုက်|ကိုက်|သင့်)|ဘယ်အချိန်.{0,10}(?:သုံး|ဆွတ်)|သုံးဖို့ကောင်းလား|ယူသင့်လား|ယူသင့်လား|ဝယ်သင့်လား|ကိုက်လား|အကြံပေးပါ)[။?？\s]*$/iu;
const shade = /ညစာ|ချိန်းတွေ့|ပါတီ|ညနေ|date night|party/iu;
const lighterIds = ['NV-016', 'NV-005', 'NV-021'];
const isMyanmar = text => /[\u1000-\u109F]/u.test(text);

function fitTip(text, direction, tip) {
  if (!fit.test(text)) return tip;
  if (direction === 'unclear') return tip;
  if (shade.test(text)) {
    return direction === 'sweet'
      ? 'ညနေထွက်ဖို့ နွေးနွေးချိုချို ရနံ့ကြိုက်ရင် လိုက်တယ်။ ' + tip
      : 'ညနေထွက်ရင်လည်း သုံးလို့ရပါတယ်။ ရနံ့ကို ချိုနွေးတာထက် ' + (direction === 'fresh' ? 'လတ်လတ်ဆတ်ဆတ်' : 'အနံ့အလွှာလေးပါတာ') + ' ကြိုက်ရင် ပိုကိုက်မယ်။';
  }
  return direction === 'sweet'
    ? 'ရုံးမှာ ချိုနံ့ သိသာမှာ စိုးရင် လက်ကောက်ဝတ်မှာ နည်းနည်းစမ်းကြည့်ပါ။ အချိုမကြိုက်ရင် လတ်ဆတ်တဲ့ဘက်ကို ရွေးတာ ပိုကိုက်မယ်။'
    : direction === 'fresh'
      ? 'ရုံးတက်တာ၊ နေ့တိုင်းသုံးတာအတွက် လတ်လတ်ဆတ်ဆတ်နဲ့ ချိုမအီတာ ကြိုက်ရင် ဒီရနံ့ကို စမ်းကြည့်ပါ။'
      : 'ရုံးမှာ ဆွတ်မယ်ဆို နည်းနည်းနဲ့ စမ်းကြည့်ပါ။ ' + tip;
}

export function productConversation(message, history, catalog, lookup) {
  if (!isMyanmar(message)) return null;
  const exact = lookup(message);
  if (exact.unknownSkus.length || exact.ids.length > 1) return null;
  const contextual = exact.ids.length === 0;
  const query = contextual ? message : message.replace(/\bnv\s*[-_ ]?\s*[0-9၀-၉]{1,3}(?![0-9၀-၉])\s*(?:ရဲ့|က|ကို|နဲ့ရော|ရော)?\s*/giu, '').trim();
  const askSweet = sweet.test(query);
  const askLighter = lighter.test(query);
  if ((compare.test(message) && !askLighter) || (commerce.test(message) && !guide.test(query))) return null;
  const askFit = fit.test(message) && fitRequest.test(message);
  const askGuide = guide.test(query);
  const askDescription = describe.test(message);
  if (!askDescription && !askSweet && !askFit && !askGuide && !askLighter) return null;
  let productId = exact.ids[0];
  if (contextual) {
    if (message.length > 95 || (!askSweet && !askFit && !askGuide && !askLighter)) return null;
    // Use the latest unambiguous product, including a lighter option that
    // actually appeared in the assistant's reply. Don't revive an older SKU
    // when the shopper changes topic or there is no answer to the comparison.
    const priorTurns = [...history];
    if (priorTurns.at(-1)?.role === 'user' && priorTurns.at(-1).content === message) priorTurns.pop();
    let assistantReply = '';
    for (const turn of priorTurns.reverse()) {
      if (turn.role === 'assistant') {
        if (!assistantReply) assistantReply = turn.content;
        continue;
      }
      const prior = lookup(turn.content);
      const priorQuery = turn.content.replace(/^\s*nv\s*[-_ ]?\s*[0-9၀-၉]{1,3}\s*(?:ရဲ့|က|ကို|နဲ့ရော|ရော)?\s*/iu, '').trim();
      if (lighter.test(priorQuery)) {
        const mentioned = lookup(assistantReply);
        if (!mentioned.unknownSkus.length && mentioned.ids.length === 1 && lighterIds.includes(mentioned.ids[0])) {
          productId = mentioned.ids[0];
          break;
        }
        return {
          reply: 'ဘယ်ရနံ့ကို ဆိုလိုတာလဲဗျ။ နာမည် ဒါမှမဟုတ် NV နံပါတ်လေး ပြောပေးရင် ဆက်ရွေးပေးမယ်။',
          recommendations: [],
        };
      }
      assistantReply = '';
      if (prior.unknownSkus.length || prior.ids.length > 1 || compare.test(turn.content)) return null;
      if (prior.ids.length === 1) {
        if (describe.test(turn.content) || sweet.test(turn.content.replace(/\bnv\s*[-_ ]?\s*[0-9၀-၉]{1,3}\s*(?:ရဲ့|က|ကို|ရော)?\s*/giu, '').trim()) || (fit.test(turn.content) && fitRequest.test(turn.content))) productId = prior.ids[0];
        break;
      }
      if (!sweet.test(turn.content) && !guide.test(turn.content) && !(fit.test(turn.content) && fitRequest.test(turn.content))) return null;
    }
  }
  const product = catalog.find(entry => entry.id === productId);
  const entry = productAdvice[productId];
  if (!product || !entry) return null;
  if (askLighter) {
    const options = entry.direction === 'fresh' ? ['NV-005', 'NV-021', 'NV-016'] : lighterIds;
    const alternative = options.filter(id => id !== productId)
      .map(id => catalog.find(product => product.id === id))
      .find(Boolean);
    if (!alternative) return null;
    const next = productAdvice[alternative.id];
    return {
      reply: alternative.name + ' လေး စမ်းကြည့်ပါ။ ' + next.scent + ' လတ်လတ်ဆတ်ဆတ်နဲ့ ချိုမအီတဲ့ဘက် လိုချင်ရင် ဒီတစ်မျိုးကို ရွေးမယ်။',
      recommendations: [alternative],
    };
  }
  let detail;
  if (askSweet) {
    detail = entry.direction === 'sweet' ? 'ချိုတဲ့ဘက်ပါ။ '
      : entry.direction === 'fresh' ? 'ချိုနံ့က အဓိကမဟုတ်ပါဘူး။ '
      : 'အချိုအပြင်းအပျော့ကိုတော့ အတိအကျ မပြောနိုင်သေးပါဘူး။ ';
  }
  const reply = detail
    ? product.name + ' က ' + detail + entry.scent
    : askDescription ? product.name + ' က ' + entry.scent + '\n\n' + fitTip(message, entry.direction, entry.tip)
    : product.name + ' အတွက်ဆို ' + fitTip(message, entry.direction, entry.tip);
  return { reply, recommendations: [product] };
}
