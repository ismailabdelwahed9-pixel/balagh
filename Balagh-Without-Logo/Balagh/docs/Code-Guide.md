# Code guide

The source contains comments explaining the main sections, functions and data flow. Start with `Program.cs`, then follow a report through `ReportsController.cs` and `ReportDatabase.cs`.

## Configuration files

JSON does not support standard comments, so `Properties/launchSettings.json` remains valid JSON.

| Setting | Meaning |
| --- | --- |
| `profiles.Balagh` | The local launch profile name |
| `commandName: Project` | Run the project |
| `launchBrowser: true` | Ask the development launcher to open a browser |
| `applicationUrl` | The local address used by the profile |
| `ASPNETCORE_ENVIRONMENT: Development` | Select the Development environment |

`Balagh.csproj` defines the target framework and includes the staff page in publish output. `NuGet.Config` selects the package source. Both XML files contain comments.

## Browser scripts

- `api.js` contains shared HTTP and DOM helpers.
- `site.js` controls the citizen form, location sharing, tracking and account dialog.
- `staff.js` renders the report list and detail view.
- `language.js` switches interface labels and text direction.

HTML comments identify page sections. CSS comments explain groups of visual rules. SVG comments identify parts of the UML diagrams. The smoke test comments describe each step of the example API workflow.
