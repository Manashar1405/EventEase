import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuthProvider } from "../context/AuthContext";
import { ProtectedRoute } from "../components/ProtectedRoute";
import LoginPage from "../pages/LoginPage";
import RegisterPage from "../pages/RegisterPage";
import * as authApi from "../services/authApi";

vi.mock("../services/authApi", () => ({
  loginUser: vi.fn(),
  registerUser: vi.fn(),
  fetchCurrentUser: vi.fn(),
}));

function renderAuthApp(initialEntries = ["/login"]) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/events"
            element={
              <ProtectedRoute>
                <div>Explore Events View</div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute requireAdmin>
                <div>Admin Console View</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe("Authentication flows and route protection", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("redirects unauthenticated users from protected routes to login", async () => {
    renderAuthApp(["/events"]);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /sign in to eventease/i })).toBeInTheDocument();
    });
  });

  it("validates login inputs and displays backend credential errors", async () => {
    const user = userEvent.setup();
    authApi.loginUser.mockRejectedValueOnce(new Error("Invalid email or password"));

    renderAuthApp(["/login"]);

    await user.type(screen.getByLabelText(/email address/i), "alice@example.com");
    await user.type(screen.getByLabelText(/^password/i), "wrongpass");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/invalid email or password/i);
    });
  });

  it("logs in user and redirects to events", async () => {
    const user = userEvent.setup();
    authApi.loginUser.mockResolvedValueOnce({
      access_token: "jwt-token-123",
      token_type: "bearer",
      user: {
        id: 1,
        name: "Alice",
        email: "alice@example.com",
        role: "user",
        created_at: new Date().toISOString(),
      },
    });

    renderAuthApp(["/login"]);

    await user.type(screen.getByLabelText(/email address/i), "alice@example.com");
    await user.type(screen.getByLabelText(/^password/i), "StrongPass123!");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText("Explore Events View")).toBeInTheDocument();
    });
    expect(localStorage.getItem("eventease_token")).toBe("jwt-token-123");
  });

  it("validates registration password length before calling API", async () => {
    const user = userEvent.setup();
    renderAuthApp(["/register"]);

    await user.type(screen.getByLabelText(/full name/i), "Bob");
    await user.type(screen.getByLabelText(/email address/i), "bob@example.com");
    await user.type(screen.getByLabelText(/^password/i), "short");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(authApi.registerUser).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(/at least 8 characters/i);
  });

  it("clears expired or invalid stored token and redirects to login", async () => {
    localStorage.setItem("eventease_token", "expired-jwt");
    authApi.fetchCurrentUser.mockRejectedValueOnce(new Error("Could not validate credentials"));

    renderAuthApp(["/events"]);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /sign in to eventease/i })).toBeInTheDocument();
    });
    expect(localStorage.getItem("eventease_token")).toBeNull();
  });

  it("blocks regular users from accessing admin routes", async () => {
    localStorage.setItem("eventease_token", "user-jwt");
    authApi.fetchCurrentUser.mockResolvedValueOnce({
      id: 2,
      name: "Regular User",
      email: "user@example.com",
      role: "user",
      created_at: new Date().toISOString(),
    });

    renderAuthApp(["/admin"]);

    await waitFor(() => {
      expect(screen.getByText("Explore Events View")).toBeInTheDocument();
    });
  });
});
