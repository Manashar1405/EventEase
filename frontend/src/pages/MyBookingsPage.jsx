import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  MapPin,
  Ticket,
  XCircle,
} from "lucide-react";
import ConfirmDialog from "../components/ConfirmDialog";
import { cancelBooking, fetchMyBookings } from "../services/bookingsApi";
import {
  canCancelBooking,
  formatCurrency,
  formatDateTime,
  formatEventDate,
  formatEventTime,
} from "../utils/formatters";

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [bookingToCancel, setBookingToCancel] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const data = await fetchMyBookings();
      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Failed to load your bookings.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async () => {
    if (!bookingToCancel || isCancelling) return;
    setIsCancelling(true);
    setError("");
    setFeedback("");
    try {
      await cancelBooking(bookingToCancel.id);
      const eventName = bookingToCancel.event?.name || "booking";
      setBookingToCancel(null);
      setFeedback(`Cancelled booking for ${eventName}. Your seats have been released.`);
      await loadBookings();
    } catch (err) {
      setBookingToCancel(null);
      setError(err.message || "Unable to cancel booking.");
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-65px)] bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              My Bookings
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              View your confirmed tickets, past attendance, and cancellations.
            </p>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
          >
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            Browse Events
          </Link>
        </div>

        {feedback && (
          <div
            role="status"
            className="mt-6 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-6 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <section aria-label="Booking list" className="mt-8 space-y-4">
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2].map((item) => (
                <div
                  key={item}
                  className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
                />
              ))}
            </div>
          ) : bookings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <Ticket className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
              <h2 className="mt-3 text-lg font-semibold text-slate-900">
                No bookings yet
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Explore upcoming events and reserve your first tickets.
              </p>
              <Link
                to="/events"
                className="mt-4 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Explore Events
              </Link>
            </div>
          ) : (
            bookings.map((booking) => {
              const isConfirmed = booking.status === "confirmed";
              const cancellable = canCancelBooking(booking);

              return (
                <article
                  key={booking.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            isConfirmed
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 bg-slate-100 text-slate-600"
                          }`}
                        >
                          {isConfirmed ? (
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {isConfirmed ? "Confirmed" : "Cancelled"}
                        </span>
                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-medium text-indigo-700">
                          {booking.event?.event_code}
                        </span>
                        <span className="text-xs text-slate-500">
                          Booked {formatDateTime(booking.booked_at)}
                        </span>
                      </div>

                      <h2 className="text-lg font-bold text-slate-900">
                        {booking.event?.name}
                      </h2>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-indigo-500" aria-hidden="true" />
                          {booking.event?.venue}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="h-4 w-4 text-indigo-500" aria-hidden="true" />
                          {formatEventDate(booking.event?.event_datetime)} •{" "}
                          {formatEventTime(booking.event?.event_datetime)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-row items-center justify-between gap-4 border-t border-slate-100 pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                      <div className="text-left sm:text-right">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                          {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"}
                        </p>
                        <p className="text-xl font-bold text-slate-900">
                          {formatCurrency(booking.total_price)}
                        </p>
                      </div>

                      {cancellable && (
                        <button
                          type="button"
                          onClick={() => setBookingToCancel(booking)}
                          className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
                        >
                          Cancel Booking
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </div>

      <ConfirmDialog
        isOpen={Boolean(bookingToCancel)}
        onClose={() => setBookingToCancel(null)}
        onConfirm={handleConfirmCancel}
        title="Cancel Booking"
        message={
          bookingToCancel
            ? `Are you sure you want to cancel your ${bookingToCancel.tickets} ticket(s) for "${bookingToCancel.event?.name}"? Seats will be released immediately.`
            : ""
        }
        confirmLabel="Confirm Cancellation"
        cancelLabel="Keep Booking"
        isProcessing={isCancelling}
      />
    </main>
  );
}
