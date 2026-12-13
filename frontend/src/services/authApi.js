import { apiRequest } from "./apiClient";

export function registerUser({ name, email, password }) {
  return apiRequest("/api/auth/register", {
    method: "POST",
    auth: false,
    body: { name, email, password },
  });
}

export function loginUser({ email, password }) {
  return apiRequest("/api/auth/login", {
    method: "POST",
    auth: false,
    body: { email, password },
  });
}

export function fetchCurrentUser(token) {
  return apiRequest("/api/auth/me", {
    method: "GET",
    auth: true,
    token,
  });
}
