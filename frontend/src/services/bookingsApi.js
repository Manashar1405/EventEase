import { apiRequest } from "./apiClient";

export function bookEventTickets(eventId, tickets) {
  return apiRequest(`/api/events/${eventId}/book`, {
    method: "POST",
    body: { tickets },
  });
}

export function fetchMyBookings() {
  return apiRequest("/api/bookings/me", {
    method: "GET",
  });
}

export function cancelBooking(bookingId) {
  return apiRequest(`/api/bookings/${bookingId}/cancel`, {
    method: "POST",
  });
}
