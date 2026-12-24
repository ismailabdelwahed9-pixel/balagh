"use strict";
// Short helpers for selecting one or several elements from the page.
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
// Keep the wizard, selected media and location state in memory.
let step = 1;
let currentSession = null;
let staffLogin = false;
let previewUrl = null;
let sharedLocation = null;
let locationRequest = 0;
let locationNotice = "";
let reference = "";
let lastTrackingResult = null;
let toastTimer;
// Show a brief message and hide it after a timer.
function toast(message) {
  $("#toast").textContent = locationText(message);
  $("#toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("#toast").classList.remove("show"), 3000);
}
// Display the selected report step and clear the previous form error.
function showStep(value) {
  step = value;
  $$(".form-step").forEach(node => node.classList.toggle("active", Number(node.dataset.step) === step));
  updateProgress();
  $("#reportError").textContent = "";
}
// Update the step label, percentage and progress bar.
function updateProgress() {
  $("#stepLabel").textContent = window.BalaghLanguage?.locale === "ar-EG"
    ? "الخطوة " + step + " من 3" : "STEP " + step + " OF 3";
  $("#progressPercent").textContent = [33, 66, 100][step - 1] + "%";
  $("#progressBar").style.width = [33, 66, 100][step - 1] + "%";
}
// Check the visible fields before moving to the next step.
function validStep(number) {
  const fields = [...document.querySelector('[data-step="' + number + '"]').querySelectorAll("input,select,textarea")];
  for (const field of fields) {
    if (!field.checkValidity()) { field.reportValidity(); return false; }
  }
  if (number === 2 && $("#location").value.trim().length < 2) {
    $("#reportError").textContent = locationText("Enter a general location of at least two characters.");
    return false;
  }
  return !$("#videoError").textContent;
}
// Build the review summary from the current form values.
function review() {
  const box = $("#reviewBox");
  box.replaceChildren();
  const fields = [["Category", $("#category").value], ["Date", $("#incidentDate").value],
    ["Governorate", $("#governorate").value], ["Location", $("#location").value],
    ["Description", $("#description").value || "None"], ["Video", $("#videoInput").files[0]?.name || "None"],
    ["Shared coordinates", sharedLocation ? sharedLocation.latitude + ", " + sharedLocation.longitude : "None"]];
  fields.forEach(([label, value]) => {
    const row = Balagh.element("div");
    const displayValue = ["Category", "Governorate"].includes(label) ? locationText(value)
      : value === "None" && ["Description", "Video", "Shared coordinates"].includes(label) ? locationText("None") : value;
    row.append(Balagh.element("span", locationText(label)), Balagh.element("b", displayValue));
    box.append(row);
  });
}
// Translate a known interface message when Arabic is selected.
function locationText(text) { return window.BalaghLanguage?.t(text) || text; }
// Show the current location message and coordinates when available.
function renderLocationNotice() {
  const message = locationNotice ? locationText(locationNotice) : "";
  $("#locationMessage").textContent = sharedLocation && locationNotice === "Location ready to share"
    ? message + ": " + sharedLocation.latitude.toFixed(6) + ", " + sharedLocation.longitude.toFixed(6) +
      " (± " + Math.round(sharedLocation.accuracy) + " " + locationText("meters") + ")"
    : message;
}
// Remember the message key so it can be translated again later.
function setLocationNotice(key) {
  locationNotice = key;
  renderLocationNotice();
}
// Discard shared coordinates and ignore any pending location callback.
function clearLocation() {
  locationRequest++;
  sharedLocation = null;
  setLocationNotice("");
  $("#removeLocation").hidden = true;
  $("#shareLocation").disabled = false;
  $("#next2").disabled = false;
}
// Request browser location only after the user chooses to share it.
$("#shareLocation").addEventListener("click", () => {
  if (!navigator.geolocation || !window.isSecureContext) {
    setLocationNotice("Location is unavailable. Use localhost or HTTPS, or enter the general location above.");
    return;
  }
  const request = ++locationRequest;
  $("#shareLocation").disabled = true;
  $("#next2").disabled = true;
  $("#removeLocation").hidden = false;
  setLocationNotice("Waiting for location permission…");
  navigator.geolocation.getCurrentPosition(position => {
    if (request !== locationRequest) return;
    sharedLocation = {
      latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy
    };
    setLocationNotice("Location ready to share");
    $("#shareLocation").disabled = false;
    $("#next2").disabled = false;
  }, error => {
    if (request !== locationRequest) return;
    sharedLocation = null;
    setLocationNotice(error.code === 1
      ? "Location permission was denied. You can still submit using the general location."
      : "Could not get your location. You can still submit using the general location.");
    $("#shareLocation").disabled = false;
    $("#next2").disabled = false;
  }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 0 });
});
// Let the user remove the location before submitting.
$("#removeLocation").addEventListener("click", clearLocation);
// Refresh dynamic labels when the language changes.
document.addEventListener("balagh-language-changed", () => {
  updateProgress();
  renderLocationNotice();
  if (step === 3) review();
  if (lastTrackingResult) renderTracking(lastTrackingResult);
});
// Release the preview URL and clear the selected file.
function clearVideo() {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = null;
  $("#videoPreview").removeAttribute("src");
  $("#videoInput").value = "";
  $("#videoBox").hidden = true;
  $("#videoError").textContent = "";
  $("#discardInvalid").hidden = true;
}
// Check the file name and size, then create a local video preview.
$("#videoInput").addEventListener("change", () => {
  const file = $("#videoInput").files[0];
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = null;
  $("#videoBox").hidden = true;
  $("#videoError").textContent = "";
  $("#discardInvalid").hidden = true;
  if (!file) return;
  if (!/\.(mp4|mov|webm)$/i.test(file.name) || file.size === 0 || file.size > 50 * 1024 * 1024) {
    $("#videoInput").value = "";
    $("#videoError").textContent = "Choose an MP4, MOV or WebM video up to 50 MB.";
    $("#discardInvalid").hidden = false;
    return;
  }
  previewUrl = URL.createObjectURL(file);
  $("#videoPreview").src = previewUrl;
  $("#videoMeta").textContent = file.name + " · " + (file.size / 1048576).toFixed(1) + " MB";
  $("#videoBox").hidden = false;
});
// Connect the video removal buttons to the shared cleanup function.
$("#videoRemove").addEventListener("click", clearVideo);
$("#discardInvalid").addEventListener("click", clearVideo);
// Validate each step before advancing through the wizard.
$("#next1").addEventListener("click", () => { if (validStep(1)) showStep(2); });
$("#next2").addEventListener("click", () => { if (validStep(2)) { review(); showStep(3); } });
// Allow the user to return to an earlier step.
$("#back2").addEventListener("click", () => showStep(1));
$("#back3").addEventListener("click", () => showStep(2));
// Collect form data and submit the optional file and coordinates.
$("#reportForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (step !== 3) return;
  const registered = document.querySelector('input[name="reporterMode"]:checked').value === "registered";
  if (registered && !currentSession?.authenticated) {
    $("#reportError").textContent = "Log in before submitting as a registered citizen.";
    return;
  }
  const data = new FormData($("#reportForm"));
  data.set("Registered", String(registered));
  if (sharedLocation) {
    data.set("Latitude", String(sharedLocation.latitude));
    data.set("Longitude", String(sharedLocation.longitude));
    data.set("LocationAccuracy", String(sharedLocation.accuracy));
  }
  if (!$("#videoInput").files.length) data.delete("Video");
  $("#submitReport").disabled = true;
  try {
    const result = await Balagh.request("/api/reports", { method: "POST", body: data });
    reference = result.reference;
    $("#generatedReference").textContent = reference;
    $("#formArea").hidden = true;
    $("#successPanel").hidden = false;
    clearVideo(); clearLocation();
  } catch (error) { $("#reportError").textContent = error.message; }
  finally { $("#submitReport").disabled = false; }
});
// Reset the form after a successful submission.
$("#newReport").addEventListener("click", () => {
  $("#reportForm").reset(); clearVideo(); clearLocation(); showStep(1);
  $("#successPanel").hidden = true; $("#formArea").hidden = false;
});
// Copy the tracking reference when clipboard access is available.
$("#copyReference").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(reference); toast("Reference copied."); }
  catch { toast("Select and copy the reference above."); }
});
// Look up the reference and keep the result for language changes.
async function track(value) {
  lastTrackingResult = null;
  $("#trackingResult").hidden = true;
  $("#trackingHint").textContent = locationText("Checking report…");
  try {
    const result = await Balagh.request("/api/reports/track/" + encodeURIComponent(value.trim()));
    lastTrackingResult = result;
    renderTracking(result);
  } catch (error) { $("#trackingHint").textContent = locationText(error.message); }
}
// Build the status timeline from the server response.
function renderTracking(result) {
    $("#caseTitle").textContent = locationText(result.category);
    $("#caseRef").textContent = result.reference;
    $("#caseStatus").textContent = locationText(result.status);
    const timeline = $("#timeline");
    timeline.replaceChildren();
    result.events.forEach((event, index) => {
      const item = Balagh.element("div", undefined, "timeline-item " + (index === result.events.length - 1 ? "current" : "complete"));
      const content = Balagh.element("div");
      content.append(Balagh.element("b", locationText(event.status)), Balagh.element("small", new Date(event.created).toLocaleString(window.BalaghLanguage?.locale)));
      item.append(Balagh.element("span", String(index + 1), "timeline-dot"), content);
      timeline.append(item);
    });
    $("#trackingHint").textContent = locationText("Latest report status.");
    $("#trackingResult").hidden = false;
}
// Connect the tracking form to the lookup function.
$("#trackForm").addEventListener("submit", event => { event.preventDefault(); track($("#trackingInput").value); });
// Open tracking for the reference returned after submission.
$("#trackThisReport").addEventListener("click", () => {
  $("#trackingInput").value = reference;
  location.hash = "track";
  track(reference);
});
// Show the current user or the login and signup buttons.
function renderSession(session) {
  currentSession = session;
  $("#userChip").hidden = !session.authenticated;
  $("#loginBtn").hidden = session.authenticated;
  $("#signupBtn").hidden = session.authenticated;
  $("#userName").textContent = session.name || "";
}
// Switch between the login and registration forms.
function authTab(tab) {
  $("#loginForm").classList.toggle("active", tab === "login");
  $("#signupForm").classList.toggle("active", tab === "signup");
  $("#loginError").textContent = ""; $("#signupError").textContent = "";
}
// Open the account dialog and focus the first field.
function openAuth(tab, staff = false) {
  staffLogin = staff;
  authTab(tab);
  $("#authOverlay").hidden = false;
  document.body.classList.add("no-scroll");
  (tab === "login" ? $("#loginEmail") : $("#signupName")).focus();
}
// Close the dialog and restore page scrolling.
function closeAuth() {
  $("#authOverlay").hidden = true;
  document.body.classList.remove("no-scroll");
  staffLogin = false;
}
// Connect the account dialog buttons and tabs.
$("#loginBtn").addEventListener("click", () => openAuth("login"));
$("#signupBtn").addEventListener("click", () => openAuth("signup"));
$("#tabLogin").addEventListener("click", () => authTab("login"));
$("#tabSignup").addEventListener("click", () => authTab("signup"));
$("#authClose").addEventListener("click", closeAuth);
// Allow Escape to close the account dialog.
document.addEventListener("keydown", event => { if (event.key === "Escape") closeAuth(); });
// Submit login details and open the staff page for an administrator.
$("#loginForm").addEventListener("submit", async event => {
  event.preventDefault();
  try {
    const result = await Balagh.json("/api/account/login", { email: $("#loginEmail").value, password: $("#loginPassword").value });
    const goToStaff = staffLogin;
    renderSession(await Balagh.refresh());
    $("#loginForm").reset(); closeAuth();
    if (goToStaff && result.role === "Admin") location.href = "/staff";
    else if (goToStaff) toast("An administrator account is required.");
    else toast("Logged in.");
  } catch (error) { $("#loginError").textContent = error.message; }
});
// Compare the password fields before sending registration.
$("#signupForm").addEventListener("submit", async event => {
  event.preventDefault();
  if ($("#signupPassword").value !== $("#signupConfirm").value) {
    $("#signupError").textContent = "Passwords do not match."; return;
  }
  try {
    await Balagh.json("/api/account/register", { name: $("#signupName").value, email: $("#signupEmail").value, password: $("#signupPassword").value });
    renderSession(await Balagh.refresh());
    $("#signupForm").reset(); closeAuth(); toast("Account created.");
  } catch (error) { $("#signupError").textContent = error.message; }
});
// Sign out and refresh the displayed session.
$("#logoutBtn").addEventListener("click", async () => {
  try { await Balagh.json("/api/account/logout", {}); renderSession(await Balagh.refresh()); toast("Logged out."); }
  catch (error) { toast(error.message); }
});
// Open the staff page for an admin or show the login dialog.
$("#staffLink").addEventListener("click", async () => {
  try {
    const session = await Balagh.refresh();
    renderSession(session);
    if (session.role === "Admin") location.href = "/staff";
    else openAuth("login", true);
  } catch (error) { toast(error.message); }
});
// Expand or collapse navigation on smaller screens.
$("#menuToggle").addEventListener("click", () => {
  const open = $("#mainNav").classList.toggle("open");
  $("#menuToggle").setAttribute("aria-expanded", String(open));
});
// Close the mobile navigation after following a link.
$("#mainNav").addEventListener("click", event => {
  if (event.target.closest("a")) {
    $("#mainNav").classList.remove("open"); $("#menuToggle").setAttribute("aria-expanded", "false");
  }
});
// Set today's date as the latest selectable date and initialize the page.
$("#incidentDate").max = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
showStep(1);
Balagh.refresh().then(renderSession).catch(error => toast(error.message));
