import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuthContext } from "../context/AuthContext";
import AdminDashboardPage from "../pages/AdminDashboardPage";
import MyBookingsPage from "../pages/MyBookingsPage";
import * as bookingsApi from "../services/bookingsApi";
import * as eventsApi from "../services/eventsApi";

vi.mock("../services/bookingsApi", () => ({
  fetchMyBookings: vi.fn(),
  cancelBooking: vi.fn(),
}));

vi.mock("../services/eventsApi", () => ({
  fetchUpcomingEvents: vi.fn(),
  searchEvents: vi.fn(),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  deleteEvent: vi.fn(),
  addEventSeats: vi.fn(),
}));

const FUTURE_ISO = new Date(Date.now() + 7 * 86_400_000).toISOString();
const PAST_ISO = new Date(Date.now() - 86_400_000).toISOString();

function renderWithAuth(ui, role = "user") {
  return render(
    <MemoryRouter>
      <AuthContext.Provider
        value={{
          user: { id: 1, name: "Tester", email: "tester@example.com", role },
          token: "jwt",
          isAuthenticated: true,
          isAdmin: role === "admin",
          isLoading: false,
          sessionNotice: "",
          clearSessionNotice: vi.fn(),
          login: vi.fn(),
          register: vi.fn(),
          logout: vi.fn(),
        }}
      >
        {ui}
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe("MyBookingsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows cancel button only for confirmed upcoming bookings and cancels via confirmation dialog", async () => {
    const user = userEvent.setup();
    bookingsApi.fetchMyBookings
      .mockResolvedValueOnce([
        {
          id: 10,
          user_id: 1,
          event_id: 1,
          tickets: 2,
          total_price: 50.0,
          status: "confirmed",
          booked_at: new Date().toISOString(),
          cancelled_at: null,
          event: {
            id: 1,
            event_code: "EVT-UP",
            name: "Upcoming Symphony",
            venue: "Grand Hall",
            category: "Music",
            event_datetime: FUTURE_ISO,
            ticket_price: 25.0,
          },
        },
        {
          id: 11,
          user_id: 1,
          event_id: 2,
          tickets: 1,
          total_price: 30.0,
          status: "cancelled",
          booked_at: new Date().toISOString(),
          cancelled_at: new Date().toISOString(),
          event: {
            id: 2,
            event_code: "EVT-CAN",
            name: "Cancelled Comedy",
            venue: "Club",
            category: "Comedy",
            event_datetime: FUTURE_ISO,
            ticket_price: 30.0,
          },
        },
        {
          id: 12,
          user_id: 1,
          event_id: 3,
          tickets: 1,
          total_price: 20.0,
          status: "confirmed",
          booked_at: PAST_ISO,
          cancelled_at: null,
          event: {
            id: 3,
            event_code: "EVT-OLD",
            name: "Past Meetup",
            venue: "Hub",
            category: "Technology",
            event_datetime: PAST_ISO,
            ticket_price: 20.0,
          },
        },
      ])
      .mockResolvedValueOnce([
        {
          id: 10,
          user_id: 1,
          event_id: 1,
          tickets: 2,
          total_price: 50.0,
          status: "cancelled",
          booked_at: new Date().toISOString(),
          cancelled_at: new Date().toISOString(),
          event: {
            id: 1,
            event_code: "EVT-UP",
            name: "Upcoming Symphony",
            venue: "Grand Hall",
            category: "Music",
            event_datetime: FUTURE_ISO,
            ticket_price: 25.0,
          },
        },
      ]);

    bookingsApi.cancelBooking.mockResolvedValueOnce({ id: 10, status: "cancelled" });

    renderWithAuth(<MyBookingsPage />);

    await waitFor(() => {
      expect(screen.getByText("Upcoming Symphony")).toBeInTheDocument();
    });
    expect(screen.getByText("Cancelled Comedy")).toBeInTheDocument();
    expect(screen.getByText("Past Meetup")).toBeInTheDocument();

    // Only one cancel button for the single eligible booking
    const cancelButtons = screen.getAllByRole("button", { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);
    expect(screen.getByText(/are you sure you want to cancel/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /confirm cancellation/i }));

    await waitFor(() => {
      expect(bookingsApi.cancelBooking).toHaveBeenCalledWith(10);
    });
    await waitFor(() => {
      expect(bookingsApi.fetchMyBookings).toHaveBeenCalledTimes(2);
    });
  });
});

describe("AdminDashboardPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    eventsApi.searchEvents.mockResolvedValue([
      {
        id: 1,
        event_code: "EVT-ADM-1",
        name: "Admin Managed Event",
        venue: "Convention Hall",
        category: "Technology",
        event_datetime: FUTURE_ISO,
        ticket_price: 80.0,
        available_seats: 50,
      },
    ]);
  });

  it("supports adding seats and displays deletion conflict errors clearly", async () => {
    const user = userEvent.setup();
    eventsApi.addEventSeats.mockResolvedValueOnce({
      id: 1,
      available_seats: 70,
    });
    eventsApi.deleteEvent.mockRejectedValueOnce(
      new Error("Cannot delete event with existing bookings; booking history must be preserved")
    );

    renderWithAuth(<AdminDashboardPage />, "admin");

    await waitFor(() => {
      expect(screen.getByText("Admin Managed Event")).toBeInTheDocument();
    });

    // Add seats
    await user.click(screen.getByRole("button", { name: /add seats/i }));
    const seatsInput = screen.getByLabelText(/seats to add/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, "20");
    await user.click(screen.getByRole("button", { name: /^add seats$/i }));

    await waitFor(() => {
      expect(eventsApi.addEventSeats).toHaveBeenCalledWith(1, 20);
    });

    // Delete conflict handled cleanly
    await user.click(screen.getByRole("button", { name: /delete/i }));
    await user.click(screen.getByRole("button", { name: /confirm delete/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /cannot delete event with existing bookings/i
      );
    });
  });
});
