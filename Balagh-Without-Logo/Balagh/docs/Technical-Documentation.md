# Balagh — Technical Documentation

This document describes the source in the Balagh project folder. It covers the ASP.NET Core application, browser assets, SQLite storage and included smoke test.

## 1. Overview

Balagh (بلاغ) is an academic prototype for submitting and tracking non-emergency incident reports. It is intended for a local demonstration. The application is not connected to a government service and does not dispatch emergency responders.

### Users

| User | Available functions |
| --- | --- |
| Citizen | Submit an anonymous report or register and log in, attach an optional video, optionally share current coordinates, and track a report by reference. |
| Administrator | Open the staff dashboard, review report details and videos, view shared coordinates, filter reports by status and update a report's status. |

### Key features

- A three-step report form collects a category and date, incident details, then a review and reporter preference.
- A submission returns a reference in the format `BLG-` followed by 16 uppercase hexadecimal characters.
- The optional video attachment accepts file names ending in `.mp4`, `.mov` or `.webm` and a maximum file size of 50 MiB.
- The optional location button requests browser geolocation permission. The user can remove the coordinates before submitting. The separately required general location remains part of the report.
- The staff view shows submitted details, an attached video player and shared coordinates when available. Its map link opens OpenStreetMap only when selected.
- Reference lookup displays the category, current status and recorded status events.
- The public and staff interfaces provide an English/Arabic toggle and switch the document's reading direction.

## 2. Architecture and folder structure

### Stack

| Layer | Implementation |
| --- | --- |
| Server | C# on ASP.NET Core, targeting `net8.0` with the Web SDK |
| HTTP | MVC controllers, JSON responses and multipart form submission |
| Browser | HTML, external CSS and vanilla JavaScript using Fetch |
| Storage | SQLite through a small native adapter, plus files in a local video directory |
| Accounts | ASP.NET Core cookie authentication and `IPasswordHasher<Account>` |
| Browser preferences | `localStorage` stores the selected language |

The project file has no NuGet package references. The SQLite adapter loads `winsqlite3.dll` on Windows and `libsqlite3.so.0` on other operating systems. The README identifies Linux as the non-Windows setup.

### Data flow

~~~text
Citizen browser
  ├─ JSON account requests ──> AccountController ──> ReportDatabase
  ├─ multipart report ────────> ReportsController ─> ReportDatabase / video files
  └─ reference lookup ────────> ReportsController ─> ReportDatabase

Administrator browser
  └─ staff page and requests ─> StaffController ───> ReportDatabase / video files
~~~

Controllers validate incoming models and return HTTP results. `ReportDatabase` executes SQLite statements through `Sqlite`. Video bytes are saved separately from report metadata. Browser requests use the same origin as the page.

### Important files

~~~text
Balagh/
├── Balagh.csproj
├── Program.cs
├── NuGet.Config
├── Properties/launchSettings.json
├── Controllers/
│   ├── AccountController.cs
│   ├── ReportsController.cs
│   └── StaffController.cs
├── Models/Models.cs
├── Data/
│   ├── ReportDatabase.cs
│   └── Sqlite.cs
├── Views/staff.html
├── wwwroot/
│   ├── index.html
│   ├── css/{site.css,app.css}
│   └── js/{api.js,site.js,staff.js,language.js}
├── tests/SmokeTest.ps1
├── docs/
│   ├── Project-Documentation.html
│   ├── Cover-Sheet.html
│   ├── document.css
│   └── {use-cases.svg,sequence.svg,classes.svg}
└── App_Data/                  # Created at runtime
    ├── balagh.sqlite
    ├── videos/
    └── keys/
~~~

The files under `docs/` are academic documentation assets. The runtime data directory is excluded by `.gitignore`.

## 3. Getting started

### Prerequisites

- Install the .NET 8 SDK. Check it with `dotnet --version`.
- Windows provides the SQLite library used by the application. On Linux, `libsqlite3.so.0` must be available.
- A browser with JavaScript is required for the interactive interface. Geolocation requires a secure context such as localhost or HTTPS.
- PowerShell is needed for the included smoke test. Node.js is optional for JavaScript syntax checks.

### Run locally

Extract the project and open a terminal in the directory containing `Balagh.csproj`.

~~~powershell
dotnet restore --configfile .\NuGet.Config
dotnet run --no-restore
~~~

The included `Balagh` launch profile sets the address to `http://localhost:5080` and the environment to Development. Open that address if a browser does not open automatically. Press Ctrl+C in the terminal to stop the application.

For the first Development run, the application creates the demo administrator account.

| Field | Development demo value |
| --- | --- |
| Email | `admin@balagh.test` |
| Password | `BalaghDemo2026!` |

Click **Staff portal** on the citizen page to log in. The default account is only created in Development when no explicit administrator password is supplied and the email is not already present.

### Build

~~~powershell
dotnet build --no-restore
dotnet build -c Release
~~~

The first command assumes restore has already succeeded. The second performs restore if needed.

### Lint and test

There is no configured linter, formatter, unit-test project or browser-test runner in the repository. If Node.js is installed, these commands check JavaScript syntax only.

~~~powershell
node --check .\wwwroot\js\api.js
node --check .\wwwroot\js\site.js
node --check .\wwwroot\js\staff.js
node --check .\wwwroot\js\language.js
~~~

With the application running on port 5080 in Development using the default demo administrator, open a second PowerShell terminal in the project folder and run

~~~powershell
.\tests\SmokeTest.ps1
~~~

The script creates a fictional report, supplies sample coordinates and transfers a byte string named `sample.webm`. It checks anonymous staff access, admin login, report data, video byte transfer, status update and tracking. It leaves a test report and file in `App_Data`. The byte string is not a playable video.

For a manual check, submit a report with a real sample video, allow or decline location access, log in to the staff portal, inspect the detail view and update the status. Browser playback and location permission depend on the device and browser.

## 4. Environment variables

The following variables are explicitly referenced by the project code or launch profile.

| Name | Required | Purpose | Example non-secret value |
| --- | --- | --- | --- |
| `ASPNETCORE_ENVIRONMENT` | Optional | Selects the ASP.NET Core environment. The launch profile sets Development, which enables creation of the default demo account. | `Development` |
| `BALAGH_ADMIN_PASSWORD` | Optional | Supplies the password for the initial `admin@balagh.test` account when that account does not exist. A nonblank value is used even outside Development. It does not update an existing account. | `example-only-password` |

The application uses ASP.NET Core's default host configuration in addition to the explicit settings above. No `appsettings.json` or custom environment-file loader is included. Set the administrator password before the first start if the default Development password is unsuitable.

## 5. Key modules and components

### Server

- `Program.cs` registers MVC, antiforgery validation, cookie authentication, authorization, the password hasher and the database service. It configures the request body limit and maps controllers.
- `AccountController` handles session tokens, registration, login and logout. Registration creates a Citizen account. Login issues an authentication cookie with name, identifier and role claims.
- `ReportsController` validates and stores new reports and returns tracking data by reference. It accepts anonymous submissions and optionally links an authenticated account when `Registered` is true.
- `StaffController` requires the Admin role. It serves `Views/staff.html`, lists reports, returns video files with range processing and updates statuses.
- `Models/Models.cs` defines input models, data annotations and the allowed categories, governorates and statuses.
- `ReportDatabase` creates tables, adds missing location columns to older report tables, and performs account, report and status operations.
- `Sqlite` wraps native SQLite calls, binds text or null parameters, reads result rows as dictionaries and closes connections and statements.

### Browser

- `wwwroot/index.html` contains the public landing page, report wizard, tracking form and account dialog.
- `Views/staff.html` provides dashboard counters, a status filter and report detail, video and location sections.
- `api.js` exposes `Balagh.refresh`, `request`, `json` and `element`. It holds the current session response in memory, sends same-origin requests and adds the antiforgery header to non-GET requests.
- `site.js` manages wizard steps, input checks, video preview object URLs, optional geolocation, submission, tracking and account dialogs. Its report state lives in the page's JavaScript variables.
- `staff.js` keeps the loaded reports and selected reference in memory, renders the list and details, and posts status changes.
- `language.js` maintains the translation dictionary, changes document language and direction, stores the preference under `balagh-language` and emits `balagh-language-changed`. The page scripts re-render selected dynamic text on that event. User-entered descriptions and locations remain as entered.
- `site.css` supplies the main visual design and responsive rules. `app.css` adds location and staff styling.

The translation dictionary covers many interface labels and selected messages. Browser-native validation, unlisted server messages and some dynamic messages can remain in English.

## 6. API and data layer

All routes below are defined by controller attributes. JSON responses use ASP.NET Core's default serialization. The examples show representative shapes with fictional values.

### Session and accounts

| Method and path | Access | Input | Success response |
| --- | --- | --- | --- |
| `GET /api/account/session` | Public | None | `{ "token": "...", "authenticated": false, "name": null, "role": null }` |
| `POST /api/account/register` | Public | JSON `name`, `email`, `password` | `{ "name": "...", "role": "Citizen" }` and a sign-in cookie |
| `POST /api/account/login` | Public | JSON `email`, `password` | `{ "name": "...", "role": "Citizen" }` or role `Admin`, plus a sign-in cookie |
| `POST /api/account/logout` | Public | No model required | HTTP 200 and sign-out |

Registration requires a 2–80 character name, a valid email up to 254 characters and a password of 8–128 characters. Duplicate email lookup returns HTTP 409. Invalid login credentials return HTTP 401.

### Reports and tracking

| Method and path | Access | Input | Success response |
| --- | --- | --- | --- |
| `POST /api/reports` | Public; authentication required if `Registered` is true | Multipart form fields described below | `{ "reference": "BLG-0123456789ABCDEF" }` |
| `GET /api/reports/track/{reference}` | Public | Reference in path | Reference, category, status and an array of status events |

Report form fields

| Field | Type | Requirement |
| --- | --- | --- |
| `Category` | String | Required, one of the values in `Choices.Categories` |
| `IncidentDate` | Date, `YYYY-MM-DD` | Required, no later than the server's current local date |
| `Governorate` | String | Required, Cairo, Alexandria, Giza, Qalyubia or Other |
| `Location` | String | Required, 2–120 characters |
| `Description` | String | Optional, maximum 1,200 characters |
| `Registered` | Boolean | Optional, defaults to false |
| `Video` | File | Optional, nonempty MP4, MOV or WebM by extension, up to 50 MiB |
| `Latitude`, `Longitude` | Numbers | Optional pair, latitude −90 to 90 and longitude −180 to 180 |
| `LocationAccuracy` | Number | Optional, finite and nonnegative, in meters; requires coordinates |

The allowed categories are Theft or stolen property, Fraud or scam, Online scam / cybercrime, Harassment, Vandalism, Suspicious activity and Other non-emergency incident.

~~~json
{
  "reference": "BLG-0123456789ABCDEF",
  "category": "Vandalism",
  "status": "Under Review",
  "events": [
    { "status": "Submitted", "created": "2025-01-15T10:00:00.0000000+00:00" },
    { "status": "Under Review", "created": "2025-01-15T11:00:00.0000000+00:00" }
  ]
}
~~~

Tracking does not return the description, location, coordinates or video. Reference lookup normalizes the supplied reference to uppercase.

### Staff

All routes in this table require the Admin role.

| Method and path | Input | Success response |
| --- | --- | --- |
| `GET /staff` | None | HTML staff page |
| `GET /api/staff/reports` | None | JSON array of report summaries and details |
| `GET /api/staff/reports/{reference}/video` | Reference in path | Video file with range processing, or 404 if unavailable |
| `POST /api/staff/reports/{reference}/status` | JSON `{ "status": "Under Review" }` | `{ "status": "Under Review" }` |

An example element from the staff report array is

~~~json
{
  "reference": "BLG-0123456789ABCDEF",
  "category": "Vandalism",
  "incidentDate": "2025-01-15",
  "governorate": "Cairo",
  "location": "Example area",
  "description": "Fictional incident",
  "status": "Submitted",
  "created": "2025-01-15T10:00:00.0000000+00:00",
  "videoName": "sample.webm",
  "latitude": "30.0444",
  "longitude": "31.2357",
  "locationAccuracy": "25"
}
~~~

The coordinate and accuracy values are strings or null in this response because the SQLite adapter returns text values. Optional video and description fields can also be null. Staff report lookup uses the supplied reference as-is.

Allowed statuses are Submitted, Under Review, Assigned, Action Taken and Closed. A change records a status event; setting the existing status again does not add an event. The controller accepts any listed status without enforcing a transition sequence.

### Example requests

With the local application running, this PowerShell example creates a fictional anonymous report without a video. The `-Form` parameter requires PowerShell 7.

~~~powershell
$base = "http://localhost:5080"
$session = Invoke-RestMethod -Uri "$base/api/account/session" -SessionVariable balaghSession
$form = @{
    Category = "Vandalism"
    IncidentDate = "2025-01-15"
    Governorate = "Cairo"
    Location = "Example area"
    Description = "Fictional demonstration"
    Registered = "false"
}
$request = @{
    Uri = "$base/api/reports"
    Method = "Post"
    WebSession = $balaghSession
    Headers = @{ "X-CSRF-TOKEN" = $session.token }
    Form = $form
}
$created = Invoke-RestMethod @request
Invoke-RestMethod -Uri "$base/api/reports/track/$($created.reference)" -WebSession $balaghSession
~~~

For Windows PowerShell 5.1, use the browser form or the included smoke test instead of `-Form`. The smoke test constructs multipart content with .NET HTTP classes.

### Request handling and errors

The browser first calls `GET /api/account/session` and retains the antiforgery request token and cookies. POST requests include the token in `X-CSRF-TOKEN`. After login or registration, the browser refreshes the session. MVC applies automatic antiforgery validation to unsafe methods.

The API can return HTTP 400 for model validation, invalid values or a failed antiforgery check, 401 for unauthenticated staff access or incorrect login credentials, 403 for an authenticated user without the required role, 404 for a missing report or video, and 409 for an existing registration email. Custom validation responses generally contain a `message` property. MVC model validation can return a problem-details response with an `errors` object. Not every failure returns JSON.

`api.js` parses JSON when the response content type contains `json`. It raises an error using `message`, combined validation errors or a fallback message. The UI displays the error in its form, dashboard or toast.

### SQLite and files

| Table | Contents |
| --- | --- |
| `accounts` | Integer ID, name, unique email, password hash and role |
| `reports` | Integer ID, unique reference, category, incident date, governorate, location, description, optional account ID, status, creation timestamp, video metadata and optional location values |
| `status_events` | Integer ID, report ID, status and creation timestamp |

The schema stores report/account and event/report relationships as IDs. The shown table definitions do not declare foreign-key constraints. Report creation and status updates use transactions. Timestamps are generated in UTC with the round-trip format.

Files are stored under `App_Data/videos/` with generated names. The original file name, generated file name and media type are stored in the report row. The SQLite database is `App_Data/balagh.sqlite`. Data-protection keys are persisted under `App_Data/keys/`.

## 7. Deployment and operations

### Publish

From the project directory, publish to a sibling folder to keep generated files outside the source tree.

~~~powershell
dotnet publish -c Release -o ..\balagh-publish
cd ..\balagh-publish
dotnet Balagh.dll
~~~

The default publish is framework-dependent and requires a compatible ASP.NET Core runtime on the host. The project explicitly includes `Views/staff.html` in publish output. Run from the publish directory so the content root resolves the staff page and local data paths correctly.

The application needs a writable `App_Data` directory and the native SQLite library. Persist the database, videos and key directory across restarts or deployments. Stop the application before copying the entire directory for a local backup or migration. Missing location columns are added at startup.

The launch profile is for local development. The repository does not provide a container definition, hosting service configuration or production deployment pipeline. Production suitability and deployment procedures for a specific host are [UNVERIFIED].

### Troubleshooting

| Symptom | Check |
| --- | --- |
| `dotnet` is not recognized | Install the .NET 8 SDK and reopen the terminal. |
| `NU1301` references an old Visual Studio package folder | Run `dotnet restore --configfile .\NuGet.Config`, then `dotnet run --no-restore`. The project config clears inherited package sources. |
| Port 5080 is already in use | Stop the other local instance or use `dotnet run --no-launch-profile --urls http://localhost:5081`. The smoke test still targets port 5080. |
| Administrator login fails | The default demo account is created only if the account does not already exist and the applicable startup password is set. Changing the environment variable does not reset an existing password. |
| Staff page returns 401 or 403 | Log in through the citizen page with an Admin account. Citizen accounts do not have access to staff routes. |
| Location is unavailable | Use localhost or HTTPS, check the browser's location permission and enter a general location if sharing is unavailable. |
| Video does not play | Check the file format and browser codec support. MOV playback varies by browser. |
| Arabic labels appear stale | Reload the page after replacing project files. The current public and staff pages reference versioned language scripts. Some native and server messages remain English. |
| Existing reports are missing | Confirm the process is running from the intended content root and that its `App_Data` contains the expected database and videos. |

## 8. Open gaps and TODOs

- **Prototype scope** — The application has no connection to official incident or emergency services.
- **Test coverage** — The included smoke test covers one API workflow. No unit-test project, automated browser tests, formal W3C validation results or cross-browser test results are included. Real-device geolocation and video playback are [UNVERIFIED].
- **Localization** — The translation dictionary does not cover every dynamic message, native browser validation string or accessibility attribute.
- **Media handling** — The server checks file extension and size. No media-content inspection, transcoding or codec detection is implemented.
- **Workflow** — The status API permits any configured status. There is no enforced transition policy, assignment workflow, notification delivery or report deletion interface.
- **Accounts** — The project does not include password reset, email verification or an account-management interface.
- **Operations** — No automated backup, retention policy, health-check endpoint or deployment pipeline is included.
- **Production assurance** — No dedicated security test suite or production readiness assessment is included. Suitability for real incident data is [UNVERIFIED].

## Appendix A. Project requirements and diagrams

### Stakeholders

| Stakeholder | Role |
| --- | --- |
| Citizen | Submits a fictional report, optionally shares a video or coordinates, and tracks its reference. |
| Administrator | Reviews details and attachments and updates report status. |
| Project team | Maintains the source, database and project documentation. |

### Functional requirements

| ID | Requirement | Evidence |
| --- | --- | --- |
| F01 | Submit a report with category, date and location. | Report wizard and `POST /api/reports` |
| F02 | Attach or remove an optional video before submission. | Video input and preview in `site.js` |
| F03 | Optionally share current coordinates with permission. | Geolocation button and location fields in the report model |
| F04 | Return a reference and show status history. | Report submission and tracking endpoint |
| F05 | Register, log in or submit anonymously. | Account controller and reporter preference |
| F06 | Review details, video and shared coordinates. | Staff page and staff report endpoints |
| F07 | Update a report status. | Staff status endpoint and `status_events` |
| F08 | Switch interface labels between English and Arabic. | `language.js` and both page scripts |

### Non-functional requirements

| ID | Requirement | Evidence or verification |
| --- | --- | --- |
| N01 | Usability | Guided steps, labels, validation messages and progress display |
| N02 | Responsive layout | CSS grid and media queries, with device testing [UNVERIFIED] |
| N03 | Maintainability | Separate controllers, models, data access, stylesheets and scripts |
| N04 | Persistence | SQLite database and local video files survive application restarts when the data directory is retained |
| N05 | Compatibility | Standard browser APIs and native video controls. Cross-browser results are [UNVERIFIED]. |
| N06 | Privacy | Location sharing is optional and the staff endpoints require an Admin account. Use fictional data for demonstrations. |

### UML diagrams

![Use case diagram](use-cases.svg)

The use case diagram shows citizen submission and tracking, and administrator review, video playback and status updates.

![Sequence diagram](sequence.svg)

The sequence diagram summarizes report submission and the returned reference. The controller also writes an attached video to the local video directory.

![Class diagram](classes.svg)

The class diagram shows the main controllers and their dependency on the database layer.

