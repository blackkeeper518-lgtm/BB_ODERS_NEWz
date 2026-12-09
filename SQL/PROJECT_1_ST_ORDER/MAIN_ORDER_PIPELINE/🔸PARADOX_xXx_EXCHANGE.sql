drop view if exists public."🔸PARADOX_xXx_EXCHANGE";

create view public."🔸PARADOX_xXx_EXCHANGE"
with
  (security_invoker = true) as
select
  s.upsert_key,
  '🌀SINGULARITY_xXx_EXCHANGE'::text as source_table,
  s.express_send_route,
  s.chat_link_key,
  s."threadId",
  s.order_date,
  s.order_time,
  s.order_time_display,
  s.page_id,
  s.page_name,
  s.order_number,
  s.order_number_display,
  s.cod_amount,
  s.expected_cod,
  s.customer_name,
  s.facebook_name,
  s.phone,
  s.extracted_phone,

  -- สินค้าแบนชุดเดียวกับวิวกลาง
  s.order_fibo_product,
  s.display_for_packer,
  s.manus_for_packer,
  s.final_order_qty,
  s.extracted_text_qty,
  s.qty_display_th,
  s.mapping_status,

  -- ที่อยู่แบนชุดเดียวกับวิวกลาง
  s.address_fibo_selected_clean,
  s.final_address_for_bill,
  s.address_display_packer,
  s.district,
  s.amphoe,
  s.province,
  s.zipcode,

  s.shipping_carrier,
  s.original,
  s.telegram_message,
  s.telegram_copy_text,
  s.customer_change_summary,
  s.customer_quantity_previous,
  s.customer_quantity_current,
  s.telegram_message_web,
  s.telegram_change_alert_web,
  s.telegram_change_alert,
  s.pre_save_change_group_key,
  s.customer_change_audit_group_key,
  s.delivery_status,
  s.sent_at,
  s.telegram_status,
  s.telegram_sent_at,
  s.audit_flags,
  NULL::text as category,
  s.stock_notice,
  s.risk_header_override_active,
  s.risk_header_override
from
  "🌀SINGULARITY_xXx_EXCHANGE" s
where
  btrim(COALESCE(s.express_send_route, ''::text)) = '🟠'::text;
