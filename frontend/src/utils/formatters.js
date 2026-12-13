export function formatCurrency(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) {
    return "$0.00";
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function calculateTotalPrice(ticketPrice, tickets) {
  const priceCents = Math.round(Number(ticketPrice) * 100);
  return (priceCents * Number(tickets)) / 100;
}

export function isEventPast(isoDatetime) {
  if (!isoDatetime) return true;
  const parsed = new Date(isoDatetime);
  if (Number.isNaN(parsed.getTime())) return true;
  return parsed.getTime() <= Date.now();
}

export function canBookEvent(event) {
  if (!event) return false;
  return Number(event.available_seats) > 0 && !isEventPast(event.event_datetime);
}

export function canCancelBooking(booking) {
  if (!booking) return false;
  if (booking.status !== "confirmed") return false;
  return !isEventPast(booking.event?.event_datetime);
}

export function formatEventDate(isoDatetime) {
  const date = new Date(isoDatetime);
  if (Number.isNaN(date.getTime())) return "Invalid date";
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatEventTime(isoDatetime) {
  const date = new Date(isoDatetime);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(date);
}

export function formatDateTime(isoDatetime) {
  const date = new Date(isoDatetime);
  if (Number.isNaN(date.getTime())) return "Invalid date";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function toLocalDateTimeInput(isoDatetime) {
  if (!isoDatetime) return "";
  const date = new Date(isoDatetime);
  if (Number.isNaN(date.getTime())) return "";
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function localInputToUtcIso(localDatetimeValue) {
  if (!localDatetimeValue) return "";
  const parsed = new Date(localDatetimeValue);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString();
}
