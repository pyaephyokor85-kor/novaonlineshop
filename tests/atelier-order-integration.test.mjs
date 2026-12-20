import assert from 'node:assert/strict';
import test from 'node:test';
import catalog from '../data/nova-catalog.json' with { type: 'json' };
import { processOrderNotification } from '../lib/order-notification.mjs';

const body={items:[{product:{id:'NV-001'},size:'10ml',quantity:1},{product:{id:'NV-016'},size:'30ml',quantity:1}],paymentMethod:'COD',idempotencyKey:'ATELIER_test_de20'};
const env={VERCEL_ENV:'preview',NOVA_ORDER_STORAGE_ENABLED:'true',EXPO_PUBLIC_NOVA_PREVIEW_SUPABASE_URL:'https://preview-only.example.test',NOVA_PREVIEW_SUPABASE_SERVICE_ROLE_KEY:'dummy',TELEGRAM_BOT_TOKEN:'dummy',TELEGRAM_CHAT_ID:'dummy'};
const req={method:'POST',url:'/api/order-notification?atelierTrial=1',body};
const json=(result)=>new Response(JSON.stringify(result),{status:200});
test('Atelier mixed-size Preview order and retry share an ID and notify Telegram only once',async()=>{
  let writes=0,notify=0,firstId;const keys=new Set();
  const fetchImpl=async (url,{body})=>{
    const data=JSON.parse(body);
    if (url===env.EXPO_PUBLIC_NOVA_PREVIEW_SUPABASE_URL+'/rest/v1/rpc/create_atelier_trial_cart'){
      assert.deepEqual(data,{p_key:'ATELIER_test_de20',p_items:[{product_id:'NV-001',product_name:'Blue Essence',size:'10ml',quantity:1},{product_id:'NV-016',product_name:'White Tea Bliss',size:'30ml',quantity:1}]});
      const duplicate=keys.has(data.p_key);
      if(!duplicate){writes++;keys.add(data.p_key);}
      return json({order_id:'qa-id',order_number:'NOVA-QA',subtotal:50000,total:50000,discount_percent:0,discount_amount:0,status:'waiting',duplicate});
    }
    assert.ok(url.startsWith('https://api.telegram.org/'));
    assert.match(data.text,/NOVA TEST ORDER/);
    assert.match(data.text,/NOVA-QA/);
    assert.match(data.text,/NV-001 Blue Essence/);
    assert.match(data.text,/NV-016 White Tea Bliss/);
    assert.match(data.text,/50,000 Ks/);
    notify++;
    return json({ok:true});
  };
  const opts={catalogProducts:catalog,env,fetchImpl};
  const first=await processOrderNotification(req,opts);
  const second=await processOrderNotification(req,opts);
  assert.equal(first.status,201);
  assert.equal(first.body.total,50000);
  assert.equal(first.body.notificationSent,true);
  firstId=first.body.orderId;
  assert.equal(firstId,second.body.orderId);
  assert.equal(second.body.duplicate,true);
  assert.equal(writes,1);
  assert.equal(notify,1);
});
test('Atelier rejects non-preview checkout and does not fall through to real orders',async()=>{
  const options={catalogProducts:catalog,env:{...env,VERCEL_ENV:'production'},fetchImpl:async()=>assert.fail('Unexpected external call')};
  assert.equal((await processOrderNotification(req,options)).status,403);
  assert.equal((await processOrderNotification({...req,url:'/api/order-notification'},options)).status,403);
  assert.equal((await processOrderNotification({...req,body:{...body,items:undefined}},options)).status,403);
});
