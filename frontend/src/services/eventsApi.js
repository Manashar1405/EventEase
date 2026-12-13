import { apiRequest } from "./apiClient";

export function fetchUpcomingEvents() {
  return apiRequest("/api/events", { method: "GET" });
}

export function searchEvents(filters = {}) {
  const params = new URLSearchParams();
  const entries = [
    ["name", filters.name],
    ["venue", filters.venue],
    ["category", filters.category],
    ["start_date", filters.start_date],
    ["end_date", filters.end_date],
    ["min_price", filters.min_price],
    ["max_price", filters.max_price],
  ];

  for (const [key, value] of entries) {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      params.set(key, String(value).trim());
    }
  }

  const queryString = params.toString();
  const path = queryString ? `/api/events/search?${queryString}` : "/api/events/search";
  return apiRequest(path, { method: "GET" });
}

export function createEvent(payload) {
  return apiRequest("/api/events", {
    method: "POST",
    body: payload,
  });
}

export function updateEvent(eventId, payload) {
  return apiRequest(`/api/events/${eventId}`, {
    method: "PUT",
    body: payload,
  });
}

export function deleteEvent(eventId) {
  return apiRequest(`/api/events/${eventId}`, {
    method: "DELETE",
  });
}

export function addEventSeats(eventId, seats) {
  return apiRequest(`/api/events/${eventId}/add-seats`, {
    method: "POST",
    body: { seats },
  });
}
