# Paper Shapers Play

A standalone static pilot. Serve this directory with any static server, for example `python -m http.server 4173 --directory play` from the repository root, then visit http://localhost:4173. It has no build step, dependencies, server API or database. Story checkpoints are stored locally when the browser permits it. Start again resets the checkpoint. The story works with keyboard and touch and respects reduced-motion settings.

Deploy the contents of this directory as a separate static site. Connect the Play subdomain only after verifying the preview and DNS. The main Paper Shapers application does not import this directory. Art is original CSS and text. The story has no audio.

Before public release, check the experience on phones, tablets and desktops, test screen-reader announcements, measure load and rendering on a low-end device, and review the story with students. The current graphics and story are an initial playable pilot.

Six additional perspective games are available in the collection. Sea turtle, coconut, river stone, garden bee, raindrop and windborne seed each have three clue-based levels, retry feedback and replay. They are lightweight choice challenges and do not simulate real animal perception. Run `node play/games.test.cjs` to exercise all level flows. Browser/device visual and accessibility testing remains necessary.
