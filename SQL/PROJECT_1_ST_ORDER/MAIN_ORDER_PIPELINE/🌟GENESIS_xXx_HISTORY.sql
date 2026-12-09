drop view if exists public."🌟GENESIS_xXx_HISTORY";

create view public."🌟GENESIS_xXx_HISTORY"
with
  (security_invoker = true) as
select
  c.upsert_key,
  c.source_table,
  c.express_send_route,
  c.chat_link_key,
  c."threadId",
  c.order_date,
  c.order_time,
  c.order_time_display,
  c.page_id,
  c.page_name,
  c.order_number,
  c.order_number_display,
  c.cod_amount,
  c.expected_cod,
  c.customer_name,
  c.facebook_name,
  c.phone,
  c.extracted_phone,

  -- สินค้าแบนจากวิวกลางโดยตรง
  c.order_fibo_product,
  c.display_for_packer,
  c.manus_for_packer,
  c.final_order_qty,
  c.extracted_text_qty,
  c.qty_display_th,
  c.mapping_status,

  -- ที่อยู่แบนจากวิวกลางโดยตรง
  c.address_fibo_selected_clean,
  c.final_address_for_bill,
  c.address_display_packer,
  c.district,
  c.amphoe,
  c.province,
  c.zipcode,

  c.shipping_carrier,
  c.original,
  c.telegram_message,
  c.telegram_copy_text,
  c.customer_change_summary,
  c.customer_quantity_previous,
  c.customer_quantity_current,
  c.telegram_message_web,
  c.telegram_change_alert_web,
  c.telegram_change_alert,
  c.pre_save_change_group_key,
  c.customer_change_audit_group_key,
  c.delivery_status,
  c.sent_at,
  c.telegram_status,
  c.telegram_sent_at,
  c.audit_flags,
  c.category,
  c.stock_notice,
  c.risk_header_override_active,
  c.risk_header_override
from
  "🌌MULTIVERSE_xXx_NEXUS" c
where
  (
    c.telegram_sent_at is not null
    or upper(btrim(COALESCE(c.telegram_status, ''::text))) = any (
      array[
        '🔥SENT'::text,
        'DELIVERED'::text,
        'SENT_TO_TELEGRAM'::text
      ]
    )
    or upper(btrim(COALESCE(c.delivery_status, ''::text))) = any (
      array[
        '🔥SENT'::text,
        'DELIVERED'::text,
        'SENT_TO_TELEGRAM'::text
      ]
    )
  );
