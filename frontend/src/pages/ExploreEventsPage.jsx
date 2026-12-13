import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarRange,
  CheckCircle2,
  FilterX,
  Search,
  Sparkles,
} from "lucide-react";
import BookingModal from "../components/BookingModal";
import EventCard from "../components/EventCard";
import { fetchUpcomingEvents, searchEvents } from "../services/eventsApi";
import { formatCurrency } from "../utils/formatters";

const INITIAL_FILTERS = {
  name: "",
  venue: "",
  category: "",
  start_date: "",
  end_date: "",
  min_price: "",
  max_price: "",
};

const CATEGORIES = ["Music", "Technology", "Comedy", "Workshop", "Sports", "Theater"];

export default function ExploreEventsPage() {
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [hasActiveFilters, setHasActiveFilters] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [feedback, setFeedback] = useState("");

  const loadEvents = useCallback(async (activeFilters, useSearch) => {
    setIsLoading(true);
    setError("");
    try {
      const data = useSearch
        ? await searchEvents(activeFilters)
        : await fetchUpcomingEvents();
      setEvents(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Failed to load upcoming events.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents(INITIAL_FILTERS, false);
  }, [loadEvents]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    setFeedback("");

    if (
      filters.min_price !== "" &&
      filters.max_price !== "" &&
      Number(filters.min_price) > Number(filters.max_price)
    ) {
      setError("Minimum price cannot exceed maximum price.");
      return;
    }

    if (
      filters.start_date &&
      filters.end_date &&
      filters.start_date > filters.end_date
    ) {
      setError("Start date cannot be after end date.");
      return;
    }

    const anySet = Object.values(filters).some((v) => String(v).trim() !== "");
    setHasActiveFilters(anySet);
    await loadEvents(filters, anySet);
  };

  const handleClearFilters = async () => {
    setFilters(INITIAL_FILTERS);
    setHasActiveFilters(false);
    setFeedback("");
    await loadEvents(INITIAL_FILTERS, false);
  };

  const handleBooked = async (booking) => {
    const eventName = selectedEvent?.name || "event";
    setSelectedEvent(null);
    setFeedback(
      `Booked ${booking.tickets} ticket(s) for ${eventName} (${formatCurrency(
        booking.total_price
      )}).`
    );
    await loadEvents(filters, hasActiveFilters);
  };

  return (
    <main className="min-h-[calc(100vh-65px)] bg-slate-50 pb-14">
      <section className="relative overflow-hidden border-b border-indigo-100 bg-gradient-to-br from-indigo-700 via-indigo-600 to-purple-700 px-4 py-12 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Live Experiences &amp; Instant Seat Confirmation
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
            Discover &amp; Book Upcoming Events
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-indigo-100 sm:text-base">
            Browse concerts, tech summits, workshops, and live shows. Filter by venue, category,
            date, or budget and reserve your seats in seconds.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <section
          role="search"
          aria-label="Filter events"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <form onSubmit={handleSearchSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="filter-name" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                  Event name
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="filter-name"
                    name="name"
                    type="search"
                    value={filters.name}
                    onChange={(e) => handleFilterChange("name", e.target.value)}
                    placeholder="Search events..."
                    className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="filter-venue" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                  Venue
                </label>
                <input
                  id="filter-venue"
                  name="venue"
                  type="text"
                  value={filters.venue}
                  onChange={(e) => handleFilterChange("venue", e.target.value)}
                  placeholder="City or venue..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label htmlFor="filter-category" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                  Category
                </label>
                <select
                  id="filter-category"
                  name="category"
                  value={filters.category}
                  onChange={(e) => handleFilterChange("category", e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="">All categories</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="filter-min-price" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                    Min ($)
                  </label>
                  <input
                    id="filter-min-price"
                    name="min_price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={filters.min_price}
                    onChange={(e) => handleFilterChange("min_price", e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label htmlFor="filter-max-price" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                    Max ($)
                  </label>
                  <input
                    id="filter-max-price"
                    name="max_price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={filters.max_price}
                    onChange={(e) => handleFilterChange("max_price", e.target.value)}
                    placeholder="500"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:max-w-md flex-1">
                <div>
                  <label htmlFor="filter-start-date" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                    From date
                  </label>
                  <input
                    id="filter-start-date"
                    name="start_date"
                    type="date"
                    value={filters.start_date}
                    onChange={(e) => handleFilterChange("start_date", e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label htmlFor="filter-end-date" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                    To date
                  </label>
                  <input
                    id="filter-end-date"
                    name="end_date"
                    type="date"
                    value={filters.end_date}
                    onChange={(e) => handleFilterChange("end_date", e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <FilterX className="h-4 w-4" aria-hidden="true" />
                  Clear filters
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
                >
                  <CalendarRange className="h-4 w-4" aria-hidden="true" />
                  Apply filters
                </button>
              </div>
            </div>
          </form>
        </section>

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

        <section aria-label="Upcoming events" className="mt-8">
          {isLoading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
                >
                  <div className="h-6 w-24 rounded bg-slate-200" />
                  <div className="mt-4 h-7 w-3/4 rounded bg-slate-200" />
                  <div className="mt-6 space-y-3">
                    <div className="h-4 w-2/3 rounded bg-slate-100" />
                    <div className="h-4 w-1/2 rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : events.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <CalendarRange className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
              <h2 className="mt-3 text-lg font-semibold text-slate-900">
                No matching events found
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {hasActiveFilters
                  ? "Try broadening or clearing your filters to view all upcoming events."
                  : "There are currently no upcoming events scheduled."}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {events.map((eventItem) => (
                <EventCard
                  key={eventItem.id}
                  event={eventItem}
                  onBook={(ev) => setSelectedEvent(ev)}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <BookingModal
        event={selectedEvent}
        isOpen={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        onBooked={handleBooked}
      />
    </main>
  );
}
