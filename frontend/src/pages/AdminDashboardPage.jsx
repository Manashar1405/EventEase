import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Plus,
  PlusCircle,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import AddSeatsModal from "../components/AddSeatsModal";
import ConfirmDialog from "../components/ConfirmDialog";
import EventFormModal from "../components/EventFormModal";
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  searchEvents,
  updateEvent,
} from "../services/eventsApi";
import { formatCurrency, formatDateTime } from "../utils/formatters";

export default function AdminDashboardPage() {
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [seatsTarget, setSeatsTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const data = await searchEvents();
      setEvents(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Failed to load events.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleSaveEvent = async (payload) => {
    setFeedback("");
    setError("");
    if (editingEvent) {
      await updateEvent(editingEvent.id, payload);
      setFeedback(`Updated event "${payload.name}".`);
    } else {
      await createEvent(payload);
      setFeedback(`Created event "${payload.name}".`);
    }
    setIsFormOpen(false);
    setEditingEvent(null);
    await loadEvents();
  };

  const handleAddSeats = async (eventId, seats) => {
    setFeedback("");
    setError("");
    const updated = await addEventSeats(eventId, seats);
    setSeatsTarget(null);
    setFeedback(
      `Added ${seats} seat(s) to "${updated.name || "event"}" (${updated.available_seats} total available).`
    );
    await loadEvents();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    setError("");
    setFeedback("");
    try {
      await deleteEvent(deleteTarget.id);
      const name = deleteTarget.name;
      setDeleteTarget(null);
      setFeedback(`Deleted event "${name}".`);
      await loadEvents();
    } catch (err) {
      setDeleteTarget(null);
      setError(err.message || "Unable to delete event.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-65px)] bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-700">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Administrator Console
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Event Management
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Create upcoming events, adjust pricing or schedules, and manage seat inventory.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingEvent(null);
              setIsFormOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-indigo-700 hover:to-purple-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Event
          </button>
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

        <section aria-label="Managed events" className="mt-8">
          {isLoading ? (
            <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ) : events.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="text-base font-semibold text-slate-900">No upcoming events</p>
              <p className="mt-1 text-sm text-slate-600">
                Use &ldquo;Create Event&rdquo; to publish your first listing.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <tr>
                      <th scope="col" className="px-5 py-3.5">Event</th>
                      <th scope="col" className="px-5 py-3.5">Category</th>
                      <th scope="col" className="px-5 py-3.5">Venue</th>
                      <th scope="col" className="px-5 py-3.5">Date &amp; Time</th>
                      <th scope="col" className="px-5 py-3.5">Price</th>
                      <th scope="col" className="px-5 py-3.5">Seats</th>
                      <th scope="col" className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {events.map((ev) => (
                      <tr key={ev.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <div className="font-semibold text-slate-900">{ev.name}</div>
                          <div className="font-mono text-xs text-indigo-600">{ev.event_code}</div>
                        </td>
                        <td className="px-5 py-4 text-slate-700">{ev.category}</td>
                        <td className="px-5 py-4 text-slate-700">{ev.venue}</td>
                        <td className="px-5 py-4 text-slate-600">
                          {formatDateTime(ev.event_datetime)}
                        </td>
                        <td className="px-5 py-4 font-semibold text-slate-900">
                          {formatCurrency(ev.ticket_price)}
                        </td>
                        <td className="px-5 py-4">
                          <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                            {ev.available_seats}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              aria-label={`Add seats for ${ev.name}`}
                              onClick={() => setSeatsTarget(ev)}
                              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                            >
                              <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              Add Seats
                            </button>
                            <button
                              type="button"
                              aria-label={`Edit ${ev.name}`}
                              onClick={() => {
                                setEditingEvent(ev);
                                setIsFormOpen(true);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                              Edit
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${ev.name}`}
                              onClick={() => setDeleteTarget(ev)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>

      <EventFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingEvent(null);
        }}
        onSubmit={handleSaveEvent}
        initialEvent={editingEvent}
      />

      <AddSeatsModal
        event={seatsTarget}
        isOpen={Boolean(seatsTarget)}
        onClose={() => setSeatsTarget(null)}
        onAddSeats={handleAddSeats}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Event"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}" (${deleteTarget.event_code})? Events with existing bookings cannot be deleted.`
            : ""
        }
        confirmLabel="Confirm Delete"
        cancelLabel="Cancel"
        isProcessing={isDeleting}
      />
    </main>
  );
}
