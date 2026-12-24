"use strict";
// Select elements used by the staff dashboard.
const find = selector => document.querySelector(selector);
// Cache the loaded reports and the currently selected reference.
let reports = [];
let selected = null;
// Translate known labels using the shared language helper.
const t = text => window.BalaghLanguage.t(text);
// Display a dashboard message in the selected language.
function message(text) { find("#staffMessage").textContent = t(text); }
// Render the selected report, its location and any attached video.
function detail(report) {
  selected = report.reference;
  find("#detailTitle").textContent = t(report.category);
  find("#detailRef").textContent = report.reference;
  const fields = find("#detailFields");
  fields.replaceChildren();
  [["Incident date", report.incidentDate], ["Governorate", report.governorate],
    ["Location", report.location], ["Status", report.status],
    ["Submitted", new Date(report.created).toLocaleString(window.BalaghLanguage.locale)]].forEach(([label, value]) => {
    const row = Balagh.element("div");
    row.append(Balagh.element("dt", t(label)), Balagh.element("dd", label === "Status" || label === "Governorate" ? t(value) : value));
    fields.append(row);
  });
  find("#detailDescription").textContent = report.description || t("No description provided.");
  // Show coordinates and the optional map link only when a location was shared.
  const hasCoordinates = report.latitude != null && report.longitude != null;
  find("#sharedLocationArea").hidden = !hasCoordinates;
  if (hasCoordinates) {
    const lat = Number(report.latitude), lon = Number(report.longitude);
    find("#sharedCoordinates").textContent = lat.toFixed(6) + ", " + lon.toFixed(6);
    find("#sharedAccuracy").textContent = report.locationAccuracy == null ? "" :
      t("Estimated accuracy") + ": ± " + Math.round(Number(report.locationAccuracy)) + " m";
    find("#mapLink").href = "https://www.openstreetmap.org/?mlat=" + lat + "&mlon=" + lon +
      "#map=16/" + lat + "/" + lon;
  } else {
    find("#mapLink").removeAttribute("href");
  }
  // Keep the current video loaded until the selected report changes.
  const video = find("#staffVideo");
  const videoUrl = report.videoName ? "/api/staff/reports/" + encodeURIComponent(report.reference) + "/video" : "";
  if (video.getAttribute("src") !== (videoUrl || null)) {
    video.pause();
    if (videoUrl) video.src = videoUrl;
    else { video.removeAttribute("src"); video.load(); }
  }
  find("#evidenceArea").hidden = !report.videoName;
  find("#noVideo").hidden = Boolean(report.videoName);
  if (report.videoName) {
    find("#videoName").textContent = report.videoName;
  }
  find("#detailStatus").value = report.status;
  find("#reportDetail").hidden = false;
}
// Filter the cached reports and create a table row for each visible report.
function renderRows() {
  const filter = find("#statusFilter").value;
  const visible = reports.filter(report => !filter || report.status === filter);
  const body = find("#reportRows");
  body.replaceChildren();
  visible.forEach(report => {
    const row = Balagh.element("tr");
    [report.reference, t(report.category), report.incidentDate].forEach(value => row.append(Balagh.element("td", value)));
    const status = Balagh.element("td");
    status.append(Balagh.element("span", t(report.status), "table-status review"));
    const action = Balagh.element("td");
    const button = Balagh.element("button", t("View"), "small-link");
    button.type = "button";
    button.addEventListener("click", () => { detail(report); find("#reportDetail").scrollIntoView({ behavior: "smooth", block: "start" }); });
    action.append(button);
    row.append(status, action);
    body.append(row);
  });
  find("#emptyReports").hidden = visible.length > 0;
}
// Re-render labels and details when the language changes.
document.addEventListener("balagh-language-changed", () => {
  renderRows();
  const current = reports.find(report => report.reference === selected);
  if (current) detail(current);
});
// Fetch reports, update the counters and open the selected or newest report.
async function loadReports() {
  try {
    reports = await Balagh.request("/api/staff/reports");
    find("#totalCount").textContent = reports.length;
    find("#newCount").textContent = reports.filter(r => r.status === "Submitted").length;
    find("#progressCount").textContent = reports.filter(r => !["Submitted", "Closed"].includes(r.status)).length;
    find("#videoCount").textContent = reports.filter(r => r.videoName).length;
    renderRows();
    const current = reports.find(r => r.reference === selected) || reports[0];
    if (current) detail(current);
    else find("#reportDetail").hidden = true;
    message("");
  } catch (error) { message(error.message); }
}
// Connect the filter and sidebar buttons to the dashboard.
find("#statusFilter").addEventListener("change", renderRows);
find("#refreshReports").addEventListener("click", loadReports);
find("#showReports").addEventListener("click", () => find("#reportList").scrollIntoView({ behavior: "smooth" }));
// Save the selected status and reload the report list.
find("#statusForm").addEventListener("submit", async event => {
  event.preventDefault();
  try {
    await Balagh.json("/api/staff/reports/" + encodeURIComponent(selected) + "/status", { status: find("#detailStatus").value });
    await loadReports();
  } catch (error) { message(error.message); }
});
// Sign out and return to the citizen page.
find("#staffLogout").addEventListener("click", async () => {
  try { await Balagh.json("/api/account/logout", {}); location.href = "/"; }
  catch (error) { message(error.message); }
});
// Load the session and reports when the staff page opens.
Balagh.refresh().then(session => { find("#staffName").textContent = session.name || "Admin"; loadReports(); }).catch(error => message(error.message));
