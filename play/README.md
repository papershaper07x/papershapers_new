# Paper Shapers Play

A standalone collection of small perspective experiences. From `C:\papershapers`, run `python -m http.server 4174 --bind 127.0.0.1 --directory C:\papershapers\play` and open http://127.0.0.1:4174. If the port is occupied choose another one. The static site has no build step, accounts or database. Its 3D mode loads Three.js from a CDN.

Wind varies over time and can become calm. Gravity brings the leaf down and a later gust can lift it again. Hold the left or right arrow keys or on-screen buttons to tilt the leaf and influence its drift. Switch between follow view and an illustrated leaf view, pause with the button or space, and use fullscreen when supported. The scene pauses when the tab is hidden. Landscapes change approximately once per minute. The physics are stylised rather than a physically accurate simulation.

Deploy the contents of this folder separately after device, accessibility and performance review. No site or subdomain has been deployed by this change.

The pilot attempts a Three.js WebGL scene with trees, mountains, drifting wind particles, day and night, and a camera that follows the leaf. The library is loaded from a pinned jsDelivr URL, so the illustrated Canvas 2D view remains the fallback when the network, module or WebGL is unavailable. The visual environment is procedural and repeats over long journeys. The leaf view is an approximate camera at the leaf, not a model of biological vision. Test rendering, fullscreen, performance and touch on actual devices before publishing. Three.js installation documentation: https://threejs.org/manual/pages/installation.html.

Future perspective ideas include a stone in a stream and a moth following light. Each should have a distinct interaction and mood.


The 3D module uses an `.mjs` extension so Python's Windows static server serves it with a JavaScript MIME type. If the 3D scene cannot load, a status message identifies the failure and the illustrated fallback remains available.

## The Photograph

Open `/frame/` from the leaf page or directly at http://127.0.0.1:4174/frame/. This two-minute horror prototype places the player in a photograph watching a room. Hold the arrow keys or touch controls to look left and right. The sequence has a pause, replay and fullscreen controls, and pauses when the tab is hidden. The timing is authored, with two small variations in the visitor and chair. It has no sound. The scene requires WebGL and the pinned Three.js CDN module. If loading fails, the page displays an error. The low-poly room and interaction are an initial prototype for feedback.

## Play home and the pencil

The standalone home page lists the leaf, photograph, pencil and coconut experiences with their mood, estimated length and free-access status. The leaf now lives at `/leaf.html`, and each experience links back to the selection. The Pencil’s Day Off is a short WebGL desk scene. Use arrow keys or the on-screen controls to explore the desk in four directions and find the paper plane. It offers pause, replay and fullscreen. No accounts or payments are used. The pencil, photograph and coconut experiences require the pinned Three.js CDN module and WebGL.


## A coconut at sea

Open `/coconut/` to fall from a palm, roll over the beach and steer through the shallows toward the distant island. Use the arrow keys or touch controls; the water and movement are stylised. Pause, replay and fullscreen are available. The scene uses the existing pinned Three.js CDN module and requires WebGL; it displays a message if loading fails. No assets or new dependencies are bundled.


## Brain Games

The Brain Games section at `/brain/index.html` contains 2048, Sudoku, memory pairs, Lights Out, Minesweeper, tic-tac-toe, Connect Four, a sliding puzzle, number hunt and word scramble. They run in the browser without an account, server calls or added dependencies. 2048 supports keyboard, swipe and on-screen controls; Sudoku accepts keyboard or mobile numeric input; all games have touch controls and a new-game action. Puzzle progress is not saved. Run `node --test play/brain/core.test.mjs` for core logic checks.

The Next.js `predev` and `prebuild` scripts copy browser assets from this folder to generated `public/play/`; the integrated entry URL is `/play/index.html`. That generated directory is ignored by Git. The source folder can still be served independently as described above. 3D experiences require WebGL and the pinned CDN module; brain games do not.

The Play home and Brain Games collection have descriptive metadata, canonical URLs and entries in the Home sitemap. This helps discovery but does not guarantee indexing or ranking.
