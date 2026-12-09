/** Shared helpers for the read-only Audience & Campaigns monitoring screens. */

const DISPLAY_TIMEZONE = "Pacific/Auckland";

export const errorMessage = (err, fallback) => {
  if (err?.response?.status === 403) return err.response.data?.message || "Platform admin access is required.";
  return err?.response?.data?.message || fallback;
};

/** Server LocalDateTime values are UTC without an offset ("2026-12-09T14:30:00"). */
export const parseServerDate = (value) => {
  if (!value) return null;
  const text = String(value);
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(text);
  const d = new Date(hasZone || !text.includes("T") ? text : `${text}Z`);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const formatDateTime = (value) => {
  const d = parseServerDate(value);
  return d
    ? d.toLocaleString("en-NZ", {
        timeZone: DISPLAY_TIMEZONE,
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "—";
};

export const formatDate = (value) => {
  const d = parseServerDate(value);
  return d ? d.toLocaleDateString("en-NZ", { timeZone: DISPLAY_TIMEZONE, day: "numeric", month: "short", year: "numeric" }) : "—";
};

export const formatBucket = (value, bucket) => {
  const d = parseServerDate(value);
  if (!d) return "";
  return bucket === "DAY"
    ? d.toLocaleDateString("en-NZ", { timeZone: DISPLAY_TIMEZONE, day: "numeric", month: "short" })
    : d.toLocaleString("en-NZ", { timeZone: DISPLAY_TIMEZONE, day: "numeric", month: "short", hour: "numeric" });
};

export const formatNumber = (value) => (value === null || value === undefined ? "—" : Number(value).toLocaleString("en-NZ"));

/** Rates arrive as fractions 0–1, or null when there is nothing to divide by. */
export const formatRate = (value) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "—";
  return `${Number((Number(value) * 100).toFixed(1))}%`;
};

/** Accepts either a page object ({ content, totalPages }) or a bare array. */
export const toPage = (data) => {
  if (Array.isArray(data)) return { content: data, page: 0, totalPages: 1, totalElements: data.length };
  return {
    content: Array.isArray(data?.content) ? data.content : [],
    page: data?.page ?? data?.number ?? 0,
    totalPages: data?.totalPages ?? 1,
    totalElements: data?.totalElements ?? 0,
  };
};

export const MARKETING_STATUS_LABEL = {
  NOT_ESTABLISHED: "Not established",
  SUBSCRIBED: "Subscribed",
  UNSUBSCRIBED: "Unsubscribed",
  SUPPRESSED: "Suppressed",
};

export const SOURCE_LABEL = {
  PURCHASE: "Purchase",
  COMPLIMENTARY: "Complimentary",
  MANUAL: "Added by organiser",
  IMPORT: "Import",
  CUSTOMER: "Customer's own choice",
};

export const CONSENT_SOURCE_LABEL = {
  CHECKOUT: "Ticked the box at checkout",
  IMPORT: "Import (organiser's records)",
  MANUAL: "Recorded by organiser",
  CUSTOMER: "Opted in from My Account",
};

export const BLOCK_REASON_LABEL = {
  ARCHIVED: "Archived",
  INVALID_EMAIL: "Invalid email",
  SUPPRESSED: "Suppressed (bounce or complaint)",
  UNSUBSCRIBED: "Unsubscribed",
  NO_CONSENT: "No consent and no paid purchase",
};

export const TAG_SOURCE_LABEL = {
  AUTO_PURCHASE: "auto",
  MANUAL: "manual",
  IMPORT: "import",
};

export const CAMPAIGN_STATUSES = ["DRAFT", "SCHEDULED", "QUEUED", "SENDING", "SENT", "BLOCKED", "FAILED", "CANCELLED"];

export const CAMPAIGN_STATUS_LABEL = {
  DRAFT: "Draft",
  SCHEDULED: "Scheduled",
  QUEUED: "Queued",
  SENDING: "Sending",
  SENT: "Sent",
  BLOCKED: "Blocked",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
};

export const IMPORT_STATUS_LABEL = {
  UPLOADED: "Uploaded",
  PREVIEWED: "Previewed",
  QUEUED: "Queued",
  PROCESSING: "Processing",
  COMPLETED: "Completed",
  COMPLETED_WITH_ERRORS: "Completed with errors",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
};

export const RECIPIENT_STATUS_LABEL = {
  SENT: "Sent",
  FAILED: "Failed",
  DELIVERED: "Delivered",
  BOUNCED: "Bounced",
  COMPLAINED: "Complained",
};

export const ELIGIBILITY_REASON_LABEL = {
  ACTIVE_EVENT: "Has a live event",
  RECENT_EVENT: "Event ended within the last month",
  NO_QUALIFYING_EVENT: "No live or recent event",
};

/** Tone used by the status chip: good | info | warn | bad | neutral. */
export const toneFor = (status) => {
  switch (status) {
    case "SENT":
    case "SUBSCRIBED":
    case "COMPLETED":
    case "DELIVERED":
    case "ON":
      return "good";
    case "SCHEDULED":
    case "QUEUED":
    case "SENDING":
    case "PROCESSING":
    case "PREVIEWED":
      return "info";
    case "COMPLETED_WITH_ERRORS":
    case "UNSUBSCRIBED":
    case "NOT_ESTABLISHED":
      return "warn";
    case "BLOCKED":
    case "FAILED":
    case "SUPPRESSED":
    case "BOUNCED":
    case "COMPLAINED":
      return "bad";
    default:
      return "neutral";
  }
};

/** "CONTACT_LOOKUP" → "Contact lookup"; text that is already a sentence is left alone. */
export const humanise = (value) => {
  if (!value) return "—";
  const text = String(value);
  if (!/^[A-Z0-9_]+$/.test(text)) return text;
  return text.toLowerCase().replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
};

const FIELD_LABEL = {
  TAG: "Tag",
  EVENT: "Event",
  TICKET_TYPE: "Ticket type",
  EVENT_CITY: "Event city",
  LOCATION: "Location",
  SOURCE: "Source",
  MARKETING_STATUS: "Marketing status",
  SENDABLE: "Sendable",
  DATE_ADDED: "Date added",
  LAST_PURCHASE: "Last purchase",
  ORDER_COUNT: "Orders",
};

const OPERATOR_LABEL = {
  HAS_ANY: "has any of",
  HAS_ALL: "has all of",
  HAS_NONE: "has none of",
  BOUGHT_ANY: "bought any of",
  BOUGHT_NONE: "bought none of",
  BOUGHT_IN: "bought in",
  CONTAINS: "contains",
  IS_ANY: "is any of",
  IS: "is",
  BEFORE: "before",
  AFTER: "after",
  WITHIN_DAYS: "within the last (days)",
  AT_LEAST: "at least",
};

/** Readable one-line version of a segment definition; tag ids are named when known. */
export const describeSegment = (definition, tagsById = {}) => {
  const conditions = definition?.conditions || [];
  if (conditions.length === 0) return "No conditions";
  const parts = conditions.map((c) => {
    let value = c.value;
    if (Array.isArray(value)) {
      value = value
        .map((v) => {
          if (c.field === "TAG") return tagsById[v]?.label || `tag #${v}`;
          if (c.field === "EVENT") return `event #${v}`;
          if (c.field === "TICKET_TYPE") return `ticket type #${v}`;
          if (c.field === "MARKETING_STATUS") return MARKETING_STATUS_LABEL[v] || v;
          if (c.field === "SOURCE") return SOURCE_LABEL[v] || v;
          return v;
        })
        .join(", ");
    } else if (typeof value === "boolean") {
      value = value ? "yes" : "no";
    }
    return `${FIELD_LABEL[c.field] || c.field} ${OPERATOR_LABEL[c.operator] || c.operator} ${value ?? ""}`.trim();
  });
  return parts.join(definition.match === "ANY" ? " OR " : " AND ");
};
