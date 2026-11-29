import { useEffect, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';

export default function AtelierOrders({client}:{client:SupabaseClient}){
  const [ready,setReady]=useState(false);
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
  return ready?<iframe title="NOVA Atelier Admin" src="/atelier/dashboard/index.html?trial=1" style={{width:'100%',height:'100dvh',border:0}}/>:null;
}
