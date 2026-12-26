import test from 'node:test';
import assert from 'node:assert/strict';
import catalog from '../data/nova-catalog.json' with {type:'json'};
import {processOrderNotification,orderMessage} from '../lib/order-notification.mjs';
import {processAdminRequest} from '../lib/order-management.mjs';
const testEnv={VERCEL_ENV:'production',NOVA_ORDER_STORAGE_ENABLED:'true',NOVA_ATELIER_CHECKOUT_ENABLED:'true',NOVA_ATELIER_NEW_YEAR_GIFT_ENABLED:'true',SUPABASE_URL:'https://vmmefkzpturglwymikwd.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'test-key',TELEGRAM_BOT_TOKEN:'test-token',TELEGRAM_CHAT_ID:'test-chat',NOVA_ADMIN_EMAILS:'owner@example.test'};
const testBody={items:[{product:{id:'NV-001'},size:'10ml',quantity:2},{product:{id:'NV-016'},size:'30ml',quantity:1}],customerName:'Synthetic QA',phone:'TEST',address:'TEST ONLY',paymentMethod:'COD',idempotencyKey:'atelier-qa-123',expectedTotal:58500,expectedDiscount:10,promotion:true};
const req={method:'POST',url:'/api/order-notification?atelierCheckout=live',body:testBody};
const json=(x,status=200)=>new Response(JSON.stringify(x),{status});
test('production cart is gated, preview real customer requests fail closed',async()=>{
 for (const env of [{...testEnv,NOVA_ATELIER_CHECKOUT_ENABLED:'false'},{...testEnv,VERCEL_ENV:'preview'},{...testEnv,NOVA_ORDER_STORAGE_ENABLED:'false'}]){
  const data=await processOrderNotification(req,{catalogProducts:catalog,env,fetchImpl:async()=>assert.fail('no external calls')});
  assert.equal(data.status,403);
 }
});
test('cart checkout config reads current discount only after launch gate',async()=>{
 const configs=[];
 for(const env of [testEnv,{...testEnv,VERCEL_ENV:'preview',SUPABASE_URL:'https://oyltitzhofwwfelrpfet.supabase.co',NOVA_ATELIER_TRIAL_CHECKOUT_ENABLED:'true'},{...testEnv,NOVA_ATELIER_CHECKOUT_ENABLED:'false'}]){
 const r=await processOrderNotification({method:'GET',url:'/api/order-notification?atelierCheckout=config'},{catalogProducts:catalog,env,fetchImpl:async url=>{assert.match(url,/nova_discount_settings/);return json([{enabled:true,percent:10}])}});
 configs.push(r.body);
 }
 assert.deepEqual(configs,[{enabled:true,trial:false,promotion:true,discountPercent:10},{enabled:false,trial:true,promotion:true,discountPercent:10},{enabled:false,trial:false,promotion:false}]);
});
test('one production mixed basket makes one atomic RPC, 2ml x 4 gifts, one Telegram; retry returns same order',async()=>{
 let calls=0,notifies=0;
 const fetchImpl=async(url,{body})=>{
  const data=JSON.parse(body);
  if(url.endsWith('/rpc/create_atelier_customer_cart')){
   assert.equal(data.p_customer_name,'Synthetic QA');assert.equal(data.p_phone,'TEST');assert.equal(data.p_expected_total,58500);assert.equal(data.p_expected_discount,10);
   assert.deepEqual(data.p_items.map(x=>[x.product_id,x.size,x.quantity]),[['NV-001','10ml',2],['NV-016','30ml',1]]);
   assert.match(data.p_items[0].product_name,/2ml x 4 free total/);assert.equal(data.p_items[1].product_name,'White Tea Bliss');
   return json({order_id:'cart-id',order_number:'NOVA-CART',subtotal:65000,discount_percent:10,discount_amount:6500,total:58500,status:'waiting',duplicate:calls++>0});
  }
  assert.match(url,/api.telegram.org/);assert.match(data.text,/NOVA NEW ORDER/);assert.doesNotMatch(data.text,/NOVA TEST ORDER/);
  assert.match(data.text,/2ml x 4 free total/);assert.match(data.text,/NOVA-CART/);assert.match(data.text,/58,500 Ks/);notifies++;return json({ok:true});
 };
 const opts={catalogProducts:catalog,env:testEnv,fetchImpl};
 const a=await processOrderNotification(req,opts),b=await processOrderNotification(req,opts);
 assert.equal(a.status,201);assert.equal(a.body.orderNumber,'NOVA-CART');assert.equal(b.body.orderNumber,a.body.orderNumber);assert.equal(b.body.duplicate,true);assert.equal(notifies,1);
});
test('trial new RPC cannot accept real personal data or run on production',async()=>{
 const env={...testEnv,VERCEL_ENV:'preview',SUPABASE_URL:'https://oyltitzhofwwfelrpfet.supabase.co',NOVA_ATELIER_TRIAL_CHECKOUT_ENABLED:'true'};
 const trialReq={...req,url:'/api/order-notification?atelierCheckout=trial'};
 const r=await processOrderNotification(trialReq,{catalogProducts:catalog,env,fetchImpl:async(url,{body})=>{
 const d=JSON.parse(body);
 if(url.endsWith('/rpc/create_atelier_customer_cart')){assert.equal(d.p_customer_name,'TEST ORDER — NOVA Atelier');assert.equal(d.p_phone,'TEST ONLY');return json({order_id:'trial-id',order_number:'NOVA-TEST',subtotal:65000,discount_percent:10,discount_amount:6500,total:58500,status:'waiting',duplicate:false});}
 assert.match(d.text,/NOVA TEST ORDER/);assert.doesNotMatch(d.text,/Synthetic QA/);return json({ok:true});}});
 assert.equal(r.status,201);
 assert.equal((await processOrderNotification(trialReq,{catalogProducts:catalog,env:testEnv,fetchImpl:async()=>assert.fail()})).status,403);
});
test('incorrect totals, duplicate variants, or changed promotion cannot write orders',async()=>{
 const opts={catalogProducts:catalog,env:testEnv,fetchImpl:async()=>assert.fail('write blocked')};
 for(const body of [{...testBody,expectedTotal:1},{...testBody,items:[testBody.items[0],testBody.items[0]]},{...testBody,promotion:false}]) {
 const r=await processOrderNotification({...req,body},opts);assert.ok([400,409].includes(r.status));
 }
});
test('insufficient stock held by database returns conflict; no Telegram or false acknowledgement',async()=>{
 let calls=0;
 const r=await processOrderNotification(req,{catalogProducts:catalog,env:testEnv,fetchImpl:async(url)=>{calls++;assert.match(url,/create_atelier_customer_cart/);return json({message:'Stock cannot become negative'},400);}});
 assert.equal(r.status,409);assert.equal(calls,1);assert.equal(r.body.ok,undefined);
});
test('authorized admin uses cart-aware status RPC; legacy orders still delegate through original SQL',async()=>{
 const r=await processAdminRequest({method:'POST',headers:{authorization:'Bearer token'},body:{action:'status',orderId:'deadbeef-dead-4aaa-8aaa-deadbeef0000',status:'cancelled'}},{resource:'orders',env:testEnv,fetchImpl:async(url,{body}={})=>{
 if(url.endsWith('/auth/v1/user'))return json({id:'admin',email:'owner@example.test'});
 assert.match(url,/update_nova_order_status_with_cart_release/);assert.equal(JSON.parse(body).p_status,'cancelled');return json({status:'cancelled'});
 }});
 assert.equal(r.status,200);
});
