"use strict";
// Shared requests and session state for the public and staff pages.
// Share one request helper and session cache between page scripts.
const Balagh = (() => {
  let session;
  // Load the current identity and antiforgery token from the server.
  async function refresh() {
    const response = await fetch("/api/account/session", { credentials: "same-origin" });
    // Prefer the server message or validation errors when reporting a failure.
    if (!response.ok) throw new Error("Could not load the session.");
    session = await response.json();
    return session;
  }
  // Send a same-origin request and turn unsuccessful responses into errors.
  async function request(url, options = {}) {
    if (!session) await refresh();
    const headers = new Headers(options.headers || {});
    // POST requests include the token obtained from the session endpoint.
    if (options.method && options.method !== "GET") headers.set("X-CSRF-TOKEN", session.token);
    const response = await fetch(url, { ...options, headers, credentials: "same-origin" });
    const data = response.headers.get("content-type")?.includes("json") ? await response.json() : null;
    if (!response.ok) {
      const validation = data?.errors ? Object.values(data.errors).flat().join(" ") : "";
      throw new Error(data?.message || validation || (response.status === 401 ? "Please log in." : "The request could not be completed."));
    }
    return data;
  }
  // Serialize an object as JSON for a POST request.
  function json(url, data) {
    return request(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
  }
  // Create a DOM element using text content for its visible text.
  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  return { refresh, request, json, element };
})();
