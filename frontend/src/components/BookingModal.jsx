import { useEffect, useState } from "react";
import { AlertCircle, Minus, Plus, Ticket } from "lucide-react";
import ModalDialog from "./ModalDialog";
import { bookEventTickets } from "../services/bookingsApi";
import {
  calculateTotalPrice,
  formatCurrency,
  formatDateTime,
} from "../utils/formatters";

export default function BookingModal({ event, isOpen, onClose, onBooked }) {
  const [quantityInput, setQuantityInput] = useState("1");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setQuantityInput("1");
      setError("");
      setIsSubmitting(false);
    }
  }, [isOpen, event?.id]);

  if (!event) return null;

  const parsedQty = Number(quantityInput);
  const isValidInt = Number.isInteger(parsedQty) && parsedQty >= 1;
  const displayTotal = isValidInt
    ? calculateTotalPrice(event.ticket_price, parsedQty)
    : 0;

  const handleStep = (delta) => {
    const base = Number.isInteger(parsedQty) && parsedQty >= 1 ? parsedQty : 1;
    const next = Math.min(Math.max(1, base + delta), Math.max(1, event.available_seats));
    setQuantityInput(String(next));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError("");

    const trimmed = String(quantityInput).trim();
    if (!/^\d+$/.test(trimmed)) {
      setError("Ticket quantity must be a whole number of at least 1.");
      return;
    }

    const qty = Number(trimmed);
    if (!Number.isInteger(qty) || qty < 1) {
      setError("Please select at least 1 ticket.");
      return;
    }

    if (qty > event.available_seats) {
      setError(`Only ${event.available_seats} seats available for this event.`);
      return;
    }

    setIsSubmitting(true);
    try {
      const booking = await bookEventTickets(event.id, qty);
      onBooked?.(booking);
    } catch (err) {
      setError(err.message || "Could not complete your booking. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title="Confirm Ticket Booking"
      titleId="booking-modal-title"
    >
      <div className="mb-5 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
          {event.category} • {event.event_code}
        </p>
        <h3 className="mt-1 text-base font-bold text-slate-900">{event.name}</h3>
        <p className="mt-1 text-sm text-slate-600">
          {event.venue} • {formatDateTime(event.event_datetime)}
        </p>
        <div className="mt-3 flex items-center justify-between text-sm">
          <span className="text-slate-600">
            Price per ticket:{" "}
            <strong className="text-slate-900">{formatCurrency(event.ticket_price)}</strong>
          </span>
          <span className="font-medium text-emerald-700">
            {event.available_seats} seats available
          </span>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div>
          <label
            htmlFor="booking-ticket-quantity"
            className="block text-sm font-medium text-slate-700 mb-2"
          >
            Ticket quantity
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              aria-label="Decrease tickets"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              id="booking-ticket-quantity"
              name="tickets"
              type="number"
              min={1}
              max={event.available_seats}
              step={1}
              value={quantityInput}
              onChange={(e) => {
                setQuantityInput(e.target.value);
                setError("");
              }}
              className="w-24 rounded-xl border border-slate-300 py-2 text-center text-base font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <button
              type="button"
              onClick={() => handleStep(1)}
              aria-label="Increase tickets"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
          <span className="text-sm font-medium text-slate-600">Total price</span>
          <span className="text-xl font-bold text-indigo-700">
            {formatCurrency(displayTotal)}
          </span>
        </div>

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-indigo-700 hover:to-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Ticket className="h-4 w-4" aria-hidden="true" />
            {isSubmitting ? "Booking..." : "Confirm Booking"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
