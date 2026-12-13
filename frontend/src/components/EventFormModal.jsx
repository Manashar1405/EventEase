import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import ModalDialog from "./ModalDialog";
import { localInputToUtcIso, toLocalDateTimeInput } from "../utils/formatters";

const CATEGORIES = ["Music", "Technology", "Comedy", "Workshop", "Sports", "Theater"];

export default function EventFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialEvent = null,
}) {
  const isEditing = Boolean(initialEvent);

  const [eventCode, setEventCode] = useState("");
  const [name, setName] = useState("");
  const [venue, setVenue] = useState("");
  const [category, setCategory] = useState("Music");
  const [eventDatetime, setEventDatetime] = useState("");
  const [ticketPrice, setTicketPrice] = useState("");
  const [availableSeats, setAvailableSeats] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialEvent) {
      setEventCode(initialEvent.event_code || "");
      setName(initialEvent.name || "");
      setVenue(initialEvent.venue || "");
      setCategory(initialEvent.category || "Music");
      setEventDatetime(toLocalDateTimeInput(initialEvent.event_datetime));
      setTicketPrice(String(initialEvent.ticket_price ?? ""));
      setAvailableSeats(String(initialEvent.available_seats ?? ""));
    } else {
      setEventCode("");
      setName("");
      setVenue("");
      setCategory("Music");
      setEventDatetime("");
      setTicketPrice("");
      setAvailableSeats("");
    }
    setError("");
    setIsSubmitting(false);
  }, [isOpen, initialEvent]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError("");

    if (!eventCode.trim() || !name.trim() || !venue.trim() || !category.trim()) {
      setError("Event code, name, venue, and category are required.");
      return;
    }

    const utcIso = localInputToUtcIso(eventDatetime);
    if (!utcIso || new Date(utcIso).getTime() <= Date.now()) {
      setError("Event date and time must be in the future.");
      return;
    }

    const parsedPrice = Number(ticketPrice);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError("Ticket price must be greater than zero.");
      return;
    }

    const seatsTrimmed = String(availableSeats).trim();
    if (!/^\d+$/.test(seatsTrimmed)) {
      setError("Available seats must be a non-negative whole number.");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        event_code: eventCode.trim(),
        name: name.trim(),
        venue: venue.trim(),
        category: category.trim(),
        event_datetime: utcIso,
        ticket_price: Number(parsedPrice.toFixed(2)),
        available_seats: Number(seatsTrimmed),
      });
    } catch (err) {
      setError(err.message || "Failed to save event.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? "Edit Event" : "Create New Event"}
      titleId="event-form-title"
      maxWidthClass="max-w-xl"
    >
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="event-code" className="block text-sm font-medium text-slate-700 mb-1">
              Event code
            </label>
            <input
              id="event-code"
              name="event_code"
              type="text"
              required
              value={eventCode}
              onChange={(e) => setEventCode(e.target.value)}
              placeholder="EVT-2027-01"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label htmlFor="event-category" className="block text-sm font-medium text-slate-700 mb-1">
              Category
            </label>
            <select
              id="event-category"
              name="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="event-name" className="block text-sm font-medium text-slate-700 mb-1">
            Event name
          </label>
          <input
            id="event-name"
            name="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Spring Indie Festival"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div>
          <label htmlFor="event-venue" className="block text-sm font-medium text-slate-700 mb-1">
            Venue
          </label>
          <input
            id="event-venue"
            name="venue"
            type="text"
            required
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="City Convention Arena"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-1">
            <label htmlFor="event-datetime" className="block text-sm font-medium text-slate-700 mb-1">
              Date &amp; time
            </label>
            <input
              id="event-datetime"
              name="event_datetime"
              type="datetime-local"
              required
              value={eventDatetime}
              onChange={(e) => setEventDatetime(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label htmlFor="event-price" className="block text-sm font-medium text-slate-700 mb-1">
              Ticket price ($)
            </label>
            <input
              id="event-price"
              name="ticket_price"
              type="number"
              min="0.01"
              step="0.01"
              required
              value={ticketPrice}
              onChange={(e) => setTicketPrice(e.target.value)}
              placeholder="49.99"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label htmlFor="event-seats" className="block text-sm font-medium text-slate-700 mb-1">
              Available seats
            </label>
            <input
              id="event-seats"
              name="available_seats"
              type="number"
              min="0"
              step="1"
              required
              value={availableSeats}
              onChange={(e) => setAvailableSeats(e.target.value)}
              placeholder="100"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:from-indigo-700 hover:to-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Saving..." : isEditing ? "Save Changes" : "Create Event"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
