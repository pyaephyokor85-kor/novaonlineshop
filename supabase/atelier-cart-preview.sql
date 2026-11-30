-- Apply to NOVA Preview after order-management-preview.sql and manual-stock-daily.sql.
begin;
alter table public.nova_order_items drop constraint if exists nova_order_items_order_id_key;
create unique index if not exists nova_order_variant_idx on public.nova_order_items(order_id,product_id,size);

create or replace function public.create_atelier_trial_cart(p_key text, p_items jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare
  ord public.nova_orders%rowtype;
  line record;
  items jsonb;
  previous jsonb;
  duplicate boolean;
  sub bigint;
  rate numeric := 0;
  reduction bigint;
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9_-]{8,128}$' then raise exception 'Invalid order key'; end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 64 then raise exception 'Invalid cart'; end if;
  select jsonb_agg(to_jsonb(i) order by product_id,size),
         sum(quantity * case size when '10ml' then 15000 when '30ml' then 35000 end)
    into items,sub from jsonb_to_recordset(p_items) as i(product_id text,product_name text,size text,quantity int);
  perform pg_advisory_xact_lock(hashtextextended('cart:' || p_key,0));
  select * into ord from public.nova_orders where idempotency_key='cart:' || p_key;
  duplicate := found;
  if duplicate then
    select jsonb_agg(jsonb_build_object('product_id',product_id,'product_name',product_name,'size',size,'quantity',quantity) order by product_id,size)
      into previous from public.nova_order_items where order_id=ord.id;
    if previous is distinct from items then raise exception 'Order key belongs to a different cart'; end if;
  else
    select case when enabled then percent else 0 end into rate from public.nova_discount_settings where singleton;
    rate := coalesce(rate,0);
    reduction := round(sub * rate / 100);
    insert into public.nova_orders(order_number,idempotency_key,customer_name,phone,address,subtotal,discount_percent,discount_amount,total)
      values('NOVA-' || to_char(timezone('Asia/Yangon',now()),'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),
        'cart:' || p_key,'TEST ORDER — NOVA Atelier','TEST ONLY','TEST ORDER · Do not deliver · ပို့ဆောင်ရန်မလိုပါ',sub,rate,reduction,sub-reduction)
      returning * into ord;
    for line in select *,case size when '10ml' then 15000 when '30ml' then 35000 end as price
      from jsonb_to_recordset(items) as i(product_id text,product_name text,size text,quantity int) order by product_id,size loop
      insert into public.nova_order_items(order_id,product_id,product_name,size,unit_price,quantity,line_total)
        values(ord.id,line.product_id,line.product_name,line.size,line.price,line.quantity,line.price*line.quantity);
      perform public.adjust_nova_stock(line.product_id,line.size,-line.quantity,'Atelier preview checkout',ord.order_number,
        ord.id::text || '/' || line.product_id || '/' || line.size,'atelier-trial');
    end loop;
    insert into public.nova_order_status_history(order_id,to_status,actor_email,reason) values(ord.id,'waiting','atelier-trial','Test COD order received');
  end if;
  return jsonb_build_object('order_id',ord.id,'order_number',ord.order_number,'status',ord.status,'subtotal',ord.subtotal,
    'discount_percent',ord.discount_percent,'discount_amount',ord.discount_amount,'total',ord.total,'duplicate',duplicate);
end; $$;
revoke all on function public.create_atelier_trial_cart(text,jsonb) from public,anon,authenticated;
grant execute on function public.create_atelier_trial_cart(text,jsonb) to service_role;
commit;
