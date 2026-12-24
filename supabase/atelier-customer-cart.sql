-- REVIEW the actual NOVA schema first. Apply and test against the isolated NOVA Preview.
-- This is additive except for relaxing the single-item uniqueness constraint: no customer rows are deleted.
begin;
create unique index if not exists nova_order_variant_idx on public.nova_order_items(order_id,product_id,size);
alter table public.nova_order_items drop constraint if exists nova_order_items_order_id_key;

-- The only caller is the trusted server with the service role; anonymous/authenticated clients
-- have no execution privileges and never receive the service key.
create or replace function public.create_atelier_customer_cart(
  p_key text,p_customer_name text,p_phone text,p_address text,p_items jsonb,
  p_expected_total bigint,p_expected_discount numeric
) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare
  ord public.nova_orders%rowtype;
  line record; items jsonb; previous jsonb; duplicate boolean;
  sub bigint; rate numeric:=0; reduction bigint;
  req_key text := 'atelier:' || coalesce(p_key,'');
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9_-]{8,128}$' then raise exception 'Invalid cart key'; end if;
  if coalesce(length(btrim(p_customer_name)),0) not between 1 and 200
      or coalesce(length(btrim(p_phone)),0) not between 1 and 80
      or coalesce(length(btrim(p_address)),0) not between 1 and 500 then raise exception 'Invalid contact details'; end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 64 then raise exception 'Invalid cart'; end if;
  if exists(select 1 from jsonb_to_recordset(p_items) as i(product_id text,product_name text,size text,quantity int)
    where product_id is null or product_id !~ '^NV-(00[1-9]|0[12][0-9]|03[0-2])$'
       or coalesce(length(btrim(product_name)),0) not between 1 and 200 or size is null or size not in ('10ml','30ml')
       or quantity is null or quantity not between 1 and 20) then raise exception 'Invalid cart line'; end if;
  if exists(select 1 from jsonb_to_recordset(p_items) as i(product_id text,size text) group by product_id,size having count(*)>1) then raise exception 'Duplicate cart variant'; end if;
  select jsonb_agg(to_jsonb(i) order by product_id,size),
         sum(quantity * case size when '10ml' then 15000 when '30ml' then 35000 end)
    into items,sub from jsonb_to_recordset(p_items) as i(product_id text,product_name text,size text,quantity int);
  perform pg_advisory_xact_lock(hashtextextended(req_key,0));
  select * into ord from public.nova_orders where idempotency_key=req_key;
  duplicate:=found;
  if duplicate then
    select jsonb_agg(jsonb_build_object('product_id',product_id,'product_name',product_name,'size',size,'quantity',quantity) order by product_id,size)
      into previous from public.nova_order_items where order_id=ord.id;
    if previous is distinct from items or ord.customer_name <> btrim(p_customer_name) or ord.phone <> btrim(p_phone) or ord.address <> btrim(p_address) then
      raise exception 'Order key belongs to a different cart';
    end if;
  else
    select case when enabled then percent else 0 end into rate from public.nova_discount_settings where singleton for share;
    rate:=coalesce(rate,0); reduction:=round(sub*rate/100);
    if p_expected_total is distinct from sub-reduction or p_expected_discount is distinct from rate then raise exception 'Cart price changed; please review the updated total'; end if;
    insert into public.nova_orders(order_number,idempotency_key,customer_name,phone,address,payment_method,subtotal,discount_percent,discount_amount,total)
      values('NOVA-'||to_char(timezone('Asia/Yangon',now()),'YYMMDD')||'-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),
      req_key,btrim(p_customer_name),btrim(p_phone),btrim(p_address),'COD',sub,rate,reduction,sub-reduction) returning * into ord;
    -- All variants are processed in a stable order. Any insufficient stock rolls back the entire transaction,
    -- including inserted order, all items and prior adjustments. Never create a partial basket.
    for line in select *,case size when '10ml' then 15000 when '30ml' then 35000 end as price
      from jsonb_to_recordset(items) as i(product_id text,product_name text,size text,quantity int) order by product_id,size loop
      insert into public.nova_order_items(order_id,product_id,product_name,size,unit_price,quantity,line_total)
        values(ord.id,line.product_id,line.product_name,line.size,line.price,line.quantity,line.price*line.quantity);
      perform public.adjust_nova_stock(line.product_id,line.size,-line.quantity,'Atelier cart reservation',ord.order_number,
        ord.id::text||'/reserve/'||line.product_id||'/'||line.size,'atelier-checkout');
    end loop;
    insert into public.nova_order_status_history(order_id,to_status,actor_email,reason)
      values(ord.id,'waiting','atelier-checkout','COD customer cart received');
  end if;
  return jsonb_build_object('order_id',ord.id,'order_number',ord.order_number,'status',ord.status,'subtotal',ord.subtotal,
     'discount_percent',ord.discount_percent,'discount_amount',ord.discount_amount,'total',ord.total,'duplicate',duplicate);
end; $$;

-- Keep every existing Admin transition; only restore stock for carts actually reserved by the new checkout.
create or replace function public.update_nova_order_status_with_cart_release(
  p_order_id uuid,p_status text,p_actor_email text,p_reason text default null
) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare old_order public.nova_orders%rowtype; result jsonb; movement record;
begin
  select * into old_order from public.nova_orders where id=p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if old_order.status='cancelled' and p_status='cancelled' then
    return jsonb_build_object('id',old_order.id,'order_number',old_order.order_number,'status',old_order.status,'updated_at',old_order.updated_at);
  end if;
  result:=public.update_nova_order_status(p_order_id,p_status,p_actor_email,p_reason);
  if p_status='cancelled' and old_order.idempotency_key like 'atelier:%' then
    for movement in select product_id,size,delta from public.nova_stock_movements
      where order_number=old_order.order_number and actor_email='atelier-checkout' and delta<0
      order by product_id,size loop
      perform public.adjust_nova_stock(movement.product_id,movement.size,-movement.delta,'Atelier cancelled cart release',old_order.order_number,
        old_order.id::text||'/release/'||movement.product_id||'/'||movement.size,'atelier-checkout');
    end loop;
  end if;
  return result;
end; $$;
revoke all on function public.create_atelier_customer_cart(text,text,text,text,jsonb,bigint,numeric) from public,anon,authenticated;
revoke all on function public.update_nova_order_status_with_cart_release(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.create_atelier_customer_cart(text,text,text,text,jsonb,bigint,numeric) to service_role;
grant execute on function public.update_nova_order_status_with_cart_release(uuid,text,text,text) to service_role;
notify pgrst,'reload schema';
commit;
