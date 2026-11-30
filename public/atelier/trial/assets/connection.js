// The same-origin staff shell refreshes the Supabase session and calls the role-checked API.
const api = (path, body) => window.parent.novaAtelierRequest(path, body);
const labels = {waiting:'Pending',confirmed:'Processing',packing:'Processing',delivery:'Shipped',cancelled:'Cancelled'};
async function trialOrders(){
 const {orders} = await api('/api/admin/orders');
 return orders.filter(row=>row.customer_name==='TEST ORDER — NOVA Atelier');
}
export async function readAdmin(){
 const orders=await trialOrders();
 const items=orders.map(row=>({
   id:row.order_number,cid:0,date:row.created_at.slice(0,10),status:labels[row.status],
   payment:row.payment_method,total:Number(row.total),
   items:row.nova_order_items.map(item=>({name:item.product_name,sku:item.product_id+'-'+parseInt(item.size,10),qty:item.quantity,price:item.unit_price})),
   history:(row.nova_order_status_history||[]).map(h=>({date:h.created_at.slice(0,10),status:labels[h.to_status]}))
 }));
 let products=[];
 const inventory=await api('/api/admin/inventory?view=bottles').catch(()=>null);
 const names=new Map(orders.flatMap(order=>order.nova_order_items.map(item=>[item.product_id,item.product_name])));
 products=(inventory?.variants||[]).map(variant=>{
   const size=parseInt(variant.size,10);
   return {id:variant.product_id+'-'+size,sku:variant.product_id+'-'+size,name:names.get(variant.product_id)||variant.product_id,size,stock:variant.quantity,price:size===10?15000:35000};
 });
 return {orders:items,products,customers:items.length?[{id:0,name:'TEST ORDER — NOVA Atelier',email:'—',city:'Preview',joined:items.at(-1).date}]:[]};
}
export async function markShipped(ids){
 const steps=['waiting','confirmed','packing','delivery'];
 for(const row of await trialOrders()){
   if(!ids.includes(row.order_number)||!steps.includes(row.status))continue;
   for(const status of steps.slice(steps.indexOf(row.status)+1))await api('/api/admin/orders',{action:'status',orderId:row.id,status,reason:'Atelier test order · do not deliver'});
 }
 return readAdmin();
}
