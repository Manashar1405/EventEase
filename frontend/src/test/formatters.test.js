import { describe, expect, it } from "vitest";
import {
  calculateTotalPrice,
  canBookEvent,
  canCancelBooking,
  formatCurrency,
  isEventPast,
} from "../utils/formatters";

describe("formatters & eligibility helpers", () => {
  it("calculates exact monetary totals without floating-point drift", () => {
    expect(calculateTotalPrice(19.99, 3)).toBe(59.97);
    expect(formatCurrency(59.97)).toBe("$59.97");
    expect(formatCurrency(0)).toBe("$0.00");
  });

  it("identifies past vs upcoming events accurately", () => {
    const past = new Date(Date.now() - 60_000).toISOString();
    const future = new Date(Date.now() + 3_600_000).toISOString();

    expect(isEventPast(past)).toBe(true);
    expect(isEventPast(future)).toBe(false);
  });

  it("disables booking for sold-out or past events", () => {
    const future = new Date(Date.now() + 3_600_000).toISOString();
    const past = new Date(Date.now() - 60_000).toISOString();

    expect(canBookEvent({ available_seats: 10, event_datetime: future })).toBe(true);
    expect(canBookEvent({ available_seats: 0, event_datetime: future })).toBe(false);
    expect(canBookEvent({ available_seats: 10, event_datetime: past })).toBe(false);
  });

  it("permits cancellation only for confirmed future bookings", () => {
    const future = new Date(Date.now() + 3_600_000).toISOString();
    const past = new Date(Date.now() - 60_000).toISOString();

    expect(
      canCancelBooking({ status: "confirmed", event: { event_datetime: future } })
    ).toBe(true);
    expect(
      canCancelBooking({ status: "cancelled", event: { event_datetime: future } })
    ).toBe(false);
    expect(
      canCancelBooking({ status: "confirmed", event: { event_datetime: past } })
    ).toBe(false);
  });
});
