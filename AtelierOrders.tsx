import { useEffect, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';

import OrderSlip from './OrderSlip';
import {buildReceiptHtml,buildAddressLabelHtml} from './lib/print-templates.mjs';

type PrintOrder = {id:string; order_number:string; customer_name:string};

export default function AtelierOrders({client}:{client:SupabaseClient}){
  const [ready,setReady]=useState(false);
  const [panel,setPanel]=useState(false);
  const [orders,setOrders]=useState<PrintOrder[]>([]);
  const [selected,setSelected]=useState('');
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(false);
  const [thermal,setThermal]=useState(false);
  const order=orders.find(o=>o.id===selected);
  useEffect(()=>{
    if(!panel)return;
    let active=true;
    setLoading(true);setError('');setOrders([]);
    (async()=>{
      const {data}=await client.auth.getSession();
      const res=await fetch('/api/admin/orders',{headers:{Authorization:'Bearer '+(data.session?.access_token||'')},cache:'no-store'});
      const result=await res.json();
      if(!res.ok)throw Error(result.error||'Unable to load orders');
      const rows:PrintOrder[]=result.orders.filter((row:PrintOrder)=>row.customer_name==='TEST ORDER — NOVA Atelier');
      if(active){setOrders(rows);setSelected(rows.length===1?rows[0].id:'');}
    })().catch(e=>{if(active)setError(e.message)}).finally(()=>{if(active)setLoading(false)});
    return ()=>{active=false};
  },[panel,client]);
  function print(label:boolean){
    if(!order)return;
    const windowRef=window.open('','_blank','width=620,height=800');
    if(!windowRef){setError('Print preview ဖွင့်ရန် ဒီ site အတွက် pop-up ကို ခွင့်ပြုပေးပါ။');return;}
    windowRef.opener=null;
    windowRef.document.open();
    windowRef.document.write(label?buildAddressLabelHtml(order,80):buildReceiptHtml(order,80));
    windowRef.document.close();
  }
  useEffect(()=>{
    const host=window as Window & {novaAtelierRequest?: (path:string,body?:object)=>Promise<unknown>};
    host.novaAtelierRequest=async(path,body)=>{
      if(!['/api/admin/orders','/api/admin/inventory?view=bottles'].includes(path))throw Error('Unsupported request');
      const {data}=await client.auth.getSession();
      if(!data.session)throw Error('Please sign in again.');
      const response=await fetch(path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,cache:'no-store'});
      const result=await response.json();
      if(!response.ok)throw Error(result.error||'Unable to load orders.');
      return result;
    };
    setReady(true);
    return ()=>{delete host.novaAtelierRequest;};
  },[client]);
  return ready?<div style={{display:'flex',flexDirection:'column',height:'100dvh',fontFamily:'system-ui,sans-serif',color:'#2c3e50'}}>
    <section style={{padding:'8px 16px',background:'#faf9f6',borderBottom:'1px solid #ddd'}}>
      <button aria-expanded={panel} onClick={()=>setPanel(!panel)}>Print order · ဘောင်ချာ / Deli Sticker</button>
      {panel&&<div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap',paddingTop:8}}>
        <label>Order ID <select value={selected} onChange={e=>setSelected(e.target.value)} disabled={loading}><option value="">{loading?'Loading…':'အော်ဒါရွေးပါ'}</option>{orders.map(row=><option key={row.id} value={row.id}>{row.order_number}</option>)}</select></label>
        <button disabled={!order} onClick={()=>print(false)}>ဘောင်ချာ</button>
        <button disabled={!order} onClick={()=>print(true)}>Deli Sticker</button>
        <button disabled={!order} onClick={()=>setThermal(true)}>Thermal · PDF / PNG</button>
        {error&&<span role="alert">{error}</span>}
        {!error&&!loading&&!orders.length&&<span>စမ်းသပ်အော်ဒါ မရှိသေးပါ။</span>}
      </div>}
    </section>
    <iframe title="NOVA Atelier Admin" src="/atelier/dashboard/index.html?trial=1" style={{width:'100%',flex:1,minHeight:0,border:0}}/>
    {thermal&&order&&<OrderSlip order={order} close={()=>setThermal(false)}/>}
  </div>:null;
}
