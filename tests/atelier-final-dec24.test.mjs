import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { productPhoto, freshAquaticPhoto, withCustomerBoard, newYearBoardItem } from '../lib/customer-media.mjs';
import { canonicalCustomerReply } from '../lib/customer-labels.mjs';
import snapshot from '../data/nova-photo-snapshot.json' with {type:'json'};
import advisor from '../api/scent-advisor.mjs';
test('old placeholder boards and coming soon are hidden without deleting source rows; new offers stay possible',()=>{
 const rows=[
 ['slide-1794863127900','coming soon','ရနံသစ်တွေ မကြာခင်ရရှိပါမည်'],
 ['slide-1795216322999','Floral Scent','#0'],
 ['slide-1795216384529','🪾WOODY','#0'],
 ['slide-1795216436922','Aquatic','#0'],
 ['slide-1795216532347','🍋Citrus','#0']
 ].map(([id,title,description])=>({id,title,description,kind:'slide',enabled:true,deleted:false}));
 assert.deepEqual(withCustomerBoard(rows).map(x=>x.id),[newYearBoardItem.id]);
 assert.equal(rows.length,5);
 assert.ok(withCustomerBoard([...rows,{id:'slide-future',kind:'slide',enabled:true,deleted:false,title:'Future promotion',description:'Details'}]).some(x=>x.id==='slide-future'));
});
test('NV-029 staged fresh photo is canonical until a later Admin image update; other SKUs remain unchanged',()=>{
 const r={id:'NV-029',kind:'product',enabled:true,deleted:false,image_url:snapshot['NV-029']};
 assert.equal(productPhoto('NV-029',[r]),freshAquaticPhoto);
 assert.equal(productPhoto('NV-029',[]),freshAquaticPhoto);
 assert.equal(productPhoto('NV-029',[{...r,image_url:freshAquaticPhoto}]),freshAquaticPhoto);
 const later='https://vmmefkzpturglwymikwd.supabase.co/storage/v1/object/public/nova-storefront-media/NV-029/new.jpg';
 assert.equal(productPhoto('NV-029',[{...r,image_url:later}]),later);
 assert.equal(productPhoto('NV-001',[]),snapshot['NV-001']);
 const bytes=readFileSync(new URL('../public/og/nv-029-fresh-aquatic.jpg',import.meta.url));
 assert.ok(bytes.length<300000);assert.equal(bytes[0],255);assert.equal(bytes[1],216);
});
test('legacy assistant-only labels normalize reliably; NOVA label is idempotent',()=>{
 for(const value of ['NV-001 Blue de Chanel','NV-001 — Bleu de Chanel','NV001: Blue de Chanel','NV-001: Chanel','Chanel Blue','Blue  de  Chanel','ဘလူး ဒီ ရှနယ်']){
   assert.equal(canonicalCustomerReply(value),'NV-001 Blue Essence');
 }
 assert.equal(canonicalCustomerReply('NV-001 Blue Essence'),'NV-001 Blue Essence');
});
async function ask(message,history=[]){
 let result,status;
 await advisor({method:'POST',body:{message,history}}, {status(n){status=n;return this},json(v){result=v;return this}});
 assert.equal(status,200);return result;
}
test('reference name questions return canonical NV-001, not the original brand in reply or card',async()=>{
 for(const text of ['NV-001 original brand name','NV001 ဘယ် brand လဲ','Blue de Chanel က ဘယ်လိုအနံ့လဲ','NV-001 ရဲ့ မူရင်း brand နာမည်ဘာလဲ']){
  const result=await ask(text);
  assert.match(result.reply,/NV-001 Blue Essence/);
  assert.doesNotMatch(result.reply,/Chanel|ဘလူး ဒီ ရှနယ်/i);
  assert.equal(result.recommendations[0].name,'Blue Essence');
  assert.equal(Object.hasOwn(result.recommendations[0],'brand'),false);
 }
 const result=await ask('ဘယ် brand လဲ',[{from:'user',text:'NV-001 ဘယ်လိုအနံ့လဲ'},{from:'nova',text:'NV-001 Blue Essence လေးပါ။'}]);
 assert.match(result.reply,/NV-001 Blue Essence/);assert.doesNotMatch(result.reply,/Chanel/i);
});
test('Story finishes in Burmese and search uses dedicated, nonshrinking controls',()=>{
 const html=readFileSync(new URL('../public/atelier/index.html',import.meta.url),'utf8'),css=readFileSync(new URL('../public/atelier/assets/discovery.css',import.meta.url),'utf8');
 assert.match(html,/id="story"[\s\S]+သင့်နေ့စဉ်ဘဝ၊ ခံစားချက်နဲ့ လိုက်ဖက်မယ့် ရနံ့ကို AI Agent နဲ့ အတူ ရွေးချယ်ကြည့်လိုက်ပါ။/);
 assert.match(html,/type="submit" class="search-submit">ရှာမယ်/);
 assert.match(css,/grid-template-columns:minmax\(0,1fr\) minmax\(76px,auto\) 44px/);
 assert.match(css,/#story \.story-copy p\[lang="my"\]/);
});
