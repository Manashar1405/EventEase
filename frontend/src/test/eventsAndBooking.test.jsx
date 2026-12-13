import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuthContext } from "../context/AuthContext";
import ExploreEventsPage from "../pages/ExploreEventsPage";
import * as bookingsApi from "../services/bookingsApi";
import * as eventsApi from "../services/eventsApi";

vi.mock("../services/eventsApi", () => ({
  fetchUpcomingEvents: vi.fn(),
  searchEvents: vi.fn(),
}));

vi.mock("../services/bookingsApi", () => ({
  bookEventTickets: vi.fn(),
}));

const FUTURE_ISO = new Date(Date.now() + 7 * 86_400_000).toISOString();
const PAST_ISO = new Date(Date.now() - 86_400_000).toISOString();

const SAMPLE_EVENTS = [
  {
    id: 1,
    event_code: "EVT-101",
    name: "Midnight Jazz Gala",
    venue: "Blue Note Hall",
    category: "Music",
    event_datetime: FUTURE_ISO,
    ticket_price: 19.99,
    available_seats: 5,
  },
  {
    id: 2,
    event_code: "EVT-102",
    name: "Sold Out Comedy",
    venue: "Laugh Club",
    category: "Comedy",
    event_datetime: FUTURE_ISO,
    ticket_price: 25.0,
    available_seats: 0,
  },
  {
    id: 3,
    event_code: "EVT-103",
    name: "Past Tech Meetup",
    venue: "Tech Hub",
    category: "Technology",
    event_datetime: PAST_ISO,
    ticket_price: 15.0,
    available_seats: 20,
  },
];

function renderExplore() {
  return render(
    <MemoryRouter>
      <AuthContext.Provider
        value={{
          user: { id: 1, name: "Alice", email: "alice@example.com", role: "user" },
          token: "jwt",
          isAuthenticated: true,
          isAdmin: false,
          isLoading: false,
          sessionNotice: "",
          clearSessionNotice: vi.fn(),
          login: vi.fn(),
          register: vi.fn(),
          logout: vi.fn(),
        }}
      >
        <ExploreEventsPage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe("ExploreEventsPage and BookingModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    eventsApi.fetchUpcomingEvents.mockResolvedValue(SAMPLE_EVENTS);
    eventsApi.searchEvents.mockResolvedValue([SAMPLE_EVENTS[0]]);
  });

  it("renders events and disables booking for sold-out and past events", async () => {
    renderExplore();

    await waitFor(() => {
      expect(screen.getByText("Midnight Jazz Gala")).toBeInTheDocument();
    });
    expect(screen.getByText("Sold Out Comedy")).toBeInTheDocument();
    expect(screen.getByText("Past Tech Meetup")).toBeInTheDocument();

    const bookButtons = screen.getAllByRole("button", { name: /book tickets|sold out|event ended/i });
    expect(bookButtons[0]).toBeEnabled();
    expect(bookButtons[1]).toBeDisabled();
    expect(bookButtons[2]).toBeDisabled();
  });

  it("searches with filters and clears filters cleanly", async () => {
    const user = userEvent.setup();
    renderExplore();

    await waitFor(() => {
      expect(screen.getByText("Midnight Jazz Gala")).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/event name/i), "Jazz");
    await user.selectOptions(screen.getByLabelText(/category/i), "Music");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(eventsApi.searchEvents).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Jazz", category: "Music" })
      );
    });

    await user.click(screen.getByRole("button", { name: /clear filters/i }));
    await waitFor(() => {
      expect(eventsApi.fetchUpcomingEvents).toHaveBeenCalledTimes(2);
    });
  });

  it("validates booking quantity, calculates total price, and refreshes availability", async () => {
    const user = userEvent.setup();
    bookingsApi.bookEventTickets.mockResolvedValueOnce({
      id: 99,
      tickets: 2,
      total_price: 39.98,
      status: "confirmed",
    });

    renderExplore();

    await waitFor(() => {
      expect(screen.getByText("Midnight Jazz Gala")).toBeInTheDocument();
    });

    const bookButtons = screen.getAllByRole("button", { name: /book tickets/i });
    await user.click(bookButtons[0]);

    const qtyInput = screen.getByLabelText(/ticket quantity/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, "2");
    expect(screen.getByText("$39.98")).toBeInTheDocument();

    // Exceeding available seats shows validation error and blocks API call
    await user.clear(qtyInput);
    await user.type(qtyInput, "6");
    await user.click(screen.getByRole("button", { name: /confirm booking/i }));
    expect(bookingsApi.bookEventTickets).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(/only 5 seats available/i);

    // Valid booking submits and refreshes events
    await user.clear(qtyInput);
    await user.type(qtyInput, "2");
    await user.click(screen.getByRole("button", { name: /confirm booking/i }));

    await waitFor(() => {
      expect(bookingsApi.bookEventTickets).toHaveBeenCalledWith(1, 2);
    });
    await waitFor(() => {
      expect(eventsApi.fetchUpcomingEvents).toHaveBeenCalledTimes(2);
    });
  });
});
