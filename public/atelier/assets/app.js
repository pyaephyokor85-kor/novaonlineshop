'use strict';
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const money = n => new Intl.NumberFormat('en-US').format(n) + ' Ks';
const raw = [
['001','Blue Essence','Men','Fresh Woody'],['002','Midnight Opium','Women','Sweet Gourmand'],['003','Y Signature','Men','Citrus Woody'],['004','Coco Mademoiselle Style','Women','Floral Chypre'],['005','Acqua Marine','Men','Aquatic Citrus'],['006','Boss Icon','Men','Fresh Spicy'],['007','Eros Flame','Men','Citrus Aromatic'],['008','Eros Classic','Men','Vanilla Woody'],['009','Miss Charm','Women','Floral'],['010','Le Male Elixir','Men','Amber Woody'],['011','Good Girl Glam','Women','Honey Floral'],['012','Scandalous Night','Women','Floral Sweet'],['013','Green Apple Fresh','Women','Fruity Floral'],['014','So Sexy','Women','Floral Fruity'],['015','Sauvage Wild','Men','Aromatic Fougere'],['016','White Tea Bliss','Unisex','Woody Spicy'],['017','Legend Spirit','Men','Warm Spicy'],['018','Blue Jeans Casual','Men','Woody Earthy'],['019','Stronger Together','Men','Sweet Addictive'],['020','Polo Black Code','Men','Woody Spicy'],['021','Wood & Sea Salt','Unisex','Fresh Aromatic'],['022','Aqua Bvlgari','Men','Aquatic Woody'],['023','Bombshell Glow','Women','Floral Ambery'],['024','Daisy Dream','Women','Floral'],['025','Idol Now','Women','Fruity Floral'],['026','Polo Blue Sky','Men','Fresh Aquatic'],['027','Polo Still','Men','Cherry Amber'],['028','Candy Love','Women','Sweet Gourmand'],['029','Oud Sublime','Unisex','Oud Woody'],['030','Rouge 540','Unisex','Amber Floral'],['031','Her Grace','Women','Fruity Floral'],['032','Pure Game','Men','Fresh Aromatic']];
const products = raw.map(([id,name,category,family]) => ({id,name,category,family}));
const featured = ['001','002','016','021','029','030'];
const descriptions = {
'001':'A fresh, woody signature for the everyday. Clean character and quiet confidence, from your first meeting to your last moment of the day.',
'002':'Sweet gourmand warmth for evenings that feel a little more special. A fragrance for the softer, bolder side of you.',
'016':'A little pause in a busy day. White tea and lemon create an easy, clean scent direction, made to be worn by everyone.',
'021':'An open horizon, a sea breeze, and the warmth of wood. A relaxed aromatic signature for moments of everyday escape.',
'029':'A distinctive oud and woody character. For those who enjoy a deeper fragrance and an understated sense of occasion.',
'030':'An amber floral signature with a modern, expressive mood. A personal finishing touch for the moments you want to remember.'};
function readStored(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } }
function persist(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Browsing works without persistence. */ } }
const storedCart=readStored((new URLSearchParams(location.search).has('trial')?'nova-trial-cart':'nova-atelier-cart-v1'),[]);
let cart = Array.isArray(storedCart) ? storedCart.filter(x=>products.some(p=>p.id===x.id)&&[10,30].includes(x.size)&&Number.isInteger(x.qty)&&x.qty>0&&x.qty<=20).map(x=>({id:x.id,size:x.size,qty:x.qty})) : [];
const storedSaved=readStored('nova-atelier-saved-v1',[]);
let saved = new Set(Array.isArray(storedSaved)?storedSaved.filter(id=>products.some(p=>p.id===id)):[]);
let activeFilter='all', query='', expanded=false, currentProduct=null, currentSize=30, toastTimer;
const icons={heart:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.7a5.4 5.4 0 0 0-7.6 0L12 5.9l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 21l8.8-8.7a5.4 5.4 0 0 0 0-7.6Z"/></svg>',note:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 18c0-7 6-12 14-13 1 9-3 15-10 15M5 21 17 8"/></svg>'};
const getProduct=id=>products.find(p=>p.id===id);
const price=size=>size===10?15000:35000;
const total=()=>cart.reduce((sum,x)=>sum+price(x.size)*x.qty,0);
function toast(message){$('#toast').textContent=message;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('#toast').hidden=true;},3200);}
function openDialog(id){const dialog=document.getElementById(id);if(!dialog.open)dialog.showModal();}
function closeDialog(id){document.getElementById(id).close();}
function renderProducts(){
 let visible=products.filter(p=>(activeFilter==='all'||activeFilter===p.category||(activeFilter==='saved'&&saved.has(p.id)))&&(`${p.id} NV-${p.id} ${p.name} ${p.family} ${p.category}`.toLowerCase().includes(query.toLowerCase())));
 if(!expanded&&activeFilter==='all'&&!query)visible=visible.filter(p=>featured.includes(p.id));
 $('#result-count').textContent=`${visible.length} ${visible.length===1?'scent':'scents'}`;
 $('#empty-products').hidden=visible.length>0;
 $('#product-grid').innerHTML=visible.map(p=>`<article class="product-card"><div class="product-visual"><button class="product-photo-button" data-product="${p.id}" aria-label="Discover ${p.name}"><img src="assets/bottle.webp" alt="NOVA signature bottle for ${p.name}" width="1122" height="1402" loading="lazy" decoding="async"></button><span class="card-category">${p.category==='Unisex'?'For everyone':p.category==='Men'?'For him':'For her'}</span><button class="icon-btn favorite" data-favorite="${p.id}" aria-label="${saved.has(p.id)?'Unsave':'Save'} ${p.name}" aria-pressed="${saved.has(p.id)}">${icons.heart}</button></div><div class="card-info"><p class="card-meta"><span>NV-${p.id}</span><span>${p.family}</span></p><h3 class="product-title"><button data-product="${p.id}">${p.name}</button></h3><div class="card-bottom"><span class="card-price">${money(35000)} <span class="muted">/ 30ml</span></span><button class="card-add" data-add="${p.id}">Add to bag</button></div></div></article>`).join('');
 $('#show-all').hidden=expanded||activeFilter!=='all'||Boolean(query);
}
function updateCart(){persist((new URLSearchParams(location.search).has('trial')?'nova-trial-cart':'nova-atelier-cart-v1'),cart);const count=cart.reduce((s,x)=>s+x.qty,0);$('#bag-count').textContent=count;$('#bag-count').hidden=!count;$$('[data-cart-open]').forEach(b=>b.setAttribute('aria-label',`Open shopping bag, ${count} items`));renderCart();}
function renderCart(){
 const focused=document.activeElement;const focusQty=focused?.dataset?.qty;const focusChange=focused?.dataset?.change;const focusRemove=focused?.dataset?.remove;
 if(!cart.length){$('#cart-content').innerHTML='<div class="cart-empty"><h3>A little room for luxury.</h3><p>Your shopping bag is waiting for your signature.</p><button class="button button-dark" data-continue>Explore the collection</button></div>';$('#cart-footer').innerHTML='';return;}
 $('#cart-content').innerHTML=cart.map(x=>{const p=getProduct(x.id);return `<article class="cart-item"><img src="assets/bottle.webp" width="85" height="110" alt="${p.name}"><div><div class="cart-item-top"><p>NV-${p.id} · ${x.size}ml</p><button class="remove-item" data-remove="${x.id}-${x.size}" aria-label="Remove ${p.name}">Remove</button></div><h3>${p.name}</h3><p>${money(price(x.size)*x.qty)}</p><div class="quantity"><button data-qty="${x.id}-${x.size}" data-change="-1" aria-label="Decrease ${p.name} quantity">−</button><span aria-label="Quantity">${x.qty}</span><button data-qty="${x.id}-${x.size}" data-change="1" aria-label="Increase ${p.name} quantity" ${x.qty>=20?'disabled':''}>+</button></div></div></article>`;}).join('');
 $('#cart-footer').innerHTML=`<div class="cart-total"><span>Subtotal</span><span>${money(total())}</span></div><p class="fine-print muted">Delivery is confirmed before placing a real order.</p><button class="button button-dark" data-checkout>View cart &amp; checkout</button><button class="text-button mt-3 w-full text-sm" data-continue>Continue discovering</button>`;
 if(focusQty){const next=$(`[data-qty="${focusQty}"][data-change="${focusChange}"]`);(next&&!next.disabled?next:$('#cart-dialog .dialog-close')||$('#cart-dialog [data-close]')).focus();}else if(focusRemove){$('#cart-dialog [data-close]').focus();}
}
async function addToCart(id,size,button){
 const previous=button?.textContent;if(button){button.disabled=true;button.textContent='Adding…';button.setAttribute('aria-busy','true');}
 await new Promise(r=>setTimeout(r,350));
 const line=cart.find(x=>x.id===id&&x.size===size);
 if(line&&line.qty>=20){toast('Maximum 20 per size in this preview.');}else{if(line)line.qty++;else cart.push({id,size,qty:1});updateCart();toast(`${getProduct(id).name} added to your bag`);}
 if(button){button.disabled=false;button.textContent=previous;button.removeAttribute('aria-busy');}
}
function renderPDP(id){
 const p=getProduct(id);if(!p)return;currentProduct=p;currentSize=30;
 $('#product-details').innerHTML=`<div class="pdp-layout"><div class="pdp-photo"><img src="assets/bottle.webp" width="1122" height="1402" alt="${p.name} in NOVA’s signature glass bottle"></div><div class="pdp-info"><p class="eyebrow">NV-${p.id} · ${p.category} · EAU DE PARFUM</p><h2 id="pdp-title">${p.name}</h2><p class="muted text-sm">${p.family}</p><p class="pdp-description">${descriptions[p.id]||`Discover ${p.name}, a ${p.family.toLowerCase()} fragrance from the NOVA inspired collection. Choose a size and make it part of your everyday ritual.`}</p><p class="size-label" id="size-label">CHOOSE YOUR SIZE</p><div class="size-options" role="group" aria-labelledby="size-label"><button data-size="10" aria-pressed="false">10ml</button><button data-size="30" aria-pressed="true">30ml</button><button disabled aria-label="50ml, coming soon">50ml<small>Coming soon</small></button></div><p id="pdp-price" class="pdp-price">${money(35000)}</p><button class="button button-dark pdp-add" data-pdp-add>Add to bag</button><a class="tester-link" href="tester.html?scent=${p.id}">Want to try before you buy? Apply for a 2ml Free Tester ↗</a><p class="pdp-note-summary">${p.id==='016'?'Scent highlights: white tea & lemon.':p.id==='021'?'Scent highlights: sea salt & wood.':p.id==='027'?'Scent highlights: cherry & amber.':`Scent direction: ${p.family}.`}</p><div class="notes-grid" aria-label="The three stages of a fragrance"><div>${icons.note}<span>TOP NOTES</span><strong>The first impression</strong></div><div>${icons.note}<span>HEART NOTES</span><strong>The unfolding character</strong></div><div>${icons.note}<span>BASE NOTES</span><strong>The final impression</strong></div></div><p class="notes-disclaimer">A scent develops in stages. A verified, stage-by-stage note list for this fragrance has not yet been supplied.</p><div class="pdp-review"><strong>Customer reviews</strong><p>No verified reviews published yet. Your experience matters.</p></div></div></div>`;
 openDialog('product-dialog');
}
function renderCheckout(){
 if(!cart.length){toast('Add a fragrance to your bag first.');return;}
 $('#checkout-body').innerHTML=`<div class="checkout-grid"><form id="checkout-form" class="checkout-form"><h3>Your details</h3><div class="field"><label for="customer-name">Full name / အမည်</label><input id="customer-name" name="name" required autocomplete="name" maxlength="100"></div><div class="field"><label for="customer-phone">Mobile number / ဖုန်းနံပါတ်</label><input id="customer-phone" name="phone" type="tel" inputmode="tel" required autocomplete="tel" minlength="7" maxlength="25"></div><div class="form-pair"><div class="field"><label for="customer-city">City / မြို့</label><input id="customer-city" name="city" required autocomplete="address-level1" maxlength="100" placeholder="Yangon"></div><div class="field"><label for="customer-township">Township / မြို့နယ်</label><input id="customer-township" name="township" required autocomplete="address-level2" maxlength="100"></div></div><div class="field"><label for="customer-address">Delivery address / လိပ်စာ</label><textarea id="customer-address" name="address" required autocomplete="street-address" maxlength="500" placeholder="Building, street, ward, and nearby landmark"></textarea></div><fieldset><legend>Payment preference</legend><label class="payment-option"><input type="radio" name="payment" value="COD" checked>Cash on Delivery</label><label class="payment-option"><input type="radio" name="payment" value="KBZPay">KBZPay</label><label class="payment-option"><input type="radio" name="payment" value="WaveMoney">WaveMoney</label></fieldset><div id="receipt-field" class="field" hidden><label for="payment-receipt">Payment screenshot (optional)</label><input type="file" id="payment-receipt" name="receipt" accept="image/jpeg,image/png,image/webp"><p class="fine-print muted" id="receipt-status">JPG, PNG, or WebP, up to 5 MB. Preview selection only.</p></div><div class="field"><label for="order-note">Order note (optional)</label><textarea id="order-note" name="note" maxlength="500" placeholder="Anything you would like us to know?"></textarea></div><p class="payment-note">Design preview: no order is sent and no payment is collected. Please do not transfer money from this page.</p><button type="submit" class="button button-dark">Preview order summary</button></form><aside class="summary-panel" aria-label="Order summary"><h3>Your selection</h3>${cart.map(x=>{const p=getProduct(x.id);return `<div class="summary-line"><span>${p.name}<br><small>${x.size}ml × ${x.qty}</small></span><span>${money(price(x.size)*x.qty)}</span></div>`;}).join('')}<div class="summary-line summary-total"><span>Subtotal</span><span>${money(total())}</span></div><div class="summary-line"><span>Delivery</span><span>To be confirmed</span></div><p class="fine-print muted">The final total includes delivery, confirmed before a real order is placed.</p><div class="preview-notice">Your details stay in this page and are cleared when it closes. A payment service and order backend are not connected.</div></aside></div>`;
 openDialog('checkout-dialog');
}
function selectFilter(value){activeFilter=value;query='';$('#search-input').value='';$$('[data-filter]').forEach(b=>{const on=b.dataset.filter===value;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);});renderProducts();}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button,a');if(!b)return;
 if(b.dataset.close){closeDialog(b.dataset.close);return;}
 if(b.hasAttribute('data-cart-open')){renderCart();openDialog('cart-dialog');}
 if(b.dataset.product)renderPDP(b.dataset.product);
 if(b.dataset.add)await addToCart(b.dataset.add,30,b);
 if(b.hasAttribute('data-pdp-add'))await addToCart(currentProduct.id,currentSize,b);
 if(b.dataset.size){currentSize=Number(b.dataset.size);$$('[data-size]').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#pdp-price').textContent=money(price(currentSize));}
 if(b.dataset.favorite){const id=b.dataset.favorite;saved.has(id)?saved.delete(id):saved.add(id);persist('nova-atelier-saved-v1',[...saved]);const savedNow=saved.has(id);b.setAttribute('aria-pressed',savedNow);b.setAttribute('aria-label',`${savedNow?'Unsave':'Save'} ${getProduct(id).name}`);if(activeFilter==='saved')renderProducts();toast(savedNow?'Saved to your collection':'Removed from saved scents');}
 if(b.dataset.filter)selectFilter(b.dataset.filter);
 if(b.dataset.qty){const [id,size]=b.dataset.qty.split('-');const line=cart.find(x=>x.id===id&&x.size===Number(size));if(line){line.qty=Math.max(0,Math.min(20,line.qty+Number(b.dataset.change)));cart=cart.filter(x=>x.qty>0);updateCart();}}
 if(b.dataset.remove){const [id,size]=b.dataset.remove.split('-');cart=cart.filter(x=>!(x.id===id&&x.size===Number(size)));updateCart();}
 if(b.hasAttribute('data-checkout')){closeDialog('cart-dialog');renderCheckout();}
 if(b.hasAttribute('data-continue')){closeDialog('cart-dialog');$('#collection').scrollIntoView({behavior:'smooth'});}
 if(b.dataset.policy)openDialog('policy-dialog');
 if(b.dataset.mood){const ids={fresh:'021',warm:'019',bold:'029',floral:'030'},p=getProduct(ids[b.dataset.mood]);$$('[data-mood]').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#quiz-result').innerHTML=`<div class="quiz-answer"><p class="eyebrow">YOUR MATCH · NV-${p.id}</p><h3 class="mt-2">${p.name}</h3><p class="muted mt-2">${p.family} · ${p.category}. A starting point for your personal discovery.</p><button class="button button-dark" data-product="${p.id}">Discover your match</button></div>`;}
 if(b.closest('#mobile-nav')){$('#mobile-nav').hidden=true;$('#menu-toggle').setAttribute('aria-expanded','false');}
});
$('#menu-toggle').addEventListener('click',()=>{const nav=$('#mobile-nav');nav.hidden=!nav.hidden;$('#menu-toggle').setAttribute('aria-expanded',!nav.hidden);$('#menu-toggle').setAttribute('aria-label',nav.hidden?'Open navigation':'Close navigation');});
$('#search-toggle').addEventListener('click',()=>{$('#search-form').hidden=!$('#search-form').hidden;if(!$('#search-form').hidden)$('#search-input').focus();});
$('#search-close').addEventListener('click',()=>{$('#search-form').hidden=true;$('#search-toggle').focus();});
$('#search-form').addEventListener('submit',e=>{e.preventDefault();query=$('#search-input').value.trim();activeFilter='all';expanded=true;$$('[data-filter]').forEach(b=>{b.classList.toggle('active',b.dataset.filter==='all');b.setAttribute('aria-pressed',b.dataset.filter==='all');});renderProducts();$('#collection').scrollIntoView({behavior:'smooth'});});
$('#show-all').addEventListener('click',()=>{expanded=true;renderProducts();toast('All 32 signature scents are ready to explore');});
document.addEventListener('change',e=>{if(e.target.name==='payment')$('#receipt-field').hidden=e.target.value==='COD';if(e.target.id==='payment-receipt'){const f=e.target.files[0];if(!f)return;if(f.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(f.type)){e.target.value='';$('#receipt-status').textContent='Please choose a JPG, PNG, or WebP image under 5 MB.';return;}$('#receipt-status').textContent='Screenshot selected. It has not been uploaded.';}});
const trialMode=new URLSearchParams(location.search).has('trial');
if(trialMode){
 const original=renderCheckout;
 renderCheckout=function(){original();const form=$('#checkout-form');if(!form)return;
 form.elements.name.value='TEST ORDER — NOVA Atelier';form.elements.phone.value='09000000000';form.elements.address.value='Preview address';form.elements.city.value='Yangon';form.elements.township.value='Preview';
 form.querySelectorAll('input,textarea').forEach(x=>x.disabled=true);
 form.querySelector('.payment-note').textContent='Preview COD test · One Telegram notification will be sent. Do not deliver.';
 form.querySelector('button[type=submit]').textContent='Place test order';};
 document.addEventListener('submit',async e=>{if(e.target.id!=='checkout-form')return;e.preventDefault();e.stopImmediatePropagation();
 const form=e.target,btn=form.querySelector('button[type=submit]');if(btn.disabled)return;
 if(cart.length!==1||cart[0].id!=='001'||cart[0].size!==30||cart[0].qty!==1){form.querySelector('.payment-note').textContent='This trial accepts one NV-001 30ml bottle. Update your bag to continue.';return;}
 btn.disabled=true;
 try{
   const storageKey='nova-atelier-pending-request';
   let key=sessionStorage.getItem(storageKey);
   if(!key){key=crypto.randomUUID();sessionStorage.setItem(storageKey,key);}
   const response=await fetch('/api/order-notification?atelierTrial=1',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idempotencyKey:key,customerName:'TEST ORDER — NOVA Atelier',phone:'TEST ONLY',address:'TEST ORDER · Do not deliver · ပို့ဆောင်ရန်မလိုပါ',product:{id:'NV-001'},size:'30ml',quantity:1,paymentMethod:'COD'})});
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
document.addEventListener('submit',e=>{if(e.target.id!=='checkout-form')return;e.preventDefault();if(!e.target.reportValidity())return;const fd=new FormData(e.target);$('#checkout-body').innerHTML='<div class="checkout-done"><p class="eyebrow">YOUR CHECKOUT PREVIEW</p><h3>Your selection is ready.</h3><p id="draft-detail"></p><p>No order was sent and no payment was made.</p><a class="button button-dark" href="https://novaonlineshop.vercel.app" target="_blank" rel="noopener">Continue at NOVA Online Shop</a><p class="fine-print">Your shopping bag is preserved here. Customer details are not saved.</p></div>';$('#checkout-dialog [data-close]').focus();$('#draft-detail').textContent=`${cart.reduce((s,x)=>s+x.qty,0)} item(s) · ${money(total())} before delivery · ${fd.get('payment')}`;});
$$('dialog').forEach(d=>{d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();});d.addEventListener('close',()=>{if(d.id==='checkout-dialog')$('#checkout-body').replaceChildren();});});
$('#year').textContent=new Date().getFullYear();renderProducts();updateCart();

if(trialMode)renderPDP('001');
