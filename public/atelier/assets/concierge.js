'use strict';
const concierge = $('#concierge');
const log = $('#messages');
const chatSend = $('#chat-form button');
const chatInput = $('#chat-input');
const greeting = 'မင်္ဂလာပါ 😊 NOVA ပါ။ ဘယ်လိုရနံ့မျိုး ရှာနေလဲ၊ ကူညီပေးရမလား။';
const historyKey = 'nova-atelier-advisor-history-v2';
const identityKey = 'nova-atelier-advisor-guest-v2';
const profileKey = 'nova-atelier-advisor-profile-v2';
const profileFields = ['favoriteFamilies','preferredNotes','moods','occasions','dislikes'];
const cleanProfile = value => Object.fromEntries(profileFields.map(k=>[k,[...new Set((Array.isArray(value?.[k])?value[k]:[]).filter(x=>typeof x==='string').map(x=>x.trim().toLowerCase()).filter(Boolean))].slice(0,12)]));
let profile = cleanProfile(readStored(profileKey,null));
let profileId = readStored(identityKey,'');
if(typeof profileId!=='string'||!profileId.startsWith('guest-')){
 profileId='guest-'+(globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2));
 persist(identityKey,profileId);
}
const storedHistory=readStored(historyKey,[]);
const canonicalReply = text => text.replace(/(?:NV-001\s*[-·:—]?\s*)?(?:Blue|Bleu) de Chanel/gi,'NV-001 Blue Essence');
let history=Array.isArray(storedHistory)?storedHistory.filter(row=>row&&typeof row.text==='string'&&['nova','user'].includes(row.from)).slice(-50).map(row=>row.from==='nova'?{...row,text:canonicalReply(row.text)}:row):[];
let sending=false;
const scrollEnd=()=>{log.scrollTop=log.scrollHeight;};
function bubble(value, type = '') {
 const node = document.createElement('p');
 node.className = type;
 node.textContent = value;
 log.append(node);
 return node;
}
function setRecommendation(box,recommendations){
 if(!Array.isArray(recommendations))return;
 const rec=recommendations.find(item=>item&&!item.blocked&&/^NV-\d{3}$/.test(item.id));
 const product=rec&&getProduct(rec.id.slice(3));
 if(!product)return;
 const card=document.createElement('button');
 card.type='button';card.className='chat-pick';card.dataset.product=product.id;
 card.textContent=`${rec.id} ${product.name} · ${product.family} · ${longevity}`;
 box.append(document.createElement('br'),card);
}
function append(message){
 history=[...history,message].slice(-50);persist(historyKey,history);
 const bubbleEl=bubble(message.text,message.from==='user'?'mine':'');
 setRecommendation(bubbleEl,message.recommendations);if(message.from==='nova')attachBoardLink(bubbleEl,message.text);scrollEnd();return bubbleEl;
}
function drawHistory(){
 log.replaceChildren();
 if(!history.length){bubble(greeting);return;}
 for(const entry of history){
   const box=bubble(entry.text,entry.from==='user'?'mine':'');
   setRecommendation(box,entry.recommendations);if(entry.from==='nova')attachBoardLink(box,entry.text);
 }
}
function attachBoardLink(box,text){if(!/Live Board/i.test(text))return;const link=document.createElement('a');link.href='#live-board';link.textContent='Live Board ကြည့်မယ် →';link.onclick=()=>concierge.close();box.append(document.createElement('br'),link);}
function drawProfile(){
 const tags=[...new Set([...profile.favoriteFamilies,...profile.preferredNotes])].slice(0,4);
 const out=$('#concierge-profile');
 out.textContent=tags.length?'သင်နှစ်သက်တဲ့ ရနံ့: '+tags.join(' · '):'';
 out.hidden=!tags.length;
}
function showConcierge(){
 if(concierge.open)return;
 if(!sending)drawHistory();
 drawProfile();concierge.showModal();
 requestAnimationFrame(()=>{if(history.length)scrollEnd();else log.scrollTop=0;});
}
$('#concierge-launch').onclick=showConcierge;
$$('[data-concierge]').forEach(button=>button.addEventListener('click',showConcierge));
$('#chat-close').onclick=()=>concierge.close();
async function respond(value) {
 const message=value.trim().slice(0,500);
 if(!message||sending)return;
 sending=true;
 const context=history.slice(-10);
 append({id:Date.now()+'u',from:'user',text:message});
 chatInput.value='';
 const pending=bubble('ဖြေနေပါတယ်…','typing');
 chatSend.disabled=true;scrollEnd();
 try {
   const res=await fetch('/api/scent-advisor',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({profileId,message,profile,purchaseHistory:[],history:context})});
   if(!res.ok)throw Error('Unavailable');
   const data=await res.json();
   if(typeof data?.reply!=='string'||!data.reply.trim())throw Error('Invalid adviser response');
   if(data.profile&&typeof data.profile==='object'){profile=cleanProfile(data.profile);persist(profileKey,profile);drawProfile();}
   pending.remove();
   const recommendations=Array.isArray(data.recommendations)?data.recommendations.filter(item=>item&&!item.blocked&&/^NV-\d{3}$/.test(item.id)).slice(0,1).map(({id})=>({id})):[];
   const answer=append({id:Date.now()+'n',from:'nova',text:canonicalReply(data.reply),recommendations});

 }catch{
   pending.remove();append({id:Date.now()+'e',from:'nova',text:'NOVA ရနံ့အကြံပေးနဲ့ အခု ချိတ်ဆက်လို့မရသေးပါဘူး။ ခဏနေ ပြန်မေးကြည့်ပါနော်။'});
 }finally{sending=false;chatSend.disabled=false;}
}
$('#chips').onclick=event=>{if(event.target.matches('button'))respond(event.target.textContent);};
$('#chat-form').onsubmit=event=>{event.preventDefault();respond(chatInput.value);};
