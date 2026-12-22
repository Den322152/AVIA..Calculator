AVIA CALCULATOR v7.4 — MAP

WHAT'S NEW
- Added the MAP tab to the v7.3 application shell.
- MAP uses OpenFreeMap Dark with MapLibre GL JS and Russian-first map labels.
- Pilot cities and names are loaded from Supabase; the sample-city demo data is not used.
- Clicking either a city dot or city label opens the pilot-name list.
- City count is displayed as a red superscript after the city name.
- The city and country heading in the list is blue; pilot names remain white.

PILOT ACCESS
1. On the first MAP entry, the pilot enters first name, last name and phone.
2. The existing Supabase Edge Function `pilot-login` verifies the pilot against the approved pilot list.
3. The pilot then grants browser geolocation permission and agrees to participate.
4. After that, the city is refreshed every time the application is opened, regardless of the initial tab, provided the browser permission is still granted.
5. While the app is open, the browser location watcher updates the city when the approximate location changes; a heartbeat is sent every 60 seconds.
6. If participation is turned off or location permission is revoked, the pilot's presence row is deleted and the MAP view is closed.
7. When the application is fully closed, no background GPS tracking occurs. The last city remains visible for up to 30 minutes, after which it is filtered out as stale.

PRIVACY
- Device GPS coordinates are rounded to 0.1 degrees in the browser before reverse geocoding.
- Exact device coordinates are not sent to Supabase and are not stored in the database.
- Supabase stores only the pilot's display name, city, country, city-feature coordinates and last-update time.
- The approximate rounded coordinate is sent to the OpenStreetMap Nominatim reverse-geocoding endpoint to identify a city. This is a third-party service.
- Only the public Supabase publishable key is in `js/map-config.js`. Never put a secret/service-role key in browser code.

SUPABASE SETUP
1. Open the Supabase project `qxzykonveadahlwldppp`.
2. In SQL Editor, run `supabase/map_setup.sql` once. It creates/updates the city-presence table and RLS policies.
3. Confirm that the `pilot-login` Edge Function is deployed and uses the v2 code in `supabase/functions/pilot-login/index.ts`.
4. Confirm Anonymous Sign-Ins are enabled in Supabase Auth.
5. The MAP module uses the same Supabase project and public publishable key already used by the pilot-login test.

DEPLOYMENT
- Upload the complete contents of this folder to the same GitHub Pages directory as the application, keeping `css/`, `js/` and `supabase/` paths.
- Do not upload the outer folder itself if the repository is configured to publish from its root; upload the files and folders inside it.
- Open the app through HTTPS (GitHub Pages is suitable). Browser geolocation will not work reliably from file://.
- The map base style comes from https://tiles.openfreemap.org/styles/dark; the page also loads MapLibre GL JS from a public CDN. Internet access is required for the map library, style and tiles.

VALIDATION NOTES
- JavaScript syntax is checked with Node.js.
- Static checks verify the MAP tab, styles, scripts, IDs and configuration references.
- A live browser, Supabase database and mobile-device regression test still needs to be performed after deployment.


GLOBAL ONLINE PILOT PRESENCE (v7.5)
- A shared “В сети — N человек” strip is rendered at the bottom of the app shell, so it remains visible on every calculator tab.
- Clicking it expands a live list of verified pilot display names.
- The current app session sends a heartbeat every 60 seconds; the names list refreshes every 30 seconds.
- A pilot is considered online for 3 minutes after their last heartbeat. Closed/background-throttled sessions naturally expire; no GPS is used.
- Run supabase/online_presence_setup.sql once in Supabase SQL Editor.
- Names are overwritten server-side from private.pilot_profiles. This feature is independent from MAP geolocation consent.
