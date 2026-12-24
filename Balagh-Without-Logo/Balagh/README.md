# Balagh — بلاغ

An academic non-emergency incident reporting application for CNC111. Citizens can submit a report with an optional video and track its status. Administrators can review the incident details and play the attached video.

## Run on Windows

1. Install the .NET 8 SDK.
2. Extract the project and open a terminal in the folder containing `Balagh.csproj`.
3. Run `dotnet run`.
4. Open `http://localhost:5080` if the browser does not open automatically.
5. Submit a fictional report, optionally with an MP4, MOV or WebM file up to 50 MB. Save the reference.
6. Select **Staff portal** and log in with the development account below. The latest report opens with its details and video. Use **View** to open another report.
7. Change the status and save. Use the reference in the citizen tracking form to see the update.

## Optional location sharing

In the incident details step, select **Use my current location** and allow the browser permission. The coordinates and estimated accuracy appear before submission. Select **Remove shared location** to exclude them. The general location field remains available when permission is denied or location is unavailable.

The admin sees shared coordinates in the report details and can choose **Open in OpenStreetMap**. Opening that link sends the coordinates to OpenStreetMap. Browser location requires localhost or an HTTPS address. The application does not request location automatically.

Existing databases are upgraded when the application starts. To retain existing reports, stop the old application and copy its entire `App_Data` folder into the updated project folder before running it.

| Development account | Value |
| --- | --- |
| Email | `admin@balagh.test` |
| Password | `BalaghDemo2026!` |

The default account is created only in the Development environment. The included launch profile selects Development. For another environment, set `BALAGH_ADMIN_PASSWORD` before the first start to create the administrator account. Changing this variable does not change an existing account.

SQLite is supplied by Windows through `winsqlite3.dll`. On Linux, the system SQLite shared library `libsqlite3.so.0` must be installed. No NuGet packages are required. The application creates `App_Data/balagh.sqlite`, `App_Data/videos/` and `App_Data/keys/` on first run. Keep this directory between runs. To start with a fresh demonstration, stop the application and move the entire directory to a backup location.

## Project structure

- `Controllers/` — ASP.NET Core C# endpoints for accounts, reports and staff.
- `Models/` — input models and allowed choices.
- `Data/` — SQLite adapter, schema and report operations.
- `wwwroot/index.html` — public interface.
- `Views/staff.html` — administrator interface, served through the staff controller.
- `wwwroot/css/` — separate stylesheets, including the original visual design.
- `wwwroot/js/` — separate JavaScript for interaction, validation, JSON requests and language switching.
- `docs/Project-Documentation.html` — requirements, stakeholders, diagrams, test plan and assignment mapping. Open in a browser and print if a paper copy is needed.
- `docs/Cover-Sheet.html` — printable team-information template. Fill in the actual team details before submission.
- `tests/SmokeTest.ps1` — API smoke test for a running Development instance at port 5080. It creates a fictional report and uses sample bytes to verify video transfer. It does not test video playback.

## Demonstration checklist

1. Try continuing without required fields and observe the validation message.
2. Submit a fictional report with a short, browser-supported video.
3. Copy the reference and open the staff portal.
4. Log in as the development administrator. Check the category, date, governorate, location, description and video.
5. Play the video, change the report status and save.
6. Return to the citizen portal and look up the reference to see the status timeline.
7. Test signup and registered submission, then anonymous submission.
8. Switch Arabic/English and resize the page to check the responsive layout.

## Scope

This is a local academic prototype. It has no connection to government systems. Use fictional data and sample videos. MOV playback depends on the browser and video codec. Uploaded files and reports persist locally. The project is not intended for public deployment or real incident records without further review.
