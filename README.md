# Rawafid Weather Club

A kindergarten weather board for Lebanon. Children drag a weather friend or select one and tap a town. Placed friends can be moved, removed, or replaced. Undo reverses the most recent change.

Students select Record my report and allow microphone access, then describe the weather while moving symbols on the map. Stop recording lets them listen, record again, or save. Each saved take and its final map observations form a separate journal entry under the Beirut calendar date. Microphone recordings use IndexedDB on the classroom device. Existing map-only reports remain readable. Microphone access requires HTTPS or localhost.

Serve the dist directory using any static server. For example, run `python3 -m http.server 8000 --directory dist` from this repository. The Netlify publish directory is set to dist.

Map sources and the Rafide town-level school location are documented in dist/assets/map-sources.txt. Original classroom art accompanies the map. Anidoodle drives the sticker landing, squash-and-stretch, and seeded sparkles. Its license and notices are in dist/vendor/. Nunito is bundled under the SIL Open Font License in dist/assets/.
