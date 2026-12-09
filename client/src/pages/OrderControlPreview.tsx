// ⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘
// IMPORTS · รายการเครื่องมือของห้องออเดอร์
// ⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import OrderEditWorkbench from "@/components/OrderEditWorkbench";
import {
  getActiveCamp,
  mapChatRowsToThreads,
  orderTimeSortKey,
  readBbAlertRoom,
  readBlackboxRoom,
  readCanonicalOrders,
  readParcelByTrackingNumber,
  readParcelMappingQueue,
  readTelegramDeliveryOrders,
} from "@/lib/canonical";
import { buildMetaInboxPageUrl, parseMetaChatLinkKey } from "@/lib/meta-inbox";
import { getOrderWarnings } from "@/lib/orderWarnings";
import { getOrderBusinessDayRange } from "@/lib/order-business-day";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Database,
  Download,
  ExternalLink,
  MessageCircle,
  Pencil,
  RefreshCw,
  Search,
  Send,
  ShoppingCart,
  WalletCards,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { CYBER_FRAME_EVENT, CYBER_FRAME_OPTIONS, readCyberFrame } from "@/lib/cyber-frame";
import "@/styles/cyber-frames.css";

type CanonicalOrderRow = Record<string, any> & {
  upsert_key: string;
  order_time_display: string;
};

// ⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘
// FORMATTERS · ฟังก์ชันแปลงค่าก่อนนำไปแสดงบนการ์ด
// money       = ยอด COD
// directText  = ช่องว่างให้แสดงเป็นขีด
// numeric     = ใช้รวมยอดเงิน
// ⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘
function normalizePhoneForSearch(value: unknown): string {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits.startsWith("66") && digits.length >= 9
    ? `0${digits.slice(2)}`
    : digits;
}

function money(value: unknown) {
  if (value === null || value === undefined || String(value).trim() === "")
    return "—";
  const amount = Number(value);
  return Number.isFinite(amount)
    ? `${amount.toLocaleString("th-TH")} บาท`
    : String(value);
}

function directText(value: unknown) {
  return value == null || value === "" ? "—" : String(value);
}

function numeric(value: unknown) {
  const amount = Number(String(value ?? "").replace(/,/g, ""));
  return Number.isFinite(amount) ? amount : 0;
}

function truthy(value: unknown) {
  return (
    value === true ||
    ["true", "t", "1", "yes", "พร้อมส่ง", "ส่งได้", "pass"].includes(
      String(value ?? "")
        .trim()
        .toLowerCase(),
    )
  );
}

function buildOrderCopyText(order: CanonicalOrderRow) {
  const orderNumber = directText(
    order.order_number_display || order.order_number,
  );
  const orderTimePretty = directText(order.order_time_display);
  const codForDisplay = numeric(order.cod_amount);
  const customer = directText(order.customer_name || order.facebook_name);
  const phone = directText(order.phone || order.extracted_phone);
  const finalAddress = directText(
    order.final_address_for_bill ||
      order.address_display_packer ||
      order.full_address ||
      order.addressclean,
  );
  const productInfo = {
    best: directText(
      order.telegram_product_display ||
        order.product_map_primary ||
        order.master_sku ||
        order.sku,
    ),
  };
  return [
    orderNumber,
    orderTimePretty,
    codForDisplay ? `${codForDisplay.toLocaleString("th-TH")} บาท` : "",
    customer,
    phone,
    finalAddress,
    productInfo.best,
  ]
    .filter(Boolean)
    .join("\n");
}

function csvCell(value: unknown) {
  return `"${String(value ?? "")
    .replace(/"/g, '""')
    .replace(/\r?\n/g, " ")}"`;
}

function exportOrdersCsv(rows: CanonicalOrderRow[]) {
  const columns = [
    "order_number",
    "order_time_display",
    "page_name",
    "customer_name",
    "phone",
    "final_address_for_bill",
    "telegram_product_display",
    "product_map_primary",
    "master_sku",
    "sku",
    "cod_amount",
    "delivery_status",
    "sent_at",
  ];
  const csv = [
    columns,
    ...rows.map((row) => columns.map((column) => row[column])),
  ]
    .map((line) => line.map(csvCell).join(","))
    .join("\n");
  const blob = new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `bb-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

// ⫘ BUSINESS DAY · “วันนี้” ของ BB ตัดรอบ 14:00 น. ตามเวลาไทย
// แหล่งเวลาเดียว: order_time_display ซึ่งเป็นเวลาก้อนออเดอร์จาก n8n
function isToday(row: CanonicalOrderRow) {
  const { startKey, endKey } = getOrderBusinessDayRange();
  const valueKey = orderTimeSortKey(row.order_time_display);
  return valueKey >= startKey && valueKey < endKey;
}

function isSent(row: CanonicalOrderRow) {
  return (
    String(row.delivery_status ?? "")
      .trim()
      .toUpperCase()
      .replace(/^🔥\s*/, "") === "SENT" &&
    Boolean(String(row.sent_at ?? "").trim())
  );
}

function telegramRowIsSent(row: Record<string, any>) {
  const statuses = [
    row.delivery_status,
    row.delivery_state,
    row.telegram_status,
  ].map((value) =>
    String(value ?? "")
      .trim()
      .toUpperCase()
      .replace(/^🔥\s*/, ""),
  );
  return (
    Boolean(String(row.sent_at ?? row.telegram_sent_at ?? "").trim()) ||
    statuses.some((status) =>
      ["SENT", "DELIVERED", "SENT_TO_TELEGRAM"].includes(status),
    ) ||
    ["true", "t", "1", "yes"].includes(
      String(row.telegram_sent ?? "")
        .trim()
        .toLowerCase(),
    )
  );
}

function telegramChatId(row: Record<string, any>) {
  const raw = row.telegram_body ?? row.telegramBody;
  let body = raw;
  if (typeof raw === "string") {
    try {
      body = JSON.parse(raw);
    } catch {
      body = null;
    }
  }
  return String(
    body?.chat_id ?? row.telegram_chat_id ?? row.chat_id ?? "",
  ).trim();
}

// สถานะส่งได้: แก้เงื่อนไขตรงนี้ได้ ถ้ากติกา n8n เปลี่ยน
function canSend(row: CanonicalOrderRow) {
  return (
    !isSent(row) &&
    (truthy(row.is_ready_to_pack) ||
      truthy(row.send_eligible) ||
      truthy(row.telegram_bill_send_eligible) ||
      String(row.cod_check_status ?? "").toUpperCase() === "PASS")
  );
}

// ⫘ TRACKING SEARCH · เลขพัสดุหลักค้นตรง ส่วนข้อความแต่งหล่อเป็นข้อมูลเสริม
function extractPureTrackingNumber(value: unknown) {
  const text = String(value ?? "")
    .toUpperCase()
    .replace(/[‐‑‒–—]/g, "-");
  return text.match(/\bTH[A-Z0-9]{8,20}\b/)?.[0] ?? "";
}

function splitTrackingInput(value: unknown) {
  const raw = String(value ?? "").trim();
  const pure = extractPureTrackingNumber(raw);
  return { raw, pure, isDecorated: Boolean(pure && raw !== pure) };
}

function pageIdFromRow(row: Record<string, any>) {
  const direct = String(row.page_id ?? "").trim();
  if (direct) return direct;
  const parsed = parseMetaChatLinkKey(row.chat_link_key);
  if (parsed) return parsed.pageId;
  const key = String(row.chat_link_key ?? "");
  return key.split(":", 1)[0].trim();
}

function businessInboxUrl(row: Record<string, any>) {
  return buildMetaInboxPageUrl(pageIdFromRow(row));
}

// ⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘
// MAIN ROOM · โครงหลักของหน้า Order Control
// แหล่งข้อมูล: readCanonicalOrders() → 🗝️HERMES_ARCHIVE
// ถ้าจะเปลี่ยนพื้นหลัง/ระยะห่าง/ขนาดหน้า ให้แก้ className ในส่วนนี้
// ⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘
export default function OrderControlPreview() {
  const [search, setSearch] = useState(
    () => new URLSearchParams(window.location.search).get("search") ?? "",
  );
  const [querySearch, setQuerySearch] = useState(search);
  const [fromDate, setFromDate] = useState("");
  const [untilDate, setUntilDate] = useState("");
  const [pageFilter, setPageFilter] = useState("ทั้งหมด");
  const [selectedKey, setSelectedKey] = useState("");
  const [clock, setClock] = useState(() => new Date());
  const [copied, setCopied] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState("");
  const [searchPanelOpen, setSearchPanelOpen] = useState(
    () => new URLSearchParams(window.location.search).get("universal") === "1",
  );
  const [trackingCopied, setTrackingCopied] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [cyberFrame, setCyberFrame] = useState(() => readCyberFrame() || "f03");
  const activeCyberFrame = CYBER_FRAME_OPTIONS.some((option) => option.id === cyberFrame)
    ? cyberFrame
    : "f03";
  const cyberFrameClass = `bb-cyber-frame-host cyber-frame-${activeCyberFrame}`;
  useEffect(() => {
    const timer = window.setTimeout(() => setQuerySearch(search), 250);
    return () => window.clearTimeout(timer);
  }, [search]);
  const trackingInput = splitTrackingInput(search);
  const trackingSearchReady = search.trim().length >= 3;
  const query = useQuery({
    queryKey: ["canonical-orders", querySearch, fromDate, untilDate],
    queryFn: () =>
      readCanonicalOrders(querySearch, fromDate || null, untilDate || null),
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
  const trackingQueueQuery = useQuery({
    queryKey: ["home-tracking-lookup", getActiveCamp()],
    queryFn: () => readParcelMappingQueue("all", 300),
    enabled: searchPanelOpen && trackingSearchReady,
    staleTime: 15_000,
  });
  const directParcelQuery = useQuery({
    queryKey: [
      "parcel-direct-tracking-lookup",
      getActiveCamp(),
      trackingInput.pure,
    ],
    queryFn: () => readParcelByTrackingNumber(trackingInput.pure),
    enabled: searchPanelOpen && Boolean(trackingInput.pure),
    staleTime: 15_000,
  });
  const chatThreadsQuery = trpc.chat.threads.useQuery(undefined, {
    enabled: searchPanelOpen && trackingSearchReady,
    staleTime: 60_000,
    select: mapChatRowsToThreads,
  });
  const telegramQueueQuery = useQuery({
    queryKey: [
      "order-control-telegram-queue",
      getActiveCamp(),
      querySearch.trim(),
    ],
    queryFn: () => readTelegramDeliveryOrders(querySearch, "queue"),
    enabled: searchPanelOpen && trackingSearchReady && querySearch === search,
    staleTime: 15_000,
  });
  const telegramSentQuery = useQuery({
    queryKey: [
      "order-control-telegram-sent",
      getActiveCamp(),
      querySearch.trim(),
    ],
    queryFn: () => readTelegramDeliveryOrders(querySearch, "sent"),
    enabled: searchPanelOpen && trackingSearchReady && querySearch === search,
    staleTime: 15_000,
  });
  const paradoxQuery = useQuery({
    queryKey: [
      "order-control-paradox-trace",
      getActiveCamp(),
      querySearch.trim(),
    ],
    queryFn: () => readBbAlertRoom(querySearch),
    enabled: searchPanelOpen && trackingSearchReady && querySearch === search,
    staleTime: 15_000,
  });
  const blackboxQuery = useQuery({
    queryKey: [
      "order-control-blackbox-trace",
      getActiveCamp(),
      querySearch.trim(),
    ],
    queryFn: () => readBlackboxRoom(querySearch),
    enabled: searchPanelOpen && trackingSearchReady && querySearch === search,
    staleTime: 15_000,
  });
  // ⫘ ORDER SORT · ใช้ CENTRAL ORDER CLOCK เรียงล่าสุดไว้บนสุดเสมอ
  const rawOrders = useMemo(
    () =>
      [...((query.data?.orders ?? []) as CanonicalOrderRow[])].sort(
        (a, b) =>
          orderTimeSortKey(b.order_time_display) -
          orderTimeSortKey(a.order_time_display),
      ),
    [query.data?.orders],
  );
  const pageNames = useMemo(
    () =>
      Array.from(
        new Set(
          rawOrders
            .map((row) => String(row.page_name ?? "").trim())
            .filter(Boolean),
        ),
      ).sort((a, b) => a.localeCompare(b, "th")),
    [rawOrders],
  );
  const orders = useMemo(
    () =>
      pageFilter === "ทั้งหมด"
        ? rawOrders
        : rawOrders.filter(
            (row) => String(row.page_name ?? "").trim() === pageFilter,
          ),
    [pageFilter, rawOrders],
  );
  const selectedOrder =
    orders.find((row) => row.upsert_key === selectedKey) ?? orders[0] ?? null;
  const orderWarningsByKey = useMemo(
    () => new Map(orders.map((row) => [row.upsert_key, getOrderWarnings(row)])),
    [orders],
  );
  const selectedOrderWarnings = selectedOrder
    ? (orderWarningsByKey.get(selectedOrder.upsert_key) ??
      getOrderWarnings(selectedOrder))
    : [];
  const orderWarningRows = Array.from(orderWarningsByKey.values()).filter(
    (warnings) => warnings.length > 0,
  );
  const blockedWarningCount = orderWarningRows.reduce(
    (count, warnings) =>
      count + warnings.filter((warning) => warning.severity === "BLOCK").length,
    0,
  );
  const reviewWarningCount = orderWarningRows.reduce(
    (count, warnings) =>
      count +
      warnings.filter((warning) => warning.severity === "REVIEW").length,
    0,
  );
  const warnedOrderCount = orderWarningRows.length;
  const trackingTerm = trackingInput.raw.toLowerCase();
  const phoneSearch = /^[+\d\s().-]+$/.test(search.trim())
    ? normalizePhoneForSearch(search)
    : "";
  const fallbackTrackingRows = (trackingQueueQuery.data ?? [])
    .filter((row: any) => {
      if (!trackingInput.raw) return false;
      const rowTracking = extractPureTrackingNumber(row.tracking_number);
      if (trackingInput.pure && rowTracking)
        return rowTracking === trackingInput.pure;
      const haystack = [
        row.tracking_number,
        row.recipient_name,
        row.matched_phone,
        row.order_number_display,
        row.order_number,
        row.page_name,
        row.chat_link_key,
      ]
        .map((value) =>
          String(value ?? "")
            .trim()
            .toLowerCase(),
        )
        .join(" ");
      const phoneMatch =
        phoneSearch.length >= 7 &&
        [row.matched_phone, row.phone_number, row.order_phone, row.phone].some(
          (value) => normalizePhoneForSearch(value).includes(phoneSearch),
        );
      return haystack.includes(trackingTerm) || phoneMatch;
    })
    .slice(0, 12);
  const trackingRows =
    trackingInput.pure && directParcelQuery.data?.length
      ? directParcelQuery.data
      : fallbackTrackingRows;
  const matchingChatThreads = (chatThreadsQuery.data ?? []).filter(
    (thread: any) => {
      if (!trackingTerm) return false;
      const haystack = [
        thread.chatLinkKey,
        thread.key,
        thread.customerPhone,
        thread.phone,
        thread.customerName,
        thread.customerId,
        thread.pageName,
        thread.preview,
        thread.order_number,
        thread.order_number_display,
        thread.latestOrderNumber,
        thread.upsert_key,
        thread.searchText,
        ...(thread.chatTimeline ?? []),
      ]
        .map((value) =>
          String(value ?? "")
            .trim()
            .toLowerCase(),
        )
        .join(" ");
      const phoneDigits = [thread.customerPhone, thread.phone]
        .map(normalizePhoneForSearch)
        .join(" ");
      return (
        haystack.includes(trackingTerm) ||
        (phoneSearch.length >= 7 && phoneDigits.includes(phoneSearch))
      );
    },
  );
  const telegramTraceRows = [
    ...(telegramSentQuery.data?.orders ?? []).map((row: any) => ({
      ...row,
      _traceRoom: "sent",
    })),
    ...(telegramQueueQuery.data?.orders ?? []).map((row: any) => ({
      ...row,
      _traceRoom: "queue",
    })),
  ].slice(0, 12);
  const isRefreshing =
    search !== querySearch ||
    query.isFetching ||
    trackingQueueQuery.isFetching ||
    directParcelQuery.isFetching ||
    chatThreadsQuery.isFetching ||
    telegramQueueQuery.isFetching ||
    telegramSentQuery.isFetching;
  const todayOrders = orders.filter(isToday);
  const sentOrders = orders.filter(isSent);
  const sendableOrders = orders.filter(canSend);
  const blockedOrders = orders.filter((row) => !isSent(row) && !canSend(row));
  const totalCod = orders.reduce(
    (sum, row) => sum + numeric(row.cod_amount),
    0,
  );
  useEffect(() => {
    const openSearch = () => setSearchPanelOpen(true);
    window.addEventListener("universal-search-open", openSearch);
    return () =>
      window.removeEventListener("universal-search-open", openSearch);
  }, []);
  useEffect(() => {
    const refreshFrame = () => setCyberFrame(readCyberFrame() || "f03");
    window.addEventListener(CYBER_FRAME_EVENT, refreshFrame);
    window.addEventListener("storage", refreshFrame);
    return () => {
      window.removeEventListener(CYBER_FRAME_EVENT, refreshFrame);
      window.removeEventListener("storage", refreshFrame);
    };
  }, []);
  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!selectedOrder) {
      setSelectedKey("");
      return;
    }
    if (
      selectedKey !== selectedOrder.upsert_key &&
      !orders.some((row) => row.upsert_key === selectedKey)
    ) {
      setSelectedKey(selectedOrder.upsert_key);
    }
  }, [orders, selectedKey, selectedOrder]);

  async function copySelectedOrder() {
    if (!selectedOrder) return;
    await navigator.clipboard.writeText(buildOrderCopyText(selectedOrder));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div className="bb-order-room" data-cyber-frame={activeCyberFrame}>
      <header className={`bb-order-hero bb-theme-panel ${cyberFrameClass}`}>
        <div className="bb-order-hero-copy">
          <p className="bb-eyebrow">
            <Database className="h-3.5 w-3.5" /> CENTRAL ORDER DESK · HERMES
            ARCHIVE
          </p>
          <h1>
            ORDER CONTROL <span>✦</span> BB STORE
          </h1>
          <p>เห็นต้นทาง สถานะ และเวลาจริงในจอเดียว โดยการ์ดอ่านจากธีมกลาง</p>
          <div className="bb-order-hero-meta">
            <span className="bb-live-pill">
              <i /> LIVE ORDER STREAM
            </span>
            <span>ไม่แตะข้อมูลต้นทาง</span>
            <Link href="/system-manual">
              คู่มือระบบ <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </div>
        <div className="bb-order-clock">
          <small>ORDER_TIME_DISPLAY · BANGKOK</small>
          <strong>
            {clock.toLocaleTimeString("th-TH", {
              timeZone: "Asia/Bangkok",
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })}
          </strong>
          <span>
            {clock.toLocaleDateString("th-TH", {
              timeZone: "Asia/Bangkok",
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </span>
        </div>
      </header>

      <section className={`bb-order-toolbar bb-theme-panel ${cyberFrameClass}`}>
        <div className="bb-order-toolbar-search" aria-hidden="true" />
        <div className="bb-order-toolbar-actions">
          <Button
            type="button"
            variant="outline"
            onClick={() => void query.refetch()}
            disabled={isRefreshing}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            รีเฟรช
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => exportOrdersCsv(orders)}
          >
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </div>
        <div className="bb-order-filters">
          <label>
            ตั้งแต่
            <input
              type="date"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
            />
          </label>
          <label>
            ถึง
            <input
              type="date"
              value={untilDate}
              onChange={(event) => setUntilDate(event.target.value)}
            />
          </label>
          <label>
            เพจ
            <select
              value={pageFilter}
              onChange={(event) => setPageFilter(event.target.value)}
            >
              <option value="ทั้งหมด">ทุกเพจ</option>
              {pageNames.map((page) => (
                <option key={page} value={page}>
                  {page}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setFromDate("");
              setUntilDate("");
              setPageFilter("ทั้งหมด");
            }}
          >
            ล้างตัวเลือก
          </button>
        </div>
      </section>

      <section className="bb-order-metrics">
        <ThemeMetric
          icon={ShoppingCart}
          label="ออเดอร์ทั้งหมด"
          value={orders.length}
        />
        <ThemeMetric
          icon={CalendarDays}
          label="ออเดอร์วันนี้"
          value={todayOrders.length}
        />
        <ThemeMetric
          icon={WalletCards}
          label="COD ทั้งหมด"
          value={money(totalCod)}
        />
        <ThemeMetric
          icon={CheckCircle2}
          label="สรุปยอด COD วันนี้"
          value={sentOrders.length}
        />
        <ThemeMetric icon={Send} label="ส่งแล้ว" value={sendableOrders.length} />
        <ThemeMetric
          icon={XCircle}
          label="รอตรวจสอบ"
          value={blockedOrders.length}
        />
      </section>

      <section
        className={`bb-order-alert bb-theme-panel ${cyberFrameClass} ${blockedWarningCount ? "is-danger" : warnedOrderCount ? "is-review" : "is-ok"}`}
      >
        <div>
          <b>ORDER SAFETY RADAR</b>
          <p>
            {warnedOrderCount
              ? `พบจุดเตือน ${warnedOrderCount} รายการ จาก ${orders.length} รายการ`
              : `ไม่พบจุดเตือนจากข้อมูลที่อ่านได้ · ${orders.length} รายการ`}
          </p>
        </div>
        <div className="bb-order-alert-tags">
          <span>งดส่ง {blockedWarningCount}</span>
          <span>ตรวจเพิ่ม {reviewWarningCount}</span>
          <span>อ่านอย่างเดียว</span>
        </div>
      </section>

      <div className="bb-order-workbench">
        <section className={`bb-theme-panel bb-order-list ${cyberFrameClass}`}>
          <div className="bb-section-heading">
            <div>
              <span className="bb-eyebrow">ORDER STREAM</span>
              <h2>รายการออเดอร์</h2>
            </div>
            <b>{orders.length} SIGNALS</b>
          </div>
          <div className="bb-order-list-scroll">
            {query.isLoading ? (
              <p className="bb-empty">กำลังอ่านข้อมูลจาก Supabase…</p>
            ) : null}
            {!query.isLoading && !orders.length ? (
              <p className="bb-empty">ไม่พบข้อมูล</p>
            ) : null}
            {orders.map((row, index) => {
              const warnings = orderWarningsByKey.get(row.upsert_key) ?? [];
              return (
                <button
                  type="button"
                  key={row.upsert_key}
                  onClick={() => setSelectedKey(row.upsert_key)}
                  className={`bb-order-item ${selectedOrder?.upsert_key === row.upsert_key ? "is-selected" : ""}`}
                >
                  <div className="bb-order-item-top">
                    <strong>{directText(row.order_number)}</strong>
                    <span className={isSent(row) ? "is-sent" : "is-pending"}>
                      {isSent(row) ? "SENT" : "รอส่ง"}
                    </span>
                  </div>
                  <div className="bb-order-item-name">
                    {directText(row.customer_name)}{" "}
                    <span
                      className="bb-order-phone-copy"
                      role="button"
                      tabIndex={0}
                      aria-label="คัดลอกเบอร์โทร"
                      onClick={(event) => {
                        event.stopPropagation();
                        const phone = String(row.phone ?? "").trim();
                        if (phone)
                          void navigator.clipboard.writeText(phone).then(() => {
                            setCopiedPhone(row.upsert_key);
                            window.setTimeout(() => setCopiedPhone(""), 1200);
                          });
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          event.stopPropagation();
                          const phone = String(row.phone ?? "").trim();
                          if (phone)
                            void navigator.clipboard
                              .writeText(phone)
                              .then(() => {
                                setCopiedPhone(row.upsert_key);
                                window.setTimeout(
                                  () => setCopiedPhone(""),
                                  1200,
                                );
                              });
                        }
                      }}
                    >
                      {directText(row.phone)}
                      {copiedPhone === row.upsert_key ? (
                        <Check className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3 w-3" aria-hidden="true" />
                      )}
                    </span>
                  </div>
                  <div className="bb-order-item-meta">
                    {directText(row.page_name)} ·{" "}
                    {directText(row.order_time_display)}
                  </div>
                  <div className="bb-order-item-cod">
                    {money(row.cod_amount)}
                  </div>
                  <p>
                    {directText(
                      row.final_address_for_bill ||
                        row.address_display_packer ||
                        row.full_address ||
                        row.addressclean,
                    )}
                  </p>
                  <em>
                    📦{" "}
                    {directText(
                      row.telegram_product_display ||
                        row.product_map_primary ||
                        row.master_sku ||
                        row.sku,
                    )}
                  </em>
                  {warnings.length ? (
                    <div className="bb-order-warning-list">
                      {warnings.slice(0, 2).map((warning) => (
                        <span key={warning.code}>
                          {warning.severity === "BLOCK" ? "งดส่ง" : "ตรวจ"} ·{" "}
                          {warning.message}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  {index === 0 ? (
                    <small className="bb-order-latest">LATEST</small>
                  ) : null}
                </button>
              );
            })}
          </div>
        </section>

        <section className={`bb-theme-panel bb-order-detail ${cyberFrameClass}`}>
          <div className="bb-section-heading">
            <div>
              <span className="bb-eyebrow">ORDER DECK · LIVE</span>
              <h2>ออเดอร์ที่เลือก</h2>
            </div>
            <b>AUTO VIEW · READ ONLY</b>
          </div>
          {!selectedOrder ? (
            <p className="bb-empty">เลือกออเดอร์เพื่อดูข้อมูล</p>
          ) : (
            <div className="bb-order-detail-body">
              <div className="bb-order-detail-title">
                <div>
                  <strong>{directText(selectedOrder.order_number)}</strong>
                  <p>
                    {directText(selectedOrder.customer_name)} ·{" "}
                    {directText(selectedOrder.page_name)}
                  </p>
                  <div className="bb-order-detail-phone">
                    <span>{directText(selectedOrder.phone)}</span>
                    <button
                      type="button"
                      title="คัดลอกเบอร์โทร"
                      aria-label="คัดลอกเบอร์โทร"
                      disabled={!String(selectedOrder.phone ?? "").trim()}
                      onClick={() => {
                        const phone = String(selectedOrder.phone ?? "").trim();
                        if (!phone) return;
                        void navigator.clipboard.writeText(phone).then(() => {
                          setCopiedPhone(selectedOrder.upsert_key);
                          window.setTimeout(() => setCopiedPhone(""), 1200);
                        });
                      }}
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <span>
                  <Clock3 className="h-3.5 w-3.5" />
                  {selectedOrder.order_time_display}
                </span>
              </div>
              <div className="bb-order-warning-box">
                <b>
                  {selectedOrderWarnings.length
                    ? "คำเตือนก่อนจัด/ส่ง"
                    : "ตรวจเบื้องต้น · ไม่พบคำเตือน"}
                </b>
                {selectedOrderWarnings.length ? (
                  <ul>
                    {selectedOrderWarnings.map((warning) => (
                      <li key={warning.code}>
                        {warning.severity === "BLOCK" ? "งดส่ง" : "ตรวจ"} ·{" "}
                        {warning.message}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>คำเตือนมาจาก n8n; หน้านี้แสดงผลอย่างเดียว</p>
                )}
              </div>
              <div className="bb-order-detail-grid">
                <ThemeInfo
                  label="ยอด COD"
                  value={money(selectedOrder.cod_amount)}
                />
                <ThemeInfo
                  label="สินค้าสำหรับจัด"
                  value={selectedOrder.telegram_product_display || selectedOrder.product_map_primary || selectedOrder.master_sku || selectedOrder.sku}
                />
                <ThemeInfo
                  label="ที่อยู่จากข้อมูลกลาง"
                  value={selectedOrder.final_address_for_bill}
                />
              </div>
              <div className="bb-order-source">
                <div>
                  <span>ก้อนออเดอร์แท้</span>
                  <small>selectedOrder.original · อ่านอย่างเดียว</small>
                </div>
                <pre>
                  {directText(selectedOrder.original) ||
                    "ไม่พบก้อนออเดอร์ต้นทางในรายการนี้"}
                </pre>
              </div>
              <details className="bb-order-collapsible">
                <summary>CHAT TIMELINE · ประวัติแชท</summary>
                <pre>
                  {directText(selectedOrder.chat_timeline) ||
                    "ไม่มีประวัติแชทในรายการนี้"}
                </pre>
              </details>
              <div className="bb-order-actions">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void copySelectedOrder()}
                >
                  {copied ? "คัดลอกแล้ว" : "คัดลอกข้อมูล"}
                </Button>
                <Link
                  href={`/order-history?search=${encodeURIComponent(selectedOrder.upsert_key)}`}
                >
                  <Button variant="outline">ประวัติ</Button>
                </Link>
                <Link
                  href={`/telegram-delivery?search=${encodeURIComponent(selectedOrder.upsert_key)}&room=${isSent(selectedOrder) ? "sent" : "queue"}`}
                >
                  <Button variant="outline">Telegram</Button>
                </Link>
                <Link
                  href={`/chats?search=${encodeURIComponent(selectedOrder.customer_name ?? selectedOrder.order_number ?? "")}`}
                >
                  <Button variant="outline">ห้องแชท</Button>
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditOpen(true)}
                >
                  แก้ไขออเดอร์
                </Button>
              </div>
            </div>
          )}
          {editOpen && selectedOrder ? (
            <OrderEditWorkbench
              row={selectedOrder}
              onClose={() => setEditOpen(false)}
              onSaved={() => {
                void query.refetch();
                setEditOpen(false);
              }}
            />
          ) : null}
        </section>
      </div>

      <Sheet open={searchPanelOpen} onOpenChange={setSearchPanelOpen}>
        <SheetContent side="right" className="bb-search-sheet">
          <SheetHeader>
            <SheetTitle>UNIVERSAL SEARCH · ORDER CONTROL</SheetTitle>
            <SheetDescription>
              ค้นด้วยเบอร์โทรหรือเลขออเดอร์ แล้วตรวจข้อมูลจาก HERMES · Chat ·
              Parcel · Telegram
            </SheetDescription>
          </SheetHeader>
          <div className="bb-search-sheet-body">
            <div className="bb-search-marquee bb-search-marquee-top" aria-hidden="true">
              <div className="bb-search-marquee-track">
                <span>DΛRKSIDE SYSTEM · ORDER SIGNAL · LIVE TRACE · </span>
                <span>DΛRKSIDE SYSTEM · ORDER SIGNAL · LIVE TRACE · </span>
                <span>DΛRKSIDE SYSTEM · ORDER SIGNAL · LIVE TRACE · </span>
                <span>DΛRKSIDE SYSTEM · ORDER SIGNAL · LIVE TRACE · </span>
              </div>
            </div>
            <div className="bb-order-search">
              <Search className="h-4 w-4" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="เบอร์โทร · ชื่อลูกค้า · เลขออเดอร์ · เลขพัสดุ"
              />
            </div>
            <div className="bb-search-marquee bb-search-marquee-bottom" aria-hidden="true">
              <div className="bb-search-marquee-track">
                <span>DΛRKSIDE SYSTEM · ORDER SIGNAL · LIVE TRACE · </span>
                <span>DΛRKSIDE SYSTEM · ORDER SIGNAL · LIVE TRACE · </span>
                <span>DΛRKSIDE SYSTEM · ORDER SIGNAL · LIVE TRACE · </span>
                <span>DΛRKSIDE SYSTEM · ORDER SIGNAL · LIVE TRACE · </span>
              </div>
            </div>
            <p className="bb-search-summary">
              {query.isFetching
                ? "กำลังค้นออเดอร์…"
                : `ออเดอร์ที่ตรง ${orders.length} รายการ`}{" "}
              · พัสดุ {trackingRows.length} · แชท {matchingChatThreads.length} ·
              Telegram {telegramTraceRows.length}
            </p>
            <div className="bb-search-route-grid">
              <SearchRouteCard label="01 · ORDER CONTROL · HERMES" count={query.data?.orders?.length ?? 0} detail="ออเดอร์ต้นทางหลัก" tone="cyan" />
              <SearchRouteCard label="02 · CHANGE HISTORY · PARADOX" count={paradoxQuery.data?.length ?? 0} detail="ประวัติการเปลี่ยนแปลง" tone="violet" />
              <SearchRouteCard label="03 · BLACKBOX · THANATOS" count={blackboxQuery.data?.length ?? 0} detail="audit และเหตุการณ์สำคัญ" tone="pink" />
              <SearchRouteCard label="04 · CHAT · MESSENGER" count={matchingChatThreads.length} detail="ห้องแชทที่จับคู่ได้" tone="lime" />
              <SearchRouteCard label="05 · PARCEL · TRACKING" count={trackingRows.length} detail="เลขพัสดุที่ค้นพบ" tone="blue" />
              <SearchRouteCard label="06 · TELEGRAM · PIONEER / GENESIS" count={telegramTraceRows.length} detail="คิวและประวัติส่งแล้ว" tone="amber" />
            </div>
            {trackingRows.slice(0, 12).map((row: any, index: number) => (
              <div
                className="bb-search-result"
                key={`${String(row.tracking_number)}:${index}`}
              >
                <strong>
                  {extractPureTrackingNumber(row.tracking_number) ||
                    String(row.tracking_number ?? "ไม่มีเลขพัสดุ")}
                </strong>
                <span>
                  {String(
                    row.recipient_name || row.customer_name || "ไม่ระบุชื่อ",
                  )}{" "}
                  · {String(row.page_name || "ไม่ระบุเพจ")}
                </span>
              </div>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
function ThemeInfo({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="bb-theme-info">
      <small>{label}</small>
      <p>{directText(value)}</p>
    </div>
  );
}

function SearchRouteCard({
  label,
  count,
  detail,
  tone,
}: {
  label: string;
  count: number;
  detail: string;
  tone: string;
}) {
  return (
    <article className={`bb-search-route-card is-${tone}`}>
      <div className="bb-search-route-card-head">
        <span>{label}</span>
        <b>{count} รายการ</b>
      </div>
      <strong>{count}</strong>
      <small>{detail}</small>
    </article>
  );
}

function ThemeMetric({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof ShoppingCart;
  label: string;
  value: string | number;
}) {
  return (
    <article className="bb-theme-metric">
      <span>
        <Icon className="h-4 w-4" />
      </span>
      <small>{label}</small>
      <strong>{value}</strong>
    </article>
  );
}
