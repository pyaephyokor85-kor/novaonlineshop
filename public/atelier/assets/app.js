'use strict';
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const money = n => new Intl.NumberFormat('en-US').format(n) + ' Ks';
const products = [];
const featured = ['001','002','016','021','029','030'];
let campaign = null;
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const longevity = 'အနံ့ခံချိန် ၆ နာရီခန့်';
const customerCategory = {'Men':'အမျိုးသား','Women':'အမျိုးသမီး','Unisex':'အားလုံးသုံးနိုင်'};
const mediaByCode = new Map();
const missingPhoto = '/og/scent-unavailable.svg';
const productImage = p => {const row=mediaByCode.get('NV-'+p.id);return row?.deleted||row?.enabled===false?missingPhoto:esc(row?.image_url||p.image||missingPhoto);};
const codeQuery = value => {
 const match = String(value).trim().replace(/[၀-၉]/g, char => String('၀၁၂၃၄၅၆၇၈၉'.indexOf(char))).match(/^(?:nv[ -]*)?([0-9]{1,3})$/i);
 return match ? match[1].padStart(3,'0') : null;
};
function canonicalProduct(row){
 if(!row||!/^NV-\d{3}$/.test(row.code)||!['Men','Women','Unisex'].includes(row.category)||typeof row.name!=='string')return null;
 return {id:row.code.slice(3),name:row.name,category:row.category,family:row.scentType||row.familyLabel||'',bio:row.bioMyanmar||'',image:row.image||missingPhoto};
}
function readStored(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } }
function persist(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Browsing works without persistence. */ } }
const storedCart=readStored((new URLSearchParams(location.search).has('trial')?'nova-trial-cart':'nova-atelier-cart-v1'),[]);
let cart = [];
const storedSaved=readStored('nova-atelier-saved-v1',[]);
let saved = new Set();
let activeFilter='all', query='', expanded=false, currentProduct=null, currentSize=10, toastTimer;
const icons={heart:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.7a5.4 5.4 0 0 0-7.6 0L12 5.9l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 21l8.8-8.7a5.4 5.4 0 0 0 0-7.6Z"/></svg>',note:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 18c0-7 6-12 14-13 1 9-3 15-10 15M5 21 17 8"/></svg>'};
const getProduct=id=>products.find(p=>p.id===id);
const price=size=>size===10?15000:35000;
const total=()=>cart.reduce((sum,x)=>sum+price(x.size)*x.qty,0);
function toast(message,offerBag=false){
 const node=$('#toast');node.textContent=message;node.hidden=false;
 if(offerBag){
   const open=document.createElement('button');open.type='button';open.dataset.cartOpen='';open.textContent='ခြင်းတောင်းကြည့်မယ်';
   const keep=document.createElement('button');keep.type='button';keep.dataset.hideToast='';keep.textContent='ဆက်ရွေးမယ်';
   node.append(open,keep);
 }
 clearTimeout(toastTimer);
 if(!offerBag)toastTimer=setTimeout(()=>{node.hidden=true;},3200);
}
function openDialog(id){const dialog=document.getElementById(id);if(!dialog.open)dialog.showModal();}
function closeDialog(id){document.getElementById(id).close();}
function renderProducts(){
 const code=codeQuery(query);
 let visible=products.filter(p=>(activeFilter==='all'||activeFilter===p.category||(activeFilter==='saved'&&saved.has(p.id)))&&(code?p.id===code:`${p.name} ${p.family} ${p.category}`.toLowerCase().includes(query.toLowerCase())));
 if(!expanded&&activeFilter==='all'&&!query)visible=visible.filter(p=>featured.includes(p.id));
 $('#result-count').textContent=`ရနံ့ ${visible.length} မျိုး`;
 $('#empty-products').hidden=visible.length>0;
 $('#product-grid').innerHTML=visible.map(p=>`<article class="product-card"><div class="product-visual"><button class="product-photo-button" data-product="${p.id}" aria-label="${esc(p.name)} ကြည့်ရန်"><img src="${productImage(p)}" alt="${esc(p.name)}" width="1122" height="1402" loading="lazy" decoding="async"></button><span class="card-category">${customerCategory[p.category]}</span><button class="icon-btn favorite" data-favorite="${p.id}" aria-label="${esc(p.name)} သိမ်းရန်" aria-pressed="${saved.has(p.id)}">${icons.heart}</button></div><div class="card-info"><p class="card-meta"><span>NV-${p.id}</span><span>${esc(p.family)}</span></p><h3 class="product-title"><button data-product="${p.id}">${esc(p.name)}</button></h3><p class="scent-wear">${longevity}</p><div class="card-bottom"><span class="card-price">${money(price(10))} <span class="muted">/ 10ml</span></span><button class="card-add" data-add="${p.id}">ခြင်းထဲထည့်မယ်</button></div></div></article>`).join('');
 $('#show-all').hidden=expanded||activeFilter!=='all'||Boolean(query);
}
function updateCart(){persist((new URLSearchParams(location.search).has('trial')?'nova-trial-cart':'nova-atelier-cart-v1'),cart);const count=cart.reduce((s,x)=>s+x.qty,0);$('#bag-count').textContent=count;$('#bag-count').hidden=!count;$$('[data-cart-open]').forEach(b=>b.setAttribute('aria-label',`Open shopping bag, ${count} items`));renderCart();}
function renderCart(){
 const focused=document.activeElement;const focusQty=focused?.dataset?.qty;const focusChange=focused?.dataset?.change;const focusRemove=focused?.dataset?.remove;
 if(!cart.length){$('#cart-content').innerHTML='<div class="cart-empty"><h3>A little room for luxury.</h3><p>Your shopping bag is waiting for your signature.</p><button class="button button-dark" data-continue>Explore the collection</button></div>';$('#cart-footer').innerHTML='';return;}
 $('#cart-content').innerHTML=cart.map(x=>{const p=getProduct(x.id);return `<article class="cart-item"><img src="${productImage(p)}" width="85" height="110" alt="${esc(p.name)}"><div><div class="cart-item-top"><p>NV-${p.id} · ${x.size}ml</p><button class="remove-item" data-remove="${x.id}-${x.size}" aria-label="${esc(p.name)} ဖယ်ရန်">×</button></div><h3>${esc(p.name)}</h3><p>${money(price(x.size)*x.qty)}</p><div class="quantity"><button data-qty="${x.id}-${x.size}" data-change="-1" aria-label="${esc(p.name)} အရေအတွက်လျှော့ရန်">−</button><span aria-label="Quantity">${x.qty}</span><button data-qty="${x.id}-${x.size}" data-change="1" aria-label="${esc(p.name)} အရေအတွက်တိုးရန်" ${x.qty>=20?'disabled':''}>+</button></div></div></article>`;}).join('');
 $('#cart-footer').innerHTML=`<div class="cart-total"><span>ပစ္စည်းစုစုပေါင်း</span><span>${money(total())}</span></div><p class="fine-print muted">ပို့ခကို အော်ဒါအတည်ပြုချိန်မှာ သီးခြားပြောပေးပါမယ်။</p><button class="button button-dark" data-checkout>အော်ဒါအနှစ်ချုပ် ကြည့်မယ်</button><button class="text-button mt-3 w-full text-sm" data-continue>ဆက်ရွေးမယ်</button>`;
 if(focusQty){const next=$(`[data-qty="${focusQty}"][data-change="${focusChange}"]`);(next&&!next.disabled?next:$('#cart-dialog .dialog-close')||$('#cart-dialog [data-close]')).focus();}else if(focusRemove){$('#cart-dialog [data-close]').focus();}
}
async function addToCart(id,size,button){
 const previous=button?.textContent;if(button){button.disabled=true;button.textContent='Adding…';button.setAttribute('aria-busy','true');}
 await new Promise(r=>setTimeout(r,350));
 const line=cart.find(x=>x.id===id&&x.size===size);
 if(line&&line.qty>=20){toast('Maximum 20 per size in this preview.');}else{if(line)line.qty++;else cart.push({id,size,qty:1});updateCart();toast(`${getProduct(id).name} ကို ခြင်းထဲထည့်ပြီးပါပြီ။`,!$('#product-dialog').open);}
 if(button){button.disabled=false;button.textContent=previous;button.removeAttribute('aria-busy');}
}
function renderPDP(id){
 const p=getProduct(id);if(!p)return;currentProduct=p;currentSize=10;
 $('#product-details').innerHTML=`<div class="pdp-layout"><div class="pdp-photo"><img src="${productImage(p)}" width="1122" height="1402" alt="${esc(p.name)}"></div><div class="pdp-info"><p class="eyebrow">NV-${p.id} · ${customerCategory[p.category]} · EAU DE PARFUM</p><h2 id="pdp-title">${esc(p.name)}</h2><p class="muted text-sm">${esc(p.family)}</p><p class="scent-wear">${longevity}</p>${p.bio?`<p class="pdp-description">${esc(p.bio)}</p>`:''}<p class="size-label" id="size-label">ပမာဏ ရွေးပါ</p><div class="size-options" role="group" aria-labelledby="size-label"><button data-size="10" aria-pressed="true">10ml</button><button data-size="30" aria-pressed="false">30ml</button><button disabled aria-label="50ml၊ မကြာမီလာမည်">50ml<small>မကြာမီ</small></button></div><p id="pdp-price" class="pdp-price">${money(price(10))}</p><button class="button button-dark pdp-add" data-pdp-add>ခြင်းထဲထည့်မယ်</button><button class="text-button pdp-bag" data-cart-open hidden>ခြင်းတောင်းကြည့်မယ် →</button><p class="scent-wear pdp-status" role="status"></p>${campaign?`<a class="tester-link" href="/?section=sample&amp;q=NV-${p.id}">2ml နမူနာ လျှောက်မယ် →</a>`:''}</div></div>`;
 openDialog('product-dialog');
}
function renderCheckout(){
 if(!cart.length){toast('ခြင်းတောင်းထဲမှာ ရနံ့ မရှိသေးပါ။');return;}
 $('#checkout-body').innerHTML=`<div class="checkout-grid"><form id="checkout-form" class="checkout-form"><h3>စမ်းသပ် အော်ဒါ</h3><p>ပစ္စည်းရောက်မှ ငွေချေမယ် (COD)</p><p class="payment-note">ဒီ Preview မှာ တကယ့်အော်ဒါနဲ့ ငွေပေးချေမှု မလုပ်ပါ။ ကိုယ်ရေးအချက်အလက် ထည့်စရာမလိုပါ။</p><button type="submit" class="button button-dark">အော်ဒါအနှစ်ချုပ် စမ်းကြည့်မယ်</button></form><aside class="summary-panel" aria-label="Order summary"><h3>သင်ရွေးထားတာ</h3>${cart.map(x=>{const p=getProduct(x.id);return `<div class="summary-line"><span>NV-${p.id} ${esc(p.name)}<br><small>${x.size}ml × ${x.qty} · ${longevity}</small></span><span>${money(price(x.size)*x.qty)}</span></div>`;}).join('')}<div class="summary-line summary-total"><span>ပစ္စည်းစုစုပေါင်း</span><span>${money(total())}</span></div><div class="summary-line"><span>ပို့ခ</span><span>အတည်ပြုချိန်တွင် သိရပါမယ်</span></div><p class="fine-print muted">ပြထားတဲ့ စုစုပေါင်းမှာ ပို့ခ မပါသေးပါ။</p></aside></div>`;
 openDialog('checkout-dialog');
}
function selectFilter(value){activeFilter=value;query='';$('#search-input').value='';$$('[data-filter]').forEach(b=>{const on=b.dataset.filter===value;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);});renderProducts();}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button,a');if(!b)return;
 if(b.dataset.close){closeDialog(b.dataset.close);return;}
 if(b.hasAttribute('data-hide-toast')){$('#toast').hidden=true;return;}
 if(b.hasAttribute('data-cart-open')){closeDialog('product-dialog');$('#toast').hidden=true;renderCart();openDialog('cart-dialog');}
 if(b.dataset.product){if(b.closest('#concierge'))closeDialog('concierge');renderPDP(b.dataset.product);}
 if(b.dataset.add)await addToCart(b.dataset.add,10,b);
 if(b.hasAttribute('data-pdp-add')){await addToCart(currentProduct.id,currentSize,b);if($('#product-dialog').open){$('.pdp-bag').hidden=false;$('.pdp-status').textContent='ခြင်းထဲမှာ '+cart.reduce((count,line)=>count+line.qty,0)+' ဘူး ရှိပါတယ်။';}}
 if(b.dataset.size){currentSize=Number(b.dataset.size);$$('[data-size]').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#pdp-price').textContent=money(price(currentSize));}
 if(b.dataset.favorite){const id=b.dataset.favorite;saved.has(id)?saved.delete(id):saved.add(id);persist('nova-atelier-saved-v1',[...saved]);const savedNow=saved.has(id);b.setAttribute('aria-pressed',savedNow);b.setAttribute('aria-label',`${savedNow?'Unsave':'Save'} ${getProduct(id).name}`);if(activeFilter==='saved')renderProducts();toast(savedNow?'Saved to your collection':'Removed from saved scents');}
 if(b.dataset.filter)selectFilter(b.dataset.filter);
 if(b.hasAttribute('data-saved-nav')){selectFilter('saved');$('#collection').scrollIntoView({behavior:'smooth'});}
 if(b.dataset.qty){const [id,size]=b.dataset.qty.split('-');const line=cart.find(x=>x.id===id&&x.size===Number(size));if(line){line.qty=Math.max(0,Math.min(20,line.qty+Number(b.dataset.change)));cart=cart.filter(x=>x.qty>0);updateCart();}}
 if(b.dataset.remove){const [id,size]=b.dataset.remove.split('-');cart=cart.filter(x=>!(x.id===id&&x.size===Number(size)));updateCart();}
 if(b.hasAttribute('data-checkout')){closeDialog('cart-dialog');renderCheckout();}
 if(b.hasAttribute('data-continue')){closeDialog('cart-dialog');$('#collection').scrollIntoView({behavior:'smooth'});}
 if(b.dataset.policy)openDialog('policy-dialog');
 if(b.dataset.mood){const ids={fresh:'021',warm:'019',bold:'020',floral:'030'},p=getProduct(ids[b.dataset.mood]);if(!p)return;$$('[data-mood]').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#quiz-result').innerHTML=`<div class="quiz-answer"><p class="eyebrow">သင့်အတွက် · NV-${p.id}</p><h3 class="mt-2">${esc(p.name)}</h3><p class="muted mt-2">${esc(p.family)} · ${customerCategory[p.category]} · ${longevity}</p><button class="button button-dark" data-product="${p.id}">ရနံ့အသေးစိတ်ကြည့်မယ်</button></div>`;}
 if(b.closest('#mobile-nav')){$('#mobile-nav').hidden=true;$('#menu-toggle').setAttribute('aria-expanded','false');}
});
function closeMenu(){ $('#mobile-nav').hidden=true; $('#menu-toggle').setAttribute('aria-expanded','false'); }
function closeSearch({reset=true}={}){
 $('#search-form').hidden=true;$('#search-toggle').setAttribute('aria-expanded','false');
 if(reset){selectFilter('all');expanded=true;renderProducts();}
}
$('#menu-toggle').addEventListener('click',()=>{const nav=$('#mobile-nav');if(!nav.hidden){closeMenu();return;} if(!$('#search-form').hidden)closeSearch();nav.hidden=false;$('#menu-toggle').setAttribute('aria-expanded','true');});
$('#search-toggle').addEventListener('click',()=>{if(!$('#search-form').hidden){closeSearch();return;}closeMenu();$('#search-form').hidden=false;$('#search-toggle').setAttribute('aria-expanded','true');$('#search-input').focus();});
$('#search-close').addEventListener('click',()=>{closeSearch();$('#search-toggle').focus();});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!$('#search-form').hidden){closeSearch();$('#search-toggle').focus();}});
$('#search-form').addEventListener('submit',e=>{e.preventDefault();query=$('#search-input').value.trim();activeFilter='all';expanded=true;$$('[data-filter]').forEach(b=>{b.classList.toggle('active',b.dataset.filter==='all');b.setAttribute('aria-pressed',b.dataset.filter==='all');});renderProducts();$('#collection').scrollIntoView({behavior:'smooth'});});
$('#show-all').addEventListener('click',()=>{expanded=true;renderProducts();toast('All 32 signature scents are ready to explore');});
const trialMode=new URLSearchParams(location.search).has('trial');
if(trialMode){
 const original=renderCheckout;
 renderCheckout=function(){original();const form=$('#checkout-form');if(!form)return;
 form.querySelector('.payment-note').textContent='COD စမ်းသပ်အော်ဒါပါ။ Telegram TEST အကြောင်းကြားစာ ပို့ပါမယ်။ ပစ္စည်းမပို့ပါနဲ့။';
 form.querySelector('button[type=submit]').textContent='Place test order';};
 document.addEventListener('submit',async e=>{if(e.target.id!=='checkout-form')return;e.preventDefault();e.stopImmediatePropagation();
 const form=e.target,btn=form.querySelector('button[type=submit]');if(btn.disabled)return;
 if(!cart.length)return;
 const items=cart.map(line=>({product:{id:'NV-'+line.id},size:line.size+'ml',quantity:line.qty}));
 btn.disabled=true;
 try{
   const storageKey='nova-atelier-cart-request:'+JSON.stringify(items);
   let key=sessionStorage.getItem(storageKey);
   if(!key){key=crypto.randomUUID();sessionStorage.setItem(storageKey,key);}
   const response=await fetch('/api/order-notification?atelierTrial=1',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idempotencyKey:key,customerName:'TEST ORDER — NOVA Atelier',phone:'TEST ONLY',address:'TEST ORDER · Do not deliver · ပို့ဆောင်ရန်မလိုပါ',items,paymentMethod:'COD'})});
   const receipt=await response.json();
   if(!response.ok||!receipt.ok||!receipt.orderNumber)throw Error(receipt.error||'Unable to confirm the order.');
   sessionStorage.removeItem(storageKey);
   cart=[];updateCart();
   $('#checkout-body').innerHTML='<h3>Test order received</h3><p id="trial-number"></p><p id="trial-status"></p><a class="button button-dark" href="/admin?atelier=1">View in Admin →</a>';
   $('#trial-number').textContent=receipt.orderNumber+' · '+money(receipt.total);
   $('#trial-status').textContent=receipt.notificationSent?'Telegram accepted this notification.':receipt.duplicate?'Existing order recovered.':'Order saved. Telegram delivery unconfirmed.';
 }catch(error){form.querySelector('.payment-note').textContent=error.message;btn.disabled=false;}
 },true);
}
document.addEventListener('submit',e=>{if(e.target.id!=='checkout-form')return;e.preventDefault();if(!e.target.reportValidity())return;$('#checkout-body').innerHTML='<div class="checkout-done"><p class="eyebrow">YOUR CHECKOUT PREVIEW</p><h3>သင်ရွေးထားတာ is ready.</h3><p id="draft-detail"></p><p>No order was sent and no payment was made.</p><a class="button button-dark" href="https://novaonlineshop.vercel.app" target="_blank" rel="noopener">Continue at NOVA Online Shop</a><p class="fine-print">Your shopping bag is preserved here. Customer details are not saved.</p></div>';$('#checkout-dialog [data-close]').focus();$('#draft-detail').textContent=`${cart.reduce((s,x)=>s+x.qty,0)} item(s) · ${money(total())} · ပို့ခမပါ · COD`;});
$$('dialog').forEach(d=>{d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();});d.addEventListener('close',()=>{if(d.id==='checkout-dialog')$('#checkout-body').replaceChildren();});});
async function readJSON(url){
 const response=await fetch(url,{headers:{Accept:'application/json'}});
 if(!response.ok)throw Error('Unavailable');
 return response.json();
}
function renderBoard(rows){
 const items=(Array.isArray(rows)?rows:[]).filter(row=>row?.kind==='slide'&&row.enabled&&!row.deleted).sort((a,b)=>(a.sort_order||0)-(b.sort_order||0));
 const list=$('#live-board-items');
 list.replaceChildren();
 const safeImage=value=>{try{const u=new URL(value,location.origin);return u.protocol==='https:'||u.origin===location.origin?u.href:null;}catch{return null;}};
 for(const item of items){
   const card=document.createElement('article');
   const title=document.createElement('h3');title.textContent=item.title||'NOVA';card.append(title);
   const url=typeof item.image_url==='string'&&safeImage(item.image_url);
   if(url){const image=document.createElement('img');image.src=url;image.alt='';image.loading='lazy';card.append(image);}
   const copy=document.createElement('p');copy.textContent=item.description||'';card.append(copy);
   const rawDate=item.updated_at||item.created_at;
   if(rawDate&&!Number.isNaN(Date.parse(rawDate))){const date=document.createElement('time');date.dateTime=new Date(rawDate).toISOString();date.textContent=new Intl.DateTimeFormat('my-MM',{dateStyle:'medium',timeZone:'Asia/Yangon'}).format(new Date(rawDate));card.append(date);}
   list.append(card);
 }
 if(!items.length){const empty=document.createElement('p');empty.textContent='လောလောဆယ် ကြေညာချက်အသစ် မရှိသေးပါ။';list.append(empty);}
}
async function init(){
 $('#year').textContent=new Date().getFullYear();
 if(trialMode)$('#trial-notice').hidden=false;
 try{
   const [rows,media]=await Promise.all([readJSON('/nova-catalog.json'),readJSON('/api/storefront-media').catch(()=>({media:[]}))]);
   for(const row of media.media||[])if(row?.kind==='product')mediaByCode.set(row.id,row);
   renderBoard(media.media);
   if(!Array.isArray(rows))throw Error('Invalid catalog');
   const canonical=rows.map(canonicalProduct).filter(Boolean);
   if(canonical.length!==32||new Set(canonical.map(row=>row.id)).size!==32)throw Error('Incomplete catalog');
   products.push(...canonical);
   cart=Array.isArray(storedCart)?storedCart.filter(x=>x&&getProduct(x.id)&&[10,30].includes(x.size)&&Number.isInteger(x.qty)&&x.qty>0&&x.qty<=20).map(({id,size,qty})=>({id,size,qty})):[];
   saved=new Set(Array.isArray(storedSaved)?storedSaved.filter(getProduct):[]);
   const q=new URLSearchParams(location.search).get('q');
   if(q){query=q;expanded=true;$('#search-input').value=q;}
   renderProducts();updateCart();
   if(q)$('#collection').scrollIntoView({behavior:'instant'});
 }catch{$('#catalog-error').hidden=false;$('#show-all').hidden=true;}
}
init();

readJSON('/api/storefront-media?view=samples').then(data=>{
 campaign=data.campaign||null;
 if(campaign)$$('[data-sample-campaign]').forEach(node=>{node.hidden=false;});
}).catch(()=>{});
