'use strict';
const concierge = document.querySelector('#concierge');
$('#concierge-launch').onclick = () => concierge.showModal();
$('#chat-close').onclick = () => concierge.close();
const log = $('#messages');
function bubble(value, type = '') {
  const node = document.createElement('p');
  node.className = type;
  node.textContent = value;
  log.append(node);
  log.scrollTop = log.scrollHeight;
  return node;
}
async function respond(value) {
  const message = value.trim();
  if (!message || $('#chat-form button').disabled) return;
  bubble(message,'mine');
  $('#chat-input').value = '';
  const pending = bubble('•••','typing');
  pending.setAttribute('aria-label','Preparing reply');
  $('#chat-form button').disabled = true;
  await new Promise(resolve => setTimeout(resolve,420));
  let answer, link;
  if (/tester|sample|စမ်း|နမူနာ/i.test(message)) {
    answer = '2ml tester တစ်မျိုး ရွေးလို့ရပါတယ်။ ဖုန်းနံပါတ်တစ်ခုကို တစ်ကြိမ် လျှောက်နိုင်ပြီး ပို့ခ ရှိနိုင်ပါတယ်။';
    link = ['Apply for a tester','tester.html'];
  } else if (/order|မှာယူ|အော်ဒါ/i.test(message)) {
    answer = 'အော်ဒါအခြေအနေ စစ်ဆေးဖို့ သင့် Order ID နဲ့ NOVA အဖွဲ့ကို ဆက်သွယ်နိုင်ပါတယ်။';
    link = ['Contact NOVA','https://t.me/Nova_266'];
  } else {
    const product = products.find(p => message.toLowerCase().includes(p.name.toLowerCase()) || new RegExp('(?:nv[- ]*)?\\b'+p.id+'\\b','i').test(message))
      || products.find(p => p.id === (/fresh|clean|office|လန်း|ရုံး/i.test(message)?'021':/sweet|ချို/i.test(message)?'002':/floral|ပန်း/i.test(message)?'030':/wood|သစ်သား/i.test(message)?'029':''));
    if (product) answer = 'NV-'+product.id+' '+product.name+' · '+product.family+'။ 10ml 15,000 Ks၊ 30ml 35,000 Ks ပါ။';
    else answer = 'ကိုယ်ကြိုက်တဲ့ရနံ့လေး ပြောပြပါဦး။ Fresh၊ Sweet၊ Floral၊ Woody ထဲက ရွေးလို့ရပါတယ်။ NOVA code နဲ့လည်း မေးနိုင်ပါတယ်။';
  }
  pending.remove();
  const response = bubble(answer);
  if (link) {
    const anchor = document.createElement('a');
    [anchor.textContent, anchor.href] = link;
    response.append(document.createElement('br'),anchor);
  }
  $('#chat-form button').disabled = false;
  log.scrollTop = log.scrollHeight;
}
$('#chips').onclick = event => { if(event.target.matches('button')) respond(event.target.textContent); };
$('#chat-form').onsubmit = event => { event.preventDefault(); respond($('#chat-input').value); };
