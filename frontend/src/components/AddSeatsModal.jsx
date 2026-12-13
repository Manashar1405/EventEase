import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import ModalDialog from "./ModalDialog";

export default function AddSeatsModal({ event, isOpen, onClose, onAddSeats }) {
  const [seatsInput, setSeatsInput] = useState("10");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSeatsInput("10");
      setError("");
      setIsSubmitting(false);
    }
  }, [isOpen, event?.id]);

  if (!event) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError("");

    const trimmed = String(seatsInput).trim();
    if (!/^\d+$/.test(trimmed) || Number(trimmed) < 1) {
      setError("Please enter a whole number of at least 1 seat.");
      return;
    }

    setIsSubmitting(true);
    try {
      await onAddSeats(event.id, Number(trimmed));
    } catch (err) {
      setError(err.message || "Unable to add seats.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title="Add Available Seats"
      titleId="add-seats-title"
      maxWidthClass="max-w-md"
    >
      <p className="mb-4 text-sm text-slate-600">
        Adding seats to <strong className="text-slate-900">{event.name}</strong> (currently{" "}
        {event.available_seats} available).
      </p>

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
        <div>
          <label htmlFor="add-seats-input" className="block text-sm font-medium text-slate-700 mb-1.5">
            Seats to add
          </label>
          <input
            id="add-seats-input"
            name="seats"
            type="number"
            min="1"
            step="1"
            value={seatsInput}
            onChange={(e) => {
              setSeatsInput(e.target.value);
              setError("");
            }}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="flex items-center justify-end gap-3">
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
            className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Adding..." : "Add Seats"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
