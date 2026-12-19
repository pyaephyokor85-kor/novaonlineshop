import knowledge from '../data/nova-scent-knowledge.my.json' with { type: 'json' };

const notes = [
  [/\b(?:top|opening|head)[ -]*notes?\b|အဖွင့်နံ့|စစချင်းနံ့/iu, 'Top note (စဆွတ်ချိန်)', 'ရေမွှေးဆွတ်လိုက်တာနဲ့ အရင်သတိထားမိတဲ့နံ့ပါ။ ဥပမာ သံပရာခွံညှစ်လိုက်သလို ရှရှလန်းလန်းနံ့မျိုး။ အဲဒီနံ့တစ်ခုတည်းကို ကြိုက်ရုံနဲ့ ရေမွှေးတစ်ပုလင်းလုံး ကြိုက်မယ်လို့ မဆုံးဖြတ်သေးပါနဲ့။'],
  [/\b(?:heart|middle)[ -]*notes?\b|အလယ်နံ့|အလယ်ရနံ့/iu, 'Heart note (ခဏကြာတဲ့အချိန်)', 'စစချင်းရတဲ့နံ့ နည်းနည်းပျော့လာချိန်မှာ ပိုသိသာလာတဲ့ အလယ်ရနံ့ပါ။ ဥပမာ သံပရာခွံနံ့ ပျော့လာတော့ စံပယ်ပန်းနံ့လေး ပိုထင်လာသလိုမျိုးပါ။'],
  [/\b(?:base[ -]*notes?|dry[ -]?down)\b|နောက်ဆုံးကျန်တဲ့နံ့|အောက်ခံနံ့/iu, 'Base note (နောက်ပိုင်းကျန်တဲ့နံ့)', 'အဖွင့်နံ့နဲ့ အလယ်နံ့ ပျော့သွားတဲ့အခါ ပိုသိသာနေတဲ့ နံ့ပါ။ ဥပမာ စန္ဒကူးသစ်သား ဒါမှမဟုတ် ဗနီလာနံ့လေး ကျန်နေတာမျိုး။ ဒီအဆင့်ကိုပါ ကြိုက်လားသိချင်ရင် လက်ကောက်ဝတ်မှာ စမ်းပြီး နောက်မှ ပြန်နမ်းကြည့်ပါ။'],
];
const allNotes = /(?:\bnotes?\b|ရနံ့အဆင့်|ရနံ့အလွှာ)\s*(?:၃|3|သုံး)\s*(?:ခု|မျိုး|ဆင့်|အဆင့်)?|(?:၃|3|သုံး)\s*(?:ခု|မျိုး|ဆင့်|အဆင့်)?\s*(?:\bnotes?\b|ရနံ့အဆင့်)|ရနံ့အဆင့်\s*(?:တွေ|အကြောင်း|ဆိုတာ)/iu;
const family = /\b(?:scent|fragrance|olfactory)[ -]*famil(?:y|ies)\b|ရနံ့အမျိုးအစား|အနံ့အုပ်စု|family\s*(?:ဆိုတာ|တွေ|အသေးစိတ်)/iu;
const ask = /ဆိုတာ|ဘာကိုဆိုလို|ဘာကိုပြော|ဘာကိုခေါ်|ဘာလို့ခေါ်|ဘာလဲ|ဘာလည်း|ဘာကွာ|ဘယ်လို|ရှင်းပြ|ပြောပြ|အသေးစိတ်|သိချင်|သိသင့်|နားမလည်|ကရော|လား|[?？]|\b(?:what|explain|difference|vs)\b/iu;
const preference = /ကြိုက်|နှစ်သက်|နံ့မျိုး|အနံ့မျိုး|သတိရ|နံ့လို|နံ့လေး|အနံ့ကို|နံ့ကို|\b(?:i like|smells? like)\b/iu;
const clarify = /ဘာနံ့ကြိုက်မှန်း|အနံ့ကို.{0,22}(?:မပြောတတ်|မဖော်ပြတတ်)|စကားလုံးနဲ့.{0,22}မပြောတတ်|အကြိုက်.{0,18}မသိ|\b(?:can.t describe|not sure what i like)\b/iu;
const explicitShop = /\bnv\s*[-_ ]?\s*[0-9၀-၉]|(?:ရွေး|ညွှန်း|အကြံပြု|အကြံပေး|ပြပေး).{0,10}(?:ပေး|ပါ|ရမလဲ)|ရှိ(?:လား|လဲ)|သုံးရမလဲ|ဝတ်ရမလဲ|ဈေး|စျေး|မှာချင်|ဝယ်|\b(?:recommend|suggest|buy|price|stock)\b/iu;
const familyIntro = 'Scent family ဆိုတာ ရေမွှေးတစ်ပုလင်းလုံးကို နမ်းလိုက်ရင် ဘယ်အနံ့ဘက်က ပိုသိသာလဲဆိုပြီး အုပ်စုခွဲခေါ်တာပါ။\n\nFresh က လန်းတဲ့ဘက်၊ Woody က သစ်သားဘက်၊ Floral က ပန်းနံ့ဘက်၊ Amber က နွေးပြီး နက်တဲ့ဘက်ပါ။ Smoky နဲ့ Leather လိုစကားတွေကတော့ နံ့ရဲ့ ပိုသေးတဲ့ လက္ခဏာကို ဖော်ပြဖို့ အသုံးဝင်တယ်။ တစ်ပုလင်းထဲမှာ နှစ်မျိုးတွဲလို့လည်း ရပါတယ်။\n\nပန်းစည်းနံ့၊ သစ်သားခြောက်နံ့၊ မီးခိုးနံ့၊ သံပရာခွံနံ့ထဲက ဘယ်ဟာမျိုးကို ပိုကြိုက်လဲ?';
const noteBody = ([,title,body]) => title + '\n' + body;

// Everyday descriptions are query clues, never evidence about a NOVA product.
const concepts = knowledge.map(entry => [
  entry.id, new RegExp(entry.matchPattern, 'gu'), entry.label, entry.definition,
  entry, new RegExp(entry.catalogPattern, 'iu'),
]);
const normalizeText = value => value.normalize('NFKC').toLowerCase().replace(/[\u200b\u200c\u200d\ufeff]/gu, '').trim();
const compactBurmese = value => value.replace(/(?<=[\u1000-\u109f])\s+(?=[\u1000-\u109f])/gu, '');
const compoundPriority = new Set(['floralSweet', 'fruitySweet', 'soapy', 'oud']);
const ordered = [...concepts.filter(x => compoundPriority.has(x[0])), ...concepts.filter(x => !compoundPriority.has(x[0]))];
const directClues = new Map(knowledge.map(entry => [entry.id, entry.clues.length ? new RegExp(entry.clues.map(value => value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')).join('|'), 'gu') : null]));
const dislikeSuffix = /^(?:\s|ကို|ကတော့|က|တွေ|လေး|နံ့|နံ|တာ|ပါတာ|ပါတဲ့|ပါ|တော့|သိပ်|လုံးဝ){0,10}(?:မကြိုက်|မလိုချင်|မနှစ်သက်|မပါချင်)/u;

function pickConcepts(value, { ignoreDisliked = false } = {}) {
  let text = compactBurmese(value);
  if (/ဆပ်ပြာ|မြှုပ်|အမြှုပ်|\bsoap\b/u.test(text)) text = text.replace(/\blather\b/gu, 'soapy');
  return ordered.filter(([id, pattern]) => {
    const clues = directClues.get(id);
    const hits = [...text.matchAll(pattern), ...(clues ? text.matchAll(clues) : [])];
    if (!hits.length) return false;
    const accepted = !ignoreDisliked || hits.some(hit => !dislikeSuffix.test(text.slice(hit.index + hit[0].length)));
    if (compoundPriority.has(id)) {
      if (clues) text = text.replace(clues, ' ');
      text = text.replace(pattern, ' ');
    }
    return accepted;
  });
}

const moreExamples = /ဘာ(?:တွေ|မျိုး)?\s*ရှိ|ဘယ်လို(?:နံ့|အနံ့|ရနံ့)?(?:တွေ|မျိုး)|ဥပမာ|ဘယ်နှမျိုး|ပိုရှင်းပြ|ထပ်ရှင်းပြ/u;
const shopWord = /\bnova\b|နိုဗာ|ဆိုင်မှာ|ဆိုင်ထဲ/u;
const wantsPick = /ရွေးပေး|ညွှန်းပေး|အကြံပေး|အကြံပြု|ရေမွှေးပြပေး/u;
const refersBack = /အဲ့|အဲ|ဒီလို|ဒါမျိုး|ဒါက|ဒီနံ့|ဒီအနံ့|\bthat\b/u;
const followUp = /^(?:ဒါကို|အဲဒါကို|အဲဒါ|အဲ့ဒါ|ဒီအနံ့)?\s*(?:ပိုရှင်းပြ|ထပ်ရှင်းပြ|အသေးစိတ်(?:ရှင်းပြ|ပြောပြ)?|ဥပမာ(?:လေး)?(?:\s*(?:ပေး|ပြောပြ))?)(?:ပေး)?(?:ပါ|ဦး|အုံး|နော်|ဗျ|ဘရို|\s)*[။?]*$/iu;
const comparison = /ဘာ(?:တွေ)?\s*ကွာ|ဘယ်လိုကွာ|တူ(?:တယ်|လား)|တစ်မျိုးတည်းလား|\bvs\b|\bdifference\b/iu;
const availability = /ရှိ(?:ပါ)?(?:လား|လဲ|လည်း)|ရ(?:သေး)?(?:လား|လဲ|လည်း)/u;

const ellipticalAvailability = /^(?:(?:nova|နိုဗာ|ဆိုင်)\s*(?:မှာ|ထဲမှာ)\s*)?(?:ရှိ|ရ)(?:သေး)?(?:ပါ)?(?:လား|လဲ|လည်း)(?:ဗျ|ရှင့်|နော်)?[။!？?]*$/iu;

function previousConcepts(history) {
  for (const turn of history.filter(turn => turn.role === 'user').slice(-5).reverse()) {
    const text = normalizeText(turn.content);
    const found = pickConcepts(text, { ignoreDisliked: !comparison.test(text) });
    if (found.length) return found;
    if (!followUp.test(text) && !refersBack.test(text) && !ellipticalAvailability.test(text)) break;
  }
  return [];
}
const nameQuestion = /(?:ဘာ|ဘယ်လို|ဘယ်)(?:\s*(?:အနံ[့႔]?|ရနံ[့႔]?|နံ[့႔]?|နာမည်|အမျိုးအစား))?\s*(?:မျိုး)?\s*(?:လို့|လို)?\s*ခေါ်|(?:ရနံ့|အနံ့)အခေါ်အဝေါ်/u;
const inThatScent = /(?:အနံ့|ရနံ့|နံ့|အနံ|အန႔ံ)?ထဲ(?:က|မှာ)|ဘယ်နှမျိုး|ဥပမာ/u;

export function scentConversationTopic(message, history = []) {
  const text = normalizeText(message);
  if (!/[\u1000-\u109f]/u.test(text)) return null;
  const comparing = comparison.test(text);
  let found = pickConcepts(text, { ignoreDisliked: !comparing });
  if (!found.length && (refersBack.test(text) || followUp.test(text) || ellipticalAvailability.test(text))) found = previousConcepts(history);
  const naming = nameQuestion.test(compactBurmese(text));
  const explicitlyShopping = /\bnv\s*[-_ ]?\s*[0-9၀-၉]|ဈေး|စျေး|ကုန်နေ|လက်ကျန်|မှာချင်|ဝယ်/u.test(text);
  if (explicitlyShopping) return null;
  if (found.length > 1 && comparing && !shopWord.test(text) && !wantsPick.test(text)) {
    const [first, second] = found;
    return { type: 'naming', reply: first[2] + ' က ' + first[4].examples[0] + ' ဘက်ပါ။ ' +
      second[2] + ' ကတော့ ' + second[4].examples[0] + ' ဘက်ပါ။ တစ်ပုလင်းထဲမှာ နှစ်ဘက်လုံး ပါနိုင်တယ်နော်။' };
  }
  if (found.length !== 1) {
    if (!found.length && naming && /အနံ|နံ[့႔]?|ရနံ|ရေမွှေး/u.test(text) && !shopWord.test(text)) {
      return { type: 'naming', reply: 'နံ့နာမည်ကို အတိအကျ မခေါ်ခင် နည်းနည်းလေး ခွဲကြည့်ရအောင်။ ကိုယ်နမ်းဖူးတဲ့ ဘာအနံ့နဲ့ အနီးဆုံးလဲ?' };
    }
    return null;
  }
  const [key, , label, detail, entry, catalogPattern] = found[0];
  const typo = key === 'leather' && /\blather\b/u.test(text);
  const nameReply = typo ? 'သားရေနံ့ကို ပြောတာဆိုရင် Leather လို့ ခေါ်ပါတယ်။ ' + detail
    : entry.naming || 'အဲဒီနံ့မျိုးကို ' + label + ' လို့ ခေါ်တယ်ဗျ။ ' + detail.split('။')[0] + '။';
  const shopAsk = ellipticalAvailability.test(text) || (shopWord.test(text) && (availability.test(text) || wantsPick.test(text)))
    || (wantsPick.test(text) && refersBack.test(text) && !/ရုံး|ပွဲ|office|party/iu.test(text));
  if (shopAsk) {
    if (/မကြိုက်|မပါချင်|မပါတဲ့|မလိုချင်/u.test(text)) return null;
    return { type: 'catalog', key, pattern: catalogPattern, label, introduction: naming ? nameReply : '' };
  }
  if (naming && !wantsPick.test(text)) return { type: 'naming', reply: nameReply };
  if (!wantsPick.test(text) && ((inThatScent.test(text) && moreExamples.test(text)) || followUp.test(text))) {
    return { type: 'examples', label, entry };
  }
  return null;
}

export function scentExamplesReply({ label, entry }) {
  return label + ' မှာတောင် ' + entry.examples.join('၊ ') + ' စသဖြင့် ကွာတယ်ဗျ။ ' + entry.question;
}

export function scentTrainingContext(message, history = []) {
  const found = pickConcepts(normalizeText(message), { ignoreDisliked: true });
  const topics = !found.length && refersBack.test(message) ? previousConcepts(history) : found;
  return topics.slice(0, 3).map(([, , label, definition, entry]) =>
    label + ': ' + definition + ' Familiar examples: ' + entry.examples.join(' / ')).join('\n');
}

export function scentEducationReply(message, history = []) {
  const text = normalizeText(message);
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
  if (clarify.test(text) && !pickConcepts(text, { ignoreDisliked: true }).length) return 'အနံ့နာမည် မသိလည်း ရတယ်နော်။ ကိုယ်ကြိုက်တဲ့ အနံ့တစ်ခုကို သတိရအောင် စဉ်းစားကြည့်ပါ။ သစ်သားခြောက်၊ မီးဖိုငြိမ်းခါစ ထင်း၊ သားရေအိတ်အသစ်၊ ပန်းစည်း၊ ဒါမှမဟုတ် သံပရာခွံထဲက ဘယ်ဟာနဲ့ နီးလဲ? နှစ်မျိုးရောပြီး ပြောလို့လည်း ရတယ်။';
  const found = pickConcepts(text, { ignoreDisliked: !comparison.test(text) });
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
    const [, , label, detail, entry] = found[0];
    const tentative = preference.test(text) && !ask.test(text);
    const typo = label === 'Leather' && /\blather\b/u.test(text);
    return (typo ? 'သားရေနံ့ကို ပြောတာဆိုရင် Leather လို့ ခေါ်ပါတယ်။\n\n'
      : tentative ? label + ' ဘက်နဲ့ နီးတယ်နော်။\n\n'
      : label + '\n') + (tentative ? detail.split('။')[0] + '။ ' + entry.question : detail);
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
