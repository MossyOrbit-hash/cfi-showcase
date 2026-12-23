# CFI Website

## Run the website

Install the project dependencies with `npm install`, then start the development website with `npm run dev`.

Club information is committed in `src/data/clubs.json` and loaded by the public pages. The admin UI and API have been removed while a separate content management plan is developed. Edit the data in the project workspace and publish it through the normal Git workflow.

## Events and media content

The static events list is `src/data/events.js`. Add only confirmed events with `id`, `title`, `type`, an ISO `startAt` value including its time-zone offset, an optional ISO `endAt` for multi-hour or multi-day events, `description`, `location`, and an optional `registrationUrl`. An empty list intentionally shows an upcoming-events empty state; it does not create a public write endpoint.

Media story metadata lives in `src/data/mediaItems.js`. Keep full-size video files out of the home scene and load project videos only after a visitor opens a project and chooses to play. The current local video files still ship with the site; before adding more video or scaling traffic, move them to an approved video host/CDN and store hosted URLs in the content source.

## Tour and project funding

Open `/tour` to walk through the Innovation Hub. Use WASD to move, Shift to run, Space to jump and drag to look around. On touchscreens, use the joystick and Jump button. **All stops** opens the floor directory. A link such as `/tour?stop=raftar` opens a specific stop.

Edit stop descriptions and profile links in `src/tour/stops.js`. The camera locations and model data in `src/assets/tour/` come from the 3D model. Each stop has a matching WebP in `src/assets/tour-stills/` for browsers without WebGL 2. Keep the asset notices in `public/licenses.txt` with the tour. The `tourStopId` helper in `src/data/workspaces.js` maps floor names, club and team titles and older `?room=` links to stops.

Run `npm run sync:giving` before a standalone build to refresh `src/data/giving.json` from [IIT Madras Joy of Giving](https://joyofgiving.alumni.iitm.ac.in/projects/cfi-student-projects). The importer reads project titles, slugs and rupee amounts from the public listing. It never imports checkout URLs or donor information. Run `node --test server/giving.test.js` to test the importer.

The Pages workflow refreshes before a release and daily at 01:17 UTC from the default branch. Keep that branch aligned with the published site. Scheduled failures leave the deployment unchanged. Push and manual builds fall back to the checked-in snapshot. Refresh and commit that snapshot periodically. Figures disappear after seven days without a successful check. If import fails, inspect the listing for changed markup or pagination before updating the parser. For a standalone Node deployment, schedule the sync and rebuild on your host. The public site has no write access to funding data.


## Updating profiles and features

The homepage floor images and directory fallback images are in `src/data/workspaces.js`. Update each image’s alt text when replacing it. Club details and image paths are managed in `src/data/clubs.json`. Edit team descriptions, projects and achievements in `src/data/teamProfiles.js`.

Edit film sources and durations in `src/data/films.js`. Media stories can include a workspace `path`. Stories in the Events category also appear as recaps. The events page displays confirmed dates in IST and moves an event to the archive after its end time or, when omitted, its start time. Avoid duplicating the same past event across both sources.

Use `src/data/giving.js` to connect an official campaign slug to a workspace path and a short description of the work. The daily import owns titles, amounts and availability. Unmatched campaigns remain visible in the full list. Keep the descriptions aligned with the corresponding official project pages.
