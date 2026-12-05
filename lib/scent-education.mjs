// NOVA's conversational Burmese glossary. Everyday examples describe smells, not product ingredients.
const concepts = [
  ['floralSweet', /\b(?:floral[ -]sweet|sweet[ -]floral)\b|ပန်းနံ့ချို|ပန်းချို/u, 'Floral Sweet', 'ပန်းနံ့က အဓိကဖြစ်ပြီး နောက်မှာ ချိုနံ့လေးပါလာတာမျိုးပါ။ စံပယ်ပန်းနံ့နောက်မှာ ပျားရည်နံ့နုနုလေး တွဲပါလာသလို စဉ်းစားကြည့်ပါ။ ပန်းနံ့ထက် ကာရာမဲလ်၊ ဗနီလာလို အချိုပွဲနံ့က ပိုသိသာရင် Gourmand ဘက်ကို ရောက်သွားတတ်တယ်။'],
  ['woody', /\b(?:woody|woods|wood)\b|သစ်သား|ခဲတံ(?:ချွန်|သွေး)/u, 'Woody', 'သစ်သားနံ့ဘက်ပါ။ ခဲတံအသစ်ချွန်လိုက်တဲ့အခါ ထွက်တဲ့ သစ်သားခြောက်နံ့လို ရှနိုင်သလို၊ စန္ဒကူးလို နူးပြီး နွေးတဲ့သစ်သားနံ့လည်း ဖြစ်နိုင်တယ်။ Woody တိုင်း မီးခိုးနံ့ပါတာ မဟုတ်ဘူးနော်။'],
  ['smoky', /\b(?:smoky|smokey|smoke)\b|မီး\s*ခိုး|မီး\s*ဖို|မီးသွေး|သစ်သားလောင်|ထင်း(?:မီး|နံ့).{0,18}(?:ငြိမ်း|ငြိမ်|ငြမ်း)/u, 'Smoky', 'မီးခိုးရိပ်လေးပါသလို ခံစားရတဲ့နံ့ပါ။ မီးဖိုငြိမ်းခါစ ထင်းနံ့ ဒါမှမဟုတ် အမွှေးတိုင်မီးခိုးနံ့လို စဉ်းစားကြည့်ပါ။ သစ်သားနံ့နဲ့ တွဲတတ်ပေမယ့် Smoky ဆိုတာ မီးခိုးရိပ်ကို သီးသန့်ပြောတာပါ။'],
  ['leather', /\b(?:leather|leathery|lather|lether|suede)\b|သားရေ|ဆူးအက်/u, 'Leather', 'သားရေအိတ်အသစ်ကို ဖွင့်လိုက်တဲ့အခါ ရတဲ့နံ့မျိုးပါ။ တချို့က suede လို ပျော့ပြီး တချို့က သားရေဂျာကင်လို ခြောက်ပြီး နက်တယ်။ သားရေကို ပုလင်းထဲ ထည့်ထားတယ်လို့ ဆိုလိုတာမဟုတ်ဘဲ အဲဒီနံ့ကို ဆင်တူအောင် ဖော်ထားတာပါ။'],
  ['floral', /\b(?:floral|flowery|flowers?)\b|ပန်းနံ့|ပန်းရနံ့|ပန်းစည်း|စံပယ်|နှင်းဆီ/u, 'Floral', 'ပန်းနံ့က ဦးဆောင်တဲ့ရနံ့ပါ။ နှင်းဆီပန်းစည်းလို နူးတဲ့ဘက်ရှိသလို စံပယ်ပန်းလို ပိုသိသာတဲ့ဘက်လည်း ရှိတယ်။ ပန်းနံ့တိုင်း ချိုတာမဟုတ်ဘူးနော်။'],
  ['fresh', /\bfresh\b|လတ်ဆတ်|လန်းဆန်း|ဆပ်ပြာသန့်|ရေချိုးပြီးစ|အဝတ်လျှော်ပြီး/u, 'Fresh', 'ရေချိုးပြီးစလို လန်းပြီး ပေါ့ပါးတဲ့ဘက်ကို ပြောတာပါ။ သံပရာခွံနံ့လို ရှတာ၊ အရွက်စိမ်းနံ့လို သဘာဝဆန်တာ၊ ပင်လယ်လေလို လွတ်လပ်တာ စသဖြင့် ခွဲလို့ရတယ်။ “Fresh” တစ်လုံးတည်းနဲ့ ဘယ်နံ့မျိုးလဲဆိုတာ မဆုံးဖြတ်ရသေးဘူးနော်။'],
  ['citrus', /\bcitrus\b|သံပရာ(?:ခွံ|နံ့)|ရှောက်(?:ခွံ|နံ့)|လိမ္မော်(?:ခွံ|နံ့)/u, 'Citrus', 'သံပရာ၊ ရှောက်သီး၊ လိမ္မော်တို့ရဲ့ အခွံကို ခွာလိုက်တဲ့အခါ ရတဲ့ ရှရှလန်းလန်းနံ့မျိုးပါ။ သစ်သီးချိုနံ့နဲ့ မတူဘဲ အခွံရဲ့ ချဉ်ရှရှခံစားချက်က ပိုသိသာတယ်။'],
  ['aquatic', /\b(?:aquatic|marine|oceanic)\b|ပင်လယ်လေ|ပင်လယ်နံ့|ဆားငန်လေ|ရေနံ့/u, 'Aquatic', 'ပင်လယ်ကမ်းနားက လေအေး ဒါမှမဟုတ် ရေမှုန်လေးတွေ ခံစားရသလို စိုစိုလန်းလန်းနံ့မျိုးပါ။ တချို့ Aquatic ရနံ့မှာ ပင်လယ်ဆားရိပ် ပါတတ်ပေမယ့် အားလုံး ဆားနံ့မထွက်ဘူး။'],
  ['green', /\bgreen\b|မြက်စိမ်း|မြက်ရိတ်|အရွက်စိမ်း|ရွက်စိမ်း/u, 'Green', 'မြက်ခင်းကို ခုမှရိတ်ထားသလို၊ အရွက်စိမ်းကို လက်နဲ့ နည်းနည်းချေလိုက်သလို ထွက်တဲ့နံ့ပါ။ Citrus လို သီးခွံချဉ်ရှတာထက် အရွက်နံ့ပိုသိသာတယ်။'],
  ['fruity', /\bfruity\b|သစ်သီးနံ့|သစ်သီးချို|စတော်ဘယ်ရီနံ့|ပန်းသီးနံ့/u, 'Fruity', 'ပန်းသီး၊ မက်မွန်သီး၊ ဘယ်ရီသီးလို သစ်သီးကိုကိုက်လိုက်တဲ့အခါ ရတဲ့နံ့မျိုးပါ။ သစ်သီးအသားနံ့က ထင်ရှားရင် Fruity ဘက်၊ သံပရာအခွံလို ချဉ်ရှရင် Citrus ဘက်လို့ ခွဲကြည့်လို့ရတယ်။'],
  ['amber', /\b(?:ambery?|oriental)\b|အမ်ဘာ|ပယင်းနံ့/u, 'Amber', 'ဗနီလာ၊ သစ်စေးနဲ့ ဟင်းခတ်အမွှေးအကြိုင်နံ့တွေ တွဲထားသလို နွေးပြီး နက်တဲ့ဘက်ပါ။ တချို့က ချိုနွေးပြီး တချို့က သစ်စေးနံ့ပိုထင်ရှားတယ်။'],
  ['gourmand', /\bgourmand\b|အချိုပွဲ|ကာရာမဲလ်|ကိတ်မုန့်|ချိုကလက်/u, 'Gourmand', 'ဗနီလာကိတ်၊ ကာရာမဲလ် ဒါမှမဟုတ် ကိုကိုးလို စားစရာကို သတိရစေတဲ့ နံ့မျိုးပါ။ ချိုတဲ့ပန်းနံ့တိုင်း Gourmand မဟုတ်ဘူး။ အချိုပွဲကို သတိရစေတဲ့နံ့က အဓိကဖြစ်မှ ဒီဘက်နဲ့ ပိုနီးတယ်။'],
  ['musky', /\b(?:musk|musky)\b|မတ်စ်|မတ်ခ်|အသားနားကပ်/u, 'Musky', 'တချို့ musk က အဝတ်သန့်နံ့လို ပျော့တယ်။ တချို့က အရေပြားနားမှာ နွေးနွေးလေး ကပ်ကျန်သလို ခံစားရတယ်။ Musk တိုင်း ဆပ်ပြာနံ့ထွက်တာ မဟုတ်ဘူးနော်။'],
  ['spicy', /\b(?:spicy|spices?)\b|စပ်စပ်နံ့|ဟင်းခတ်|ငရုတ်ကောင်းနံ့|သစ်ကြံပိုး/u, 'Spicy', 'ငရုတ်ကောင်း၊ ဂျင်း၊ သစ်ကြံပိုးခေါက်လို ဟင်းခတ်နံ့ တစ်ချက်ပေါ်လာသလိုပါ။ Pepper လို ခြောက်ရှတာရှိသလို သစ်ကြံပိုးလို ချိုနွေးတာလည်း ရှိတယ်။'],
  ['earthy', /\b(?:earthy|mossy)\b|မြေစို|မြေကြီးနံ့|မိုးရွာပြီးမြေ|မိုးရွာပြီး မြေ/u, 'Earthy', 'မိုးရွာပြီး မြေစိုကနေ ရတဲ့နံ့ ဒါမှမဟုတ် သစ်တောထဲက စိုစွတ်တဲ့ မြေနံ့လိုပါ။ သစ်သားနဲ့ တွဲလို့ရပေမယ့် Earthy ဆိုတာ မြေစိုသလို ခံစားချက်ကို ပိုပြောတာပါ။'],
  ['powdery', /\bpowdery\b|ပေါင်ဒါ|သနပ်ခါးမှုန့်|ပေါင်ဒါမှုန့်/u, 'Powdery', 'ပေါင်ဒါဘူးဖွင့်လိုက်သလို ပျော့ပြီး ခြောက်ခြောက်နုနု ခံစားရတဲ့နံ့မျိုးပါ။ ပန်းနံ့နဲ့ တွဲနိုင်သလို musk နဲ့ တွဲထားတာလည်း ရှိတယ်။'],
  ['oud', /\b(?:oud|agarwood)\b|အုဒ်|အာရဗီသစ်သား/u, 'Oud', 'အုဒ်က အလေးရှိတဲ့ သစ်သားနံ့ဘက်ပါ။ တချို့မှာ သစ်စေးနံ့ ဒါမှမဟုတ် မီးခိုးရိပ် ပါတတ်တယ်။ Oud နာမည်တူရင်တောင် ရေမွှေးတိုင်း အနံ့ပြင်းအားနဲ့ ပုံစံ တူမှာမဟုတ်ဘူး။'],
  ['fougere', /\bfoug[eè]re\b|ဖူဂျဲ/u, 'Fougère', 'လာဗင်ဒါလို လန်းတဲ့ အရွက်မွှေးနံ့နဲ့ မြက်ခြောက်၊ ရေညှိလို ခြောက်နက်တဲ့နံ့တွေ တွဲထားသလိုပါ။ Aromatic ရနံ့တိုင်း Fougère မဟုတ်ဘူး။'],
  ['aromatic', /\baromatic\b|လာဗင်ဒါနံ့|ပူဒီနာနံ့|ရွက်မွှေး/u, 'Aromatic', 'လာဗင်ဒါ၊ ပူဒီနာလို အရွက်မွှေးနံ့ကို သတိရစေတဲ့ဘက်ပါ။ ရနံ့က လန်းပေမယ့် သံပရာခွံထက် အရွက်မွှေးနံ့ ပိုသိသာတာမျိုးပါ။'],
  ['chypre', /\bchypre\b|ရှီးပရာ/u, 'Chypre', 'စစချင်း သီးခွံလို လန်းပြီး နောက်မှာ ရေညှိရိပ်၊ မြေစိုနံ့ဘက်ကို ပြောင်းသွားတဲ့ ရနံ့ပုံစံမျိုးပါ။ ချိုချိုပန်းနံ့သက်သက်ထက် နောက်ဆုံးကျန်တဲ့နံ့က ခြောက်ပြီး နက်တတ်တယ်။'],
  ['sweet', /\bsweet\b|ချိုနံ့|ချိုချို/u, 'Sweet', 'ချိုနံ့ဆိုတာ ရနံ့မှာ ခံစားရတဲ့ အချိုရိပ်ကို ပြောတာပါ။ ပန်းနံ့နဲ့တွဲရင် Floral Sweet၊ သစ်သီးနံ့နဲ့တွဲရင် Fruity Sweet၊ ကိတ်မုန့်လိုဆို Gourmand ဘက် ဖြစ်နိုင်တယ်။'],
];

const notes = [
  [/\b(?:top|opening|head)[ -]*notes?\b|အဖွင့်နံ့|စစချင်းနံ့/iu, 'Top note (စဆွတ်ချိန်)', 'ရေမွှေးဆွတ်လိုက်တာနဲ့ အရင်သတိထားမိတဲ့နံ့ပါ။ ဥပမာ သံပရာခွံညှစ်လိုက်သလို ရှရှလန်းလန်းနံ့မျိုး။ အဲဒီနံ့တစ်ခုတည်းကို ကြိုက်ရုံနဲ့ ရေမွှေးတစ်ပုလင်းလုံး ကြိုက်မယ်လို့ မဆုံးဖြတ်သေးပါနဲ့။'],
  [/\b(?:heart|middle)[ -]*notes?\b|အလယ်နံ့|အလယ်ရနံ့/iu, 'Heart note (ခဏကြာတဲ့အချိန်)', 'စစချင်းရတဲ့နံ့ နည်းနည်းပျော့လာချိန်မှာ ပိုသိသာလာတဲ့ အလယ်ရနံ့ပါ။ ဥပမာ သံပရာခွံနံ့ ပျော့လာတော့ စံပယ်ပန်းနံ့လေး ပိုထင်လာသလိုမျိုးပါ။'],
  [/\b(?:base[ -]*notes?|dry[ -]?down)\b|နောက်ဆုံးကျန်တဲ့နံ့|အောက်ခံနံ့/iu, 'Base note (နောက်ပိုင်းကျန်တဲ့နံ့)', 'အဖွင့်နံ့နဲ့ အလယ်နံ့ ပျော့သွားတဲ့အခါ ပိုသိသာနေတဲ့ နံ့ပါ။ ဥပမာ စန္ဒကူးသစ်သား ဒါမှမဟုတ် ဗနီလာနံ့လေး ကျန်နေတာမျိုး။ ဒီအဆင့်ကိုပါ ကြိုက်လားသိချင်ရင် လက်ကောက်ဝတ်မှာ စမ်းပြီး နောက်မှ ပြန်နမ်းကြည့်ပါ။'],
];
const allNotes = /(?:\bnotes?\b|ရနံ့အဆင့်|ရနံ့အလွှာ)\s*(?:၃|3|သုံး)\s*(?:ခု|မျိုး|ဆင့်|အဆင့်)?|(?:၃|3|သုံး)\s*(?:ခု|မျိုး|ဆင့်|အဆင့်)?\s*(?:\bnotes?\b|ရနံ့အဆင့်)|ရနံ့အဆင့်\s*(?:တွေ|အကြောင်း|ဆိုတာ)/iu;
const family = /\b(?:scent|fragrance|olfactory)[ -]*famil(?:y|ies)\b|ရနံ့အမျိုးအစား|အနံ့အုပ်စု|family\s*(?:ဆိုတာ|တွေ|အသေးစိတ်)/iu;
const ask = /ဆိုတာ|ဘာလဲ|ဘာလည်း|ဘာကွာ|ဘယ်လို|ရှင်းပြ|ပြောပြ|အသေးစိတ်|သိချင်|သိသင့်|နားမလည်|ကရော|လား|[?？]|\b(?:what|explain|difference|vs)\b/iu;
const preference = /ကြိုက်|နှစ်သက်|နံ့မျိုး|အနံ့မျိုး|သတိရ|နံ့လို|နံ့လေး|အနံ့ကို|နံ့ကို|\b(?:i like|smells? like)\b/iu;
const clarify = /ဘာနံ့ကြိုက်မှန်း|အနံ့ကို.{0,22}(?:မပြောတတ်|မဖော်ပြတတ်)|စကားလုံးနဲ့.{0,22}မပြောတတ်|အကြိုက်.{0,18}မသိ|\b(?:can.t describe|not sure what i like)\b/iu;
const explicitShop = /\bnv\s*[-_ ]?\s*[0-9၀-၉]|(?:ရွေး|ညွှန်း|အကြံပြု|အကြံပေး|ပြပေး).{0,10}(?:ပေး|ပါ|ရမလဲ)|ရှိ(?:လား|လဲ)|သုံးရမလဲ|ဝတ်ရမလဲ|ဈေး|စျေး|မှာချင်|ဝယ်|\b(?:recommend|suggest|buy|price|stock)\b/iu;
const familyIntro = 'Scent family ဆိုတာ ရေမွှေးတစ်ပုလင်းလုံးကို နမ်းလိုက်ရင် ဘယ်အနံ့ဘက်က ပိုသိသာလဲဆိုပြီး အုပ်စုခွဲခေါ်တာပါ။\n\nFresh က လန်းတဲ့ဘက်၊ Woody က သစ်သားဘက်၊ Floral က ပန်းနံ့ဘက်၊ Amber က နွေးပြီး နက်တဲ့ဘက်ပါ။ Smoky နဲ့ Leather လိုစကားတွေကတော့ နံ့ရဲ့ ပိုသေးတဲ့ လက္ခဏာကို ဖော်ပြဖို့ အသုံးဝင်တယ်။ တစ်ပုလင်းထဲမှာ နှစ်မျိုးတွဲလို့လည်း ရပါတယ်။\n\nပန်းစည်းနံ့၊ သစ်သားခြောက်နံ့၊ မီးခိုးနံ့၊ သံပရာခွံနံ့ထဲက ဘယ်ဟာမျိုးကို ပိုကြိုက်လဲ?';
const noteBody = ([,title,body]) => title + '\n' + body;

function pickConcepts(value) {
  let text = value;
  return concepts.filter(([,regex], index) => {
    if (!regex.test(text)) return false;
    if (index === 0) text = text.replace(new RegExp(regex.source, 'gu'), ' ');
    return true;
  });
}

const moreExamples = /ဘာ(?:တွေ|မျိုး)?\s*ရှိ|ဘယ်လို(?:နံ့|အနံ့|ရနံ့)?(?:တွေ|မျိုး)|ဥပမာ|ဘယ်နှမျိုး/u;
const shopWord = /\bnova\b|နိုဗာ|ဆိုင်မှာ|ဆိုင်ထဲ/u;
const wantsPick = /ရွေးပေး|ညွှန်းပေး|အကြံပေး|အကြံပြု|ရေမွှေးပြပေး/u;
const refersBack = /အဲ့|အဲ|ဒီလို|ဒါမျိုး|အဲ့လို|အဲလို|အဲဒီ/u;
const nameQuestion = /(?:ဘာ|ဘယ်လို|ဘယ်)(?:\s*(?:အနံ[့႔]?|ရနံ[့႔]?|နံ[့႔]?|နာမည်|အမျိုးအစား))?\s*(?:မျိုး)?\s*(?:လို့|လို)?\s*ခေါ်|(?:ရနံ့|အနံ့)အခေါ်အဝေါ်/u;
const inThatScent = /(?:အနံ့|ရနံ့|နံ့|အနံ|အန႔ံ)?ထဲ(?:က|မှာ)|ဘယ်နှမျိုး|ဥပမာ/u;

export function scentConversationTopic(message, history = []) {
  const text = message.normalize('NFKC').trim().toLowerCase();
  if (!/[\u1000-\u109f]/u.test(text)) return null;
  let found = pickConcepts(text);
  if (!found.length && refersBack.test(text)) {
    const latest = history.filter(turn => turn.role === 'user').at(-1);
    if (latest) found = pickConcepts(latest.content.normalize('NFKC').toLowerCase());
  }
  if (found.length !== 1) return null;
  const [key, pattern, label, detail] = found[0];
  const naming = nameQuestion.test(text);
  const nameReply = key === 'smoky'
    ? 'ထင်းမီးဖို မီးငြိမ်းသွားပြီးနောက် ကျန်တဲ့ မီးခိုးနံ့လိုမျိုးကို ရေမွှေးမှာ Smoky လို့ ခေါ်တယ်ဗျ။ သစ်သားနံ့ပါ တွဲသိသာရင် Smoky Woody လို့လည်း ပြောလို့ရတယ်။'
    : label + ' လို့ ခေါ်တယ်ဗျ။ ' + detail;
  const explicitlyShopping = /\bnv\s*[-_ ]?\s*[0-9၀-၉]|ဈေး|စျေး|ကုန်နေ|လက်ကျန်|မှာချင်|ဝယ်/u.test(text);
  if ((shopWord.test(text) && (moreExamples.test(text) || /ရှိ(?:ပါ)?(?:လား|လဲ|လည်း)/u.test(text))) || (wantsPick.test(text) && refersBack.test(text))) {
    if (/မကြိုက်|မပါချင်|မပါတဲ့|မလိုချင်|\bnv\s*[-_ ]?\s*[0-9၀-၉]|ဈေး|စျေး|ကုန်နေ|လက်ကျန်/u.test(text)) return null;
    return { type: 'catalog', key, pattern, label, introduction: naming ? nameReply : '' };
  }
  if (naming && !explicitlyShopping) return { type: 'naming', reply: nameReply };
  if (inThatScent.test(text) && moreExamples.test(text)) return { type: 'examples', key, label, detail };
  return null;
}

export function scentExamplesReply({ key, label, detail }) {
  if (key === 'smoky') return 'Smoky ထဲမှာတောင် မီးဖိုငြိမ်းခါစလို ထင်းမီးခိုးနံ့၊ အမွှေးတိုင်မီးခိုးလို မွှေးမွှေးနက်နက်နံ့၊ မီးသွေးနံ့လို ခြောက်ပြီး ပိုပြင်းတဲ့နံ့မျိုးတွေ ရှိတယ်ဗျ။ မီးဖိုငြိမ်းခါစနံ့ကို ကြိုက်ရင် ထင်းမီးခိုးဘက်က ပိုနီးမယ်။';
  return label + ' နံ့ကို နားလည်လွယ်အောင် ဥပမာနဲ့ ပြောရရင် ' + detail;
}

export function scentEducationReply(message, history = []) {
  const text = message.normalize('NFKC').trim().toLowerCase();
  const isBurmese = /[\u1000-\u109f]/u.test(text);
  if (explicitShop.test(text)) return null;
  // Keep complete English questions and shopping turns on the existing English path.
  if (!isBurmese && !/^(?:[a-zè]+(?:-[a-z]+)?|floral sweet|sweet floral|scent family)[.?]*$/u.test(text)) return null;
  const noteMatches = notes.filter(([pattern]) => pattern.test(text));
  if (allNotes.test(text) || noteMatches.length > 1) {
    return 'ရေမွှေးရဲ့ Top၊ Heart၊ Base ဆိုတာ တစ်ပုလင်းတည်းကို ဆွတ်ပြီး အချိန်ကြာလာတာနဲ့အမျှ ဘာနံ့ပိုသိသာလဲဆိုတာကို ရှင်းပြတဲ့ အဆင့် ၃ ခုပါ။\n\n' +
      notes.map(noteBody).join('\n\n') +
      '\n\nဒီအနံ့တွေက တစ်ခု ပျောက်မှ နောက်တစ်ခု စလာတာမျိုး မဟုတ်ဘူးနော်။ တဖြည်းဖြည်း ရောပြီး ပြောင်းသွားတာပါ။' + (family.test(text) ? '\n\n' + familyIntro : '');
  }
  if (noteMatches.length === 1 && (ask.test(text) || noteMatches[0][0].exec(text)?.[0] === text)) return noteBody(noteMatches[0]);
  if (family.test(text) && pickConcepts(text).length === 0) return familyIntro;
  if (clarify.test(text)) return 'အနံ့နာမည် မသိလည်း ရတယ်နော်။ ကိုယ်ကြိုက်တဲ့ အနံ့တစ်ခုကို သတိရအောင် စဉ်းစားကြည့်ပါ။ သစ်သားခြောက်၊ မီးဖိုငြိမ်းခါစ ထင်း၊ သားရေအိတ်အသစ်၊ ပန်းစည်း၊ ဒါမှမဟုတ် သံပရာခွံထဲက ဘယ်ဟာနဲ့ နီးလဲ? နှစ်မျိုးရောပြီး ပြောလို့လည်း ရတယ်။';
  const found = pickConcepts(text);
  if (!found.length && /^(?:ဒါကို|အဲဒါကို|အဲဒါ|ဒါကိုရော)?\s*(?:ပိုရှင်းပြ|ထပ်ရှင်းပြ|အသေးစိတ်(?:ရှင်းပြ|ပြောပြ)?)(?:ပေး)?(?:ပါ|ဦး|အုံး|နော်|ဗျ|ဘရို|\s)*[။?]*$/iu.test(text)) {
    const latest = history.filter(turn => turn.role === 'user').at(-1);
    if (latest) {
      const previous = latest.content.normalize('NFKC').toLowerCase();
      const previousNotes = notes.filter(([pattern]) => pattern.test(previous));
      if (previousNotes.length === 1 && !explicitShop.test(previous)) return noteBody(previousNotes[0]) + '\n\nစက္ကူစနဲ့ အရေပြားမှာ တစ်မျိုးစီ စမ်းရင် အချိန်ကြာလာတဲ့အခါ ဘာနံ့ကွာလဲ သတိထားမိလိမ့်မယ်။';
      const lastConcepts = pickConcepts(previous);
      if (lastConcepts.length === 1 && !explicitShop.test(previous)) return lastConcepts[0][2] + '\n\nကိုယ်နမ်းဖူးတဲ့ အနံ့တစ်ခုနဲ့ နှိုင်းပြရင် ဘယ်ဘက်နဲ့ နီးလဲဆိုတာ ပိုခွဲရလွယ်မယ်။';
    }
  }
  if (!found.length) return null;
  const short = text.replace(/[။၊!?？.\s]/gu, '').length <= 24;
  if (!ask.test(text) && !preference.test(text) && !short && !family.test(text)) return null;
  if (found.length === 1) {
    const [, , label, detail] = found[0];
    const tentative = preference.test(text) && !ask.test(text);
    const typo = label === 'Leather' && /\blather\b/u.test(text);
    return (typo ? 'သားရေနံ့ကို ပြောတာဆိုရင် Leather လို့ ခေါ်ပါတယ်။\n\n'
      : tentative ? label + ' ဘက်နဲ့ နီးတယ်နော်။\n\n'
      : label + '\n') + detail;
  }
  if (preference.test(text) && !ask.test(text)) {
    return 'ပြောထားတဲ့အနံ့က ' + found.map(x => x[2]).slice(0, 4).join(' နဲ့ ') +
      ' ဘက်တွေ ရောနေတာမျိုး ဖြစ်နိုင်တယ်။\n\n' +
      found.slice(0, 3).map(([, , label, detail]) => label + ' • ' + detail.split('။')[0] + '။').join('\n') +
      '\n\nအနံ့နမ်းပြီး ခဏကြာတဲ့အခါ ဘယ်တစ်မျိုးကို ပိုသတိထားမိလဲ?';
  }
  if (!isBurmese && !short) return null;
  return found.slice(0, 4).map(([, , label, detail]) => label + '\n' + detail).join('\n\n');
}
