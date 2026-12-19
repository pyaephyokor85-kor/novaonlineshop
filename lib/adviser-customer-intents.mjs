import descriptions from '../data/nova-product-advice.my.json' with { type: 'json' };

const women = /အမေ|မေမေ|မိခင်|အစ်မ|အမကြီး|ညီမ|သမီး|ဇနီး|မိန်းမ|မိန်းကလေး|မိန်းခလေး|မိန်းကေလး|အမျိုးသမီး|(?:^|\W)(?:women|woman|female|ladies|girl|mom|mother|wife|her)(?:\W|$)/iu;
const men = /အဖေ|ဖေဖေ|ဖခင်|အစ်ကို|အကို|ညီလေး|သားလေး|ခင်ပွန်း|ယောက်ျား|ယောကျာ်း|ယောကျား|အမျိုးသား|(?:^|\W)(?:men|man|male|dad|father|husband|him)(?:\W|$)/iu;
const neutral = /\bunisex\b|ကျားမမရွေး|နှစ်မျိုးလုံးသုံး/iu;
const light = /(?:အနံ့|ရနံ့)?\s*(?:မပြင်း|မစူး|မထိုး)|(?:နူးနူး|သင်းသင်း|ပေါ့ပေါ့|ညင်ညင်)|\b(?:not strong|not overpowering|light|gentle|soft|subtle)\b/iu;
const mature = /လူကြီးဆန်|ရင့်ကျက်|တည်တည်ငြိမ်ငြိမ်|တည်ငြိမ်|\b(?:mature|elegant)\b/iu;
const gift = /လက်ဆောင်|မွေးနေ့|နှစ်ပတ်လည်|\b(?:gift|birthday|anniversary)\b/iu;
const office = /ရုံး|အလုပ်တက်|နေ့တိုင်း|နေ့စဉ်|\b(?:office|daily|work)\b/iu;
const evening = /ညပွဲ|ညစာ|ညနေ|ပါတီ|ဒိတ်|ချိန်းတွေ့|\b(?:night out|party|date night)\b/iu;
const personal = /(?:^|[\s၊။])ကျွန်မ(?:က|အတွက်|သုံးဖို့|\s|$)/u;
export const orderHow = /(?:ဘယ်လို|ဘလို|ဘယ်က|ဘယ်မှာ).{0,20}(?:order|အော်ဒါ|အောဒါ|မှာယူ|မှာလို့|မှာရ|ဝယ်)|(?:order|အော်ဒါ|အောဒါ|မှာယူ).{0,12}(?:ဘယ်လို|ဘလို|လုပ်နည်း|မှာနည်း|တင်နည်း)|ပို့ခ|ပို့ဆောင်|ငွေချေ|ငွေရှင်း|\b(?:how (?:do i|to|can i) (?:order|buy|pay)|delivery|shipping|payment|cod)\b/iu;
export const selectedOrder = /(?:ယူမယ်|ယူချင်|မှာမယ်|မှာချင်|မှာပါ|မှာယူမယ်|အော်ဒါတင်|အောဒါတင်|ဝယ်မယ်|ဝယ်ချင်|\b(?:i(?:'ll| will) take|i want to buy|order|buy)\b)/iu;
export const durationQuestion = /ဘယ်လောက်\s*ကြာ(?:ကြာ)?\s*ခံ|ဘယ်နှ(?:စ်)?\s*နာရီ.{0,7}ခံ|ဘယ်လောက်\s*ခံ(?:လဲ|လည်း)|ကြာခံလား|ကြာကြာခံလား|\bhow long\b.{0,35}\b(?:last|stay)\b/iu;
export const pricesQuestion = /(?:ဈေး|စျေး|ဈေးနှုန်း|စျေးနှုန်း)\s*(?:ဘယ်လောက်|လေး|နှုန်း)|ဘယ်လောက်ကျ|\b(?:how much|price)\b/iu;
export const multiPick = /(?:[၂၃23]\s*(?:မျိုး|ခု)|(?:နှစ်|သုံး)\s*(?:မျိုး|ခု))|\b(?:two|three|2|3)\s+(?:scents|options|recommendations)\b/iu;
const preferenceChange = /(?:ကြိုက်|လိုချင်|ရွေးပေး|ညွှန်းပေး|မလိုချင်|prefer|i like|i want|suggest|recommend)/iu;
const continued = /^(?:ဒါဆို|အဲဒါ|အဲဒီ|ဒီတစ်ခု|ဒီအနံ့|(?:and|what about)\b)/iu;

export function requestContext(message) {
  const woman = women.test(message);
  const man = men.test(message);
  const audience = neutral.test(message) ? 'Unisex' : woman !== man ? (woman ? 'Women' : 'Men') : !woman && !man && personal.test(message) ? 'Women' : null;
  return { audience, light: !/မပြင်းတာ\s*မကြိုက်/u.test(message) && light.test(message), mature: mature.test(message), gift: gift.test(message), office: office.test(message), evening: evening.test(message) };
}
export function newRequest(message, context) {
  return (!continued.test(message) && (Object.values(context).some(Boolean) || preferenceChange.test(message)));
}
export function audienceMatches(product, audience) {
  if (!audience) return true;
  return new RegExp('^' + audience + "(?:['’]|\\s|$)", 'iu').test(product.category || '');
}

// Curated only from the shop's everyday scent descriptions. "Light" is a
// scent impression, not a promise about projection or measured performance.
const gentle = {
  Women: ['NV-024', 'NV-025', 'NV-013', 'NV-031', 'NV-009'],
  Men: ['NV-005', 'NV-026', 'NV-022', 'NV-001'],
  Unisex: ['NV-016', 'NV-021'],
};
const general = { Women: ['NV-024','NV-009','NV-025'], Men: ['NV-005','NV-001','NV-026'], Unisex: ['NV-016','NV-021'] };
export function curatedScore(product, context) {
  const audience = product.category?.match(/^(Women|Men|Unisex)/iu)?.[0];
  const soft = gentle[audience]?.indexOf(product.id) ?? -1;
  const ordinary = general[audience]?.indexOf(product.id) ?? -1;
  if ((context.light || context.mature || context.gift) && soft >= 0) return 65 - soft * 6;
  if (context.office && soft >= 0) return 14 - soft * 2;
  if (context.evening) return descriptions[product.id]?.direction === 'sweet' ? 20 : 0;
  if (context.audience && ordinary >= 0) return 10 - ordinary * 2;
  return 0;
}
export function targetedReply(message, items, context) {
  const opening = /အမေ|မေမေ|မိခင်/u.test(message) && context.gift ? 'အမေ့အတွက်ဆို ဒီရနံ့ကို စမ်းကြည့်ဖို့ ရွေးပေးချင်တယ်။'
    : context.gift ? 'လက်ဆောင်ပေးဖို့ဆို ဒီရနံ့ကို စမ်းကြည့်ဖို့ အကြံပေးချင်တယ်။'
    : context.light ? 'အနံ့မပြင်းတာ လိုချင်ရင် ဒီဘက်က စမ်းကြည့်ပါ။'
    : context.office ? 'ရုံးမှာသုံးဖို့ဆို ဒီရနံ့ကို အရင်စမ်းကြည့်ပါ။'
    : context.evening ? 'ညနေအပြင်ထွက်ဖို့ဆို ဒီရနံ့ကို စမ်းကြည့်ပါ။'
    : 'ဒီရနံ့ကို အရင်စမ်းကြည့်ပါ။';
  const lines = items.map(p => p.id + ' ' + p.name + ' က ' +
    (descriptions[p.id]?.scent || p.bioMyanmar || p.familyLabel) +
    ((context.light || context.mature) ? ' ကိုယ်နဲ့ကိုက်မကိုက် tester အရင်စမ်းကြည့်ရင် ပိုသေချာမယ်။' : ''));
  return [opening, ...lines].join('\n\n');
}
