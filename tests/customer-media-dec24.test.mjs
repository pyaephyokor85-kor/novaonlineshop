import test from 'node:test';
import assert from 'node:assert/strict';
import snapshot from '../data/nova-photo-snapshot.json' with { type: 'json' };
import config from '../vercel.json' with { type: 'json' };
import { approvedPhotoURL, customerMedia, missingPhoto, newYearBoardItem, productPhoto, productionMediaURL } from '../lib/customer-media.mjs';
import advisor from '../api/scent-advisor.mjs';
const allCodes=Array.from({length:32},(_,i)=>'NV-'+String(i+1).padStart(3,'0'));
const mockResponse=(media)=>({ok:true,json:async()=>({media})});
test('all 32 approved SKU photo URLs are exact, distinct and not legacy bundled jpgs',()=>{
 assert.deepEqual(Object.keys(snapshot),allCodes);
 assert.equal(new Set(Object.values(snapshot)).size,32);
 for(const id of allCodes)assert.equal(approvedPhotoURL(id,snapshot[id]),snapshot[id]);
 assert.equal(approvedPhotoURL('NV-001',snapshot['NV-005']),null);
 assert.equal(approvedPhotoURL('NV-001','https://wrong.example/NV-001/photo.jpg'),null);
 assert.equal(productPhoto('NV-001',[]),snapshot['NV-001']);
 assert.equal(productPhoto('NV-001',[{id:'NV-001',kind:'product',enabled:false,deleted:true,image_url:snapshot['NV-001']}]),missingPhoto);
});
test('preview read-through uses public production media without any database writes or credentials',async()=>{
 const calls=[];
 const fresh='https://vmmefkzpturglwymikwd.supabase.co/storage/v1/object/public/nova-storefront-media/NV-001/new-photo.jpg';
 const fetchImpl=async (url,opts)=>{calls.push({url,opts});return mockResponse([{id:'NV-001',kind:'product',enabled:true,deleted:false,image_url:fresh},{id:'slide-live',kind:'slide',enabled:true,deleted:false,title:'Approved slide',description:'text'}]);};
 const result=await customerMedia({env:{VERCEL_ENV:'preview'},fetchImpl,now:123});
 assert.equal(calls.length,1);assert.equal(calls[0].url,productionMediaURL);assert.deepEqual(calls[0].opts.headers,{Accept:'application/json'});assert.equal(calls[0].opts.method,undefined);
 assert.equal(result.body.media.filter(x=>x.kind==='product').length,32);assert.equal(productPhoto('NV-001',result.body.media),fresh);
 assert.equal(result.body.media.filter(x=>x.id===newYearBoardItem.id).length,1);
 assert.ok(result.body.media.some(x=>x.id==='slide-live'));
});
test('media outage uses current approved photo snapshot and visible New Year offer',async()=>{
 const result=await customerMedia({env:{VERCEL_ENV:'preview'},fetchImpl:async()=>{throw Error('network')},now:123});
 assert.equal(result.status,200);assert.equal(result.body.media.filter(r=>r.kind==='product').length,32);
 assert.equal(productPhoto('NV-021',result.body.media),snapshot['NV-021']);
 assert.match(result.body.media.find(x=>x.id===newYearBoardItem.id).description,/10ml.+2ml နှစ်ပုလင်း/);
});
test('all 32 OG image routes hit the same live resolver ahead of stale static paths',()=>{
 const route=config.routes.find(r=>r.dest==='/api/storefront-media?view=product-image&code=$1');
 assert.ok(route);assert.ok(config.routes.indexOf(route)<config.routes.findIndex(r=>r.handle==='filesystem'));
 for(const id of allCodes) assert.equal(new RegExp(route.src).exec('/og/scent/'+id+'.jpg')?.[1],id);
 assert.equal(new RegExp(route.src).test('/og/scent/NV-999.jpg'),false);
});
async function ask(message) {
 let value,status;
 await advisor({method:'POST',body:{message}}, {status(n){status=n;return this;},json(v){value=v;return this;}});
 assert.equal(status,200);return value;
}
test('NV-001 and reference aliases answer only the NOVA code/name, with no private brand keys',async()=>{
 for(const msg of ['NV-001 ဘယ်လိုအနံ့လဲ','Blue de Chanel ဘယ်လိုအနံ့လဲ','Bleu de Chanel ဘယ်လိုအနံ့လဲ']){
  const data=await ask(msg);
  assert.match(data.reply,/NV-001 Blue Essence/);
  assert.doesNotMatch(data.reply,/Chanel/i);
  assert.deepEqual(data.recommendations.map(x=>[x.id,x.name]),[['NV-001','Blue Essence']]);
  assert.equal(Object.hasOwn(data.recommendations[0],'brand'),false);
  assert.equal(Object.hasOwn(data.recommendations[0],'originalReference'),false);
 }
});
test('model attempted external brand output is discarded and canonical response survives', async t=>{
 const prior=process.env.NOVA_AI_AGENT;process.env.NOVA_AI_AGENT='test-key';
 t.after(()=>{if(prior===undefined)delete process.env.NOVA_AI_AGENT;else process.env.NOVA_AI_AGENT=prior;});
 t.mock.method(globalThis,'fetch',async (_url,options)=>{
  const payload=JSON.parse(options.body);
  assert.doesNotMatch(payload.messages[0].content,/"originalReference":|"brand":/);
  return {ok:true,status:200,json:async()=>({choices:[{message:{content:JSON.stringify({reply:'NV-001 Blue de Chanel is fresh.',recommendationIds:['NV-001']})}}]})};
 });
 const answer=await ask('Recommend a fresh perfume.');
 assert.doesNotMatch(answer.reply,/Chanel/i);
 assert.equal(answer.recommendations.length,1);
 assert.ok(answer.reply.includes(answer.recommendations[0].id+' '+answer.recommendations[0].name));
});
