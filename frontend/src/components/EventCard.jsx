import { CalendarDays, Clock, MapPin, Ticket } from "lucide-react";
import { getCategoryVisuals } from "../utils/categoryStyles";
import {
  canBookEvent,
  formatCurrency,
  formatEventDate,
  formatEventTime,
  isEventPast,
} from "../utils/formatters";

export default function EventCard({ event, onBook }) {
  const { icon: CategoryIcon, badgeClass, headerGradient } = getCategoryVisuals(
    event.category
  );
  const past = isEventPast(event.event_datetime);
  const soldOut = Number(event.available_seats) <= 0;
  const bookable = canBookEvent(event);

  let seatStatusText = `${event.available_seats} seats available`;
  let seatBadgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (past) {
    seatStatusText = "Event ended";
    seatBadgeClass = "bg-slate-100 text-slate-600 border-slate-200";
  } else if (soldOut) {
    seatStatusText = "Sold Out";
    seatBadgeClass = "bg-rose-50 text-rose-700 border-rose-200";
  } else if (event.available_seats <= 10) {
    seatStatusText = `Only ${event.available_seats} left`;
    seatBadgeClass = "bg-amber-50 text-amber-800 border-amber-200";
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md">
      <div className={`relative bg-gradient-to-r ${headerGradient} px-5 py-4 text-white`}>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold backdrop-blur-sm">
            <CategoryIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {event.category}
          </span>
          <span className="rounded-md bg-black/20 px-2 py-0.5 font-mono text-xs text-white/95">
            {event.event_code}
          </span>
        </div>
        <h3 className="mt-3 text-lg font-bold leading-snug tracking-tight">
          {event.name}
        </h3>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <dl className="space-y-2.5 text-sm text-slate-600">
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" aria-hidden="true" />
            <dd className="font-medium text-slate-800">{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2.5">
            <CalendarDays className="h-4 w-4 shrink-0 text-indigo-500" aria-hidden="true" />
            <dd>{formatEventDate(event.event_datetime)}</dd>
          </div>
          <div className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 shrink-0 text-indigo-500" aria-hidden="true" />
            <dd>{formatEventTime(event.event_datetime)}</dd>
          </div>
        </dl>

        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Ticket Price
              </p>
              <p className="text-xl font-bold text-slate-900">
                {formatCurrency(event.ticket_price)}
              </p>
            </div>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${seatBadgeClass}`}
            >
              {seatStatusText}
            </span>
          </div>

          <button
            type="button"
            disabled={!bookable}
            onClick={() => onBook(event)}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
              bookable
                ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-sm hover:from-indigo-700 hover:to-purple-700"
                : "cursor-not-allowed bg-slate-100 text-slate-400"
            }`}
          >
            <Ticket className="h-4 w-4" aria-hidden="true" />
            {past ? "Event Ended" : soldOut ? "Sold Out" : "Book Tickets"}
          </button>
        </div>
      </div>
    </article>
  );
}
