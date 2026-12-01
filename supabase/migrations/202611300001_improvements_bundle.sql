-- Melhorias NexoFab:
-- 1. Link permanente de proposta (public_token em proposal_shares evita 404 ao reabrir/copiar link)
-- 2. Recibo público com descritivo completo dos itens e observações do orçamento
-- 3. Exclusão de orçamento/pedido fechado com estorno automático dos recebimentos e remoção da OS vinculada

alter table public.proposal_shares
  add column if not exists public_token text;

create or replace function public.get_public_payment_receipt(p_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'receipt_id', receipt.id,
    'issued_at', receipt.issued_at,
    'amount', payment.amount,
    'payment_type', payment.payment_type,
    'payment_method', payment.payment_method,
    'received_on', payment.received_on,
    'notes', payment.notes,
    'quote_number', quote.number,
    'customer_name', quote.customer_name,
    'company', quote.company,
    'service', quote.service,
    'details', quote.details,
    'customer_document', customer.document,
    'items', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'description', item.description,
          'material', item.material,
          'width_mm', item.width_mm,
          'height_mm', item.height_mm,
          'quantity', item.quantity,
          'unit', item.unit,
          'total', coalesce(item.total, item.quantity * item.unit_price)
        )
        order by item.sort_order asc, item.created_at asc
      )
      from public.quote_items item
      where item.quote_id = quote.id
        and (item.option_group is null or coalesce(item.selected_by_customer, true) = true)
    ), '[]'::jsonb),
    'issuer', jsonb_build_object(
      'trade_name', organization.trade_name,
      'legal_name', organization.legal_name,
      'logo_url', organization.logo_url,
      'proposal_footer', organization.proposal_footer,
      'address_city', organization.address_city,
      'address_state', organization.address_state
    )
  )
  from public.payment_receipts receipt
  join public.quote_payments payment on payment.id = receipt.payment_id
  join public.quotes quote on quote.id = payment.quote_id
  join public.organizations organization on organization.id = quote.organization_id
  left join public.customers customer on customer.id = quote.customer_id
  where receipt.public_token = p_token and receipt.revoked_at is null
  limit 1;
$$;

revoke all on function public.get_public_payment_receipt(uuid) from public;
grant execute on function public.get_public_payment_receipt(uuid) to anon, authenticated;

create or replace function public.delete_quote_and_reverse_finance(p_quote_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_org_id uuid := public.current_organization_id();
  v_quote public.quotes%rowtype;
  v_reversed numeric(14,2) := 0;
begin
  if not public.has_management_role(array['admin', 'financeiro', 'comercial']) then
    raise exception 'Acesso não autorizado';
  end if;
  if v_org_id is null then
    raise exception 'Organização não identificada';
  end if;

  select * into v_quote
  from public.quotes
  where id = p_quote_id and organization_id = v_org_id
  for update;

  if not found then
    raise exception 'Orçamento não encontrado';
  end if;

  select coalesce(sum(amount), 0) into v_reversed
  from public.quote_payments
  where quote_id = p_quote_id and organization_id = v_org_id;

  delete from public.payment_receipts
  where payment_id in (
    select id from public.quote_payments where quote_id = p_quote_id and organization_id = v_org_id
  );

  delete from public.receivable_installments
  where quote_id = p_quote_id and organization_id = v_org_id;

  delete from public.quote_payments
  where quote_id = p_quote_id and organization_id = v_org_id;

  if to_regclass('public.quote_approval_versions') is not null then
    delete from public.quote_approval_versions where quote_id = p_quote_id;
  end if;

  delete from public.production_orders
  where quote_id = p_quote_id and organization_id = v_org_id;

  delete from public.quotes
  where id = p_quote_id and organization_id = v_org_id;

  return jsonb_build_object(
    'deleted', true,
    'quote_number', v_quote.number,
    'was_closed', v_quote.status = 'convertido',
    'reversed_amount', v_reversed
  );
end;
$$;

revoke all on function public.delete_quote_and_reverse_finance(uuid) from public;
grant execute on function public.delete_quote_and_reverse_finance(uuid) to authenticated;
