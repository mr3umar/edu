# Sailor 3D island (knowledge map)

## General
- **What**: the Sailor knowledge map drawn in 3D. One island per unit, its topics as areas on the land, each topic's items as gems along a footpath. Design stage only, on the canvas's "Sailor 3D" page (claude.ai/artifact/JFLPhnzasWqgXp7DBXshwj), two tropical islands so far:
  - **large cove island** (6 topics), board "Sailor 3D · island", from `design/kids-theme/gen_3d_island_board.py`;
  - **mid crescent** (4 topics), board "Sailor 3D · mid crescent", from `gen_3d_island_crescent.py`;
  - **large teardrop** (6 topics), board "Sailor 3D · large teardrop", from `gen_3d_island_teardrop.py`;
  - **mid long** (4 topics), board "Sailor 3D · mid long", from `gen_3d_island_long.py`.

  Each shape's script reuses the large island's script and swaps only the shape-dependent parts, so a rule changed there applies to every island.

  Nothing in the apps yet.
- **Why 3D**: the user's call (2026-11-18): "we could do much better than 2d". The 2D zoom-in boards stay as reference; the 2D level-3 scroll and pinch board is archived on "Sailor map · archive".
- **Stack**: three.js on both apps (the user's call, 2026-11-18, over Filament: the same drawing on both, quickest): the web in a canvas, the phone in expo-gl's GLView. Pinned to 0.147 (the boards' version).
- **In the app (web, 2026-11-18, the user's call)**:
  - Home's map tiles open `/map/:subjectKey` (`pages/SubjectMapView`), in every look for now. Every subject shows the same dummy route (core `lib/sailorMap3d/demoRoute`): the four islands of the route board. This is to measure speed and feel; real data comes later.
  - **Core (`packages/core/src/lib/sailorMap3d`)** holds what the phone will reuse, as plain numbers: the islands' outlines and layouts (`islands`, `shapes`), and each island worked out (`model`: land height, river course and level, trail, footpaths, gem spots, plants, rocks).
  - **The drawing is shared** (`sailorMap3d/drawIsland`, three.js, in core since both apps use it): nothing in it needs the browser. Its glow and sparkle textures are made as pixels, and the height map the water reads is packed in 8-bit channels for the phone's GL.
  - **The phone's camera** is core's `sailorMap3d/camera` (MapCamera: move, pinch, turn, zoom and north buttons, glide to a tapped topic), driven by react-native-gesture-handler; the web keeps three.js's OrbitControls. Every gesture moves as a map app does (the user, 2026-11-18, after trying OrbitControls' easing: the map kept moving after the finger stopped, unpredictable): the ground touched stays exactly under the finger (found on the ground through the camera's real perspective); the finger stops, the map stops; let go while moving, it glides on and slows (let go still, no glide); any touch stops a glide; two fingers move it, zoom about the point between them and turn about it. Lifting fingers never moves it: two-finger updates with a finger lifted are left out; the finger left moves the map on from where it is; no glide after two fingers.
  - **The phone** (`app/map/[key].tsx`, `components/sailor/map3d/SailorMap3D.tsx`): every island stays drawn and animated in or out of view (the user, 2026-11-18: freezing those out of view made moving to another island lag), and each is made ready once built (shaders compiled, textures uploaded), not on first sight; one GLView, PCF shadows (VSM needs float textures), labels as native views: which ones show is worked out about ten times a second, their places every frame (a shared value, moved on the UI thread, laid out left to right so Arabic doesn't mirror them), the gem sheet a bottom sheet.
  - **Web** only draws the page: `components/sailor/map3d/SailorMap3D` (one scene, OrbitControls on its canvas). There's one scene with one sun whose shadows follow the view, and one camera on the standard controls on the scene's canvas. Islands are built by core's `islandBuilder`, as on the phone, while a loading note shows.
  - **Gestures**: one finger moves; two fingers pinch to zoom, move, and turn to rotate. The standard controls have no twist, so the page reads the fingers' turn itself.
  - **Tilt** (web, 2026-11-20, the user: from the top down to a low perspective):
    - a button under the compass steps through the usual view (50° from straight down, the user's call, 2026-11-20; was ~36°), straight down (about 7°) and a low perspective;
    - in development (the Design lab), the tilt, zoom and turn show beside the buttons, each on its own row;
    - ⌥/Alt + scroll on a trackpad tilts freely, as does a right-drag up or down;
    - the lowest is 65° from straight down, so the view's top edge still meets the sea and never the horizon (no sky is drawn);
    - the phone (2026-11-20): the same three views from core's camera (`MAP_TILT`, `nextTiltView`, `MapCamera.tiltStep`), the button under the compass; two fingers dragged up or down together tilt (the gesture's way decided as it starts: up or down with little spread or turn), else they move, zoom and turn as before.
  - **Section titles** (the user, 2026-11-20): zoomed out past 100 (the camera's distance), each section's title shows over its island with its number, instead of the topics' names. Topic names show from 18 up to 100. A title tapped glides in to its island, to 60. The name is the map config's (`name`; the demo route's four, the test form's field, renamed with New names). Both apps.
  - **Buttons** (zoom in, zoom out, compass, tilt): at the bottom of the screen on its end side (the user, 2026-11-20); on the phone above the collapsed deck.
  - **Tap a topic** (its name, or its area of the land) and the view glides in to it, close enough for its gems and their names (the user's call).
  - **Tap a gem** (or its name) and its item's sheet opens (the user's call). For now it holds dummy details: the name, topic and island, the state (learned, on the way, not started), a sample note, and 'Practise' and 'Open in the book', both marked soon.
  - **Trackpad**: Safari's turn gesture rotates the map. Chrome has no turn event, so there it's shift + scroll or a right-drag.
  - `[perf]` logs time each island and report frames per second every 5 s.
  - three.js is pinned to 0.147, the boards' version, so the approved look carries over. It's in its own chunk, loaded only on this page.
- **Look**: a soft illustrated cartoon style. The ground, cliff and mountain get smooth light. Trees, gems and rocks keep stepped cartoon light. Shadows are soft and light, never black.
- **Views**: far (the whole island), mid and near; drag to turn, pinch to zoom. Topic names show from far away; gem names only when close, near the centre of view.
- **Island model** (from the 2D work, still holds): islands are templates by nature (tropical first), shape, size (small 1–2 topics, mid 3–4, large 5–6) and side (left or right on the unit's route). A unit with more than 6 topics is split across two islands. The first and last islands have no bridge.
- **Shaping the land from the coastline**: a shape like the crescent isn't round about its centre (its bay cuts in), so measuring the land from the centre breaks. The crescent's land is shaped by its distance in from the coastline instead. The cliff wall, grass lip, rim trail, rocks and lighthouse follow the outline itself. It's needed for shapes with a bay or a long, narrow body (crescent, long), which would otherwise get uneven beaches. Shapes with no bay that are roughly round (cove island, teardrop) keep the simpler centre method.
- **Roadmap**: next, a whole unit with several islands in our shapes, left and right, joined by rope bridges; then interaction (tap a topic or a gem); then the other natures.

## User Story: Mid crescent island
- 4 topics (the mid size). The shape is the catalogue's crescent, widened so a mid island isn't too thin (about three quarters of the large one).
- The bay faces the screen edge (west for a left island) and the horns point up and down. The back is thick, and each horn tapers to a sandy point.
- **Lagoon**: the bay's water is shallow and calm, so it reads light turquoise up to the line between the horn tips. A tiny palm islet sits in it.
- **High back**: the cliff runs along the back, facing the open sea, about a quarter of the coast. The mountain stands behind it. The land slopes down toward the lagoon, and the horns stay low and beachy. Its mountain is a ridge along the back (the user, 2026-11-20: its top the island's edge shape): a crest following the coast a little inland (`peaks[].ridge`: the coast's span and how far in), its height peaking in a couple of gentle tops and tapering to nothing at its ends; made of soft tops packed along the crest, so its slopes have no creases.
- **River**: from the mountain's foot, hidden by its grove, over a small ledge, west into the lagoon.
- **Trail, topics and lighthouse**: the rim trail runs along the outer coast from horn to horn. The not-started topic sits on the south horn, and the lighthouse on the north horn.
- **Possible tweaks**, if wanted later: a deeper bay for a stronger crescent, and a smaller mountain.

## User Story: Large teardrop island
- 6 topics (large). A round body where the trail comes in and bridges land, narrowing to a pointed prow.
- **Facing**: the prow points sideways (east), so the default far view shows the teardrop in profile. Pointing north, it hid behind the mountain and the island read as round.
- **The prow**: the cliff runs along it, with the lighthouse on its point and the mountain behind it. The land is high at the prow and low at the round end.
- **Mountain with two tops** (the user's call): a second, lower peak beside the main one, with a saddle between. Both tops have snow, and nothing grows on either.
- **River ending in a lake** (the user's call): from the mountain's foot, over a ledge, into a round lake inland, not the sea. The lake has gently sloping banks (steep ones read as a crater), a sandy shore with palms, foam at its edge, and nothing growing in the water.
- **Possible tweak**: a sharper or longer prow.

## User Story: Mid long island
- 4 topics (mid). A narrow island, gently bent and leaning, pointed at both ends, lying across the view.
- **Trail**: it runs end to end along one side, in at one tip and out at the other (bridges land on the tips), with the topics in a row beside it. A row makes the learning order clear.
- **Ridge and hill**: a low cliff ridge along the middle of the other side, with a green grassy hill behind it. There's no rocky, snowy mountain, because the island is too narrow for one.
- **Stream**: from the hill's foot, over a small ledge, down to the beach. It's narrower than a river.
- **Lighthouse**: on one tip.
- **Open**: the trail crosses the stream with no footbridge yet.

## User Story: Islands on the route
- Board "Sailor 3D · route" on its own canvas page, from `design/kids-theme/gen_3d_route_board.py`. In order: the first island (cove), the crescent, the teardrop and the long island. They're laid out like the four islands of the 2D board "Sailor map · zoom in, tablet" (the unfinished-chart one): left, right, left, right going down. No bridges or main road for now (the user's calls).
- A right island with a bay is drawn mirrored, so its bay faces the right edge (the crescent here). Its sun is mirrored back, so the light comes from the same side on every island.
- Each island keeps its own scene from its own script, so its rules stay the same. Each sits at its place in one shared world, and every scene draws from one shared camera, so the islands stay sharp at any zoom.
- **Moving around** (the user's calls): swipe to move (with a gentle glide), pinch to zoom, and turn two fingers to rotate.
  - On a computer: drag or scroll to move, pinch or ctrl + scroll to zoom, and the trackpad's turn or shift + scroll to rotate.
  - **Pitfall**: on the design canvas, a pinch zooms the canvas itself unless it lands on the scene's own canvas element. So the route board takes gestures with the same camera controls the single-island boards use, on a canvas element, never on a separate layer with its own touch handling.
  - Buttons in the bar always work: zoom in, zoom out, and a compass that turns the map back to north (its needle follows the turn). On the design canvas, the page may take a pinch for its own zoom before the board sees it.
- **Performance** (the user's call): an island out of view is frozen (not animated, not drawn) until you move back to it. Shadows are redrawn only every few frames, since only the turning gems change them.
- **What shows by zoom** (like the single boards' zoom levels):
  - zoomed right out: no names (they crowd);
  - in between: topic names and footpaths;
  - zoomed in on an island: its gems;
  - closer still: the gems' names.
- **One sea**: the deep sea is the board's background colour. Each island's water shows only over its shallow shelf and fades into that same blue, and the deep seabed isn't drawn.
- **Pitfall**: seen at a slant, see-through water showed seabed lying nearer the island as a sand band on the side facing the camera. The water stays solid wherever seabed would show through it.
- **Lagoon**: the crescent's shallow lagoon stays inside the bay. It had spread past the horns as a pale area with a straight edge.

## User Story: Land, elevation and cliff
- The land tilts: full height along the cliff side, sloping across the island to just above the sea on the far side. It is never all one height.
- The cliff runs along about a third of the coast, on the high side, with a smooth fade at each end. Everywhere else the land rolls gently down to a wide beach, where bridges will land.
- The cliff is its own wall along the coast, not stepped ground. A rounded grass lip along its top hides the edge.
- Cliff face: wavy sandstone (the user's pick of three). One smooth wall where only the colour changes, in soft curving stripes that blend into each other, warmer at the top and cooler at the foot. The rounded "pillow" bands were rejected because they looked faceted. Rounded boulders are kept as an idea for forest or snowy natures.
- Grass blends into rock gradually as the ground steepens. Steepness is measured over a wide stretch of ground, never at a single point, so the edge doesn't follow the triangles as a sawtooth. Colour is never banded on the ground grid, which makes stripes.

## User Story: Mountain and river
- The mountain stands on the cliff's high edge: grey rock with a little snow at the top. Nothing grows on it.
- The river starts a little below the mountain's foot, not on its side or edge. A small grove of pines and bushes hides where it begins.
- A river never climbs: its level only ever goes down along its course, and never below the sea.
- It falls over a rock ledge beside «الإحصاء», with a churning pool and mist at the foot of the fall.
- After the fall it runs straight to the nearest open beach, not under the cliff. It crosses the sand and widens into a mouth in the sea. It never doubles back, and no dry riverbed is left past the water.

## User Story: Plants
- **Kinds**: pines, bushes with berries, flower patches and palms. Round trees were removed.
- **Spacing**: every plant needs its own room, sized to its crown, so trees don't grow into each other.
- **Palms**: on the sand only, never on grass or high ground. They grow in loose groves, with low tufts of beach grass between them so no bare patches are left.
- **Palm size**: palms were made smaller twice; the current size is the one the user approved. Their room shrinks with them.
- **Sway**: plants sway in the wind. Each palm frond waves gently on its own timing, its tip moving the most.
- **Kept clear**: no plants on the river, the main trail, the topics' footpaths and clearings, or the mountain.

## User Story: Topics and gems
- Each topic has its own area on the land: a slight tint, a soft darker border, and a paler, uncharted look for a topic not started yet.
- One trail runs around the island's rim. Each topic's footpath of stepping stones leaves the trail at its nearest point and curves in to the topic.
- Gems sit along the footpath on round stones: full, half or empty (a pale outline). They float gently and turn.
- **Gem look**: a cut gemstone with a flat top, a ring of facets and a point underneath. Glossy light, facets in lighter and darker purple, a soft glow and a star sparkle now and then. Half gems are lighter and slightly see-through.
- **Gem size**: 30% smaller than the first cut-gem version, the user's call.
- Removed: the little house (the lighthouse stays, set back from the cliff edge) and the topic switcher (topics keep their places on the map).

## User Story: Life and horizon
- Gulls circle slowly over the island and sea at different heights, mostly gliding with a few wing beats. Butterflies flutter low over the land and show only when zoomed in.
- The far horizon is set apart:
  - the sky deepens overhead and fades to a pale haze at the horizon;
  - the sea fades into the same haze;
  - soft clouds sit low on the horizon;
  - a slight darkening at the view's edges keeps the eye on the island.
- Grey rocks only in the water, never on the sand, and without shadows. Their blurred shadows read as dark holes.
- Still with reduced motion.

## User Story: Pitfalls found (keep fixed)
- **Holes by the beaches**: the water hides itself over land using a height map of the island. That map was read flipped north to south, so the water vanished in sea spots and showed the bare seabed as pits. The map must be read the same way round as the ground grid. When a hole is reported, check every layer (water, ground, cliff, river) before blaming the light.
- **Triangle zigzags**: stepped cartoon light on curved ground shows the triangles. That's why the ground, cliff and mountain use smooth light.
- **Slopes facing away from the sun**: kept from going too dark; the smooth light's darkest step is raised.
- **Stripes where the cliff fades**: the drop under the cliff edge is a short slope, wider than one grid cell.
- **Board code**: comments inside a generated line of code use `/* */`, never `//`, which once swallowed the rest of the line and blanked the scene.
- **Release builds** (2026-11-18): R8 shrinks the Android release build, and expo-gl's C++ calls `GLContext.flush()` by name, so expo-gl's classes are kept (`app.json` expo-build-properties `extraProguardRules`, and `android/app/proguard-rules.pro`); without it, opening the map closed the app. A failure while drawing stops the map and shows the no-3D message instead of closing the app.
- **Speed of building an island** (2026-11-18, the phone's dev build took 5–12 s an island, all on the JS thread): the coast-distance grid is stamped from the coast points (same field, 4–8× faster); the land height skips noise, the mountain and the river search where they're multiplied by nothing (same heights, 3–5× faster); the river distance is exact within 4 of the river (every use asks less). On the phone each island is shown whole once built (hidden gems and names too) and drawn once with shadows, so nothing compiles on first sight. A tap needs the finger to stay put (10 px), and the tapped ground comes from the camera's maths, not a ray against the land's triangles (that blocked the phone for seconds, set off by quick swipes). Slow frames (>150 ms) log where their time went (`[perf] map3d slow frame`). Drawing runs in steps (core's `drawIslandSteps`, pausing every few rows of the land and between parts; `drawIsland` runs them to the end, the web's way, the same island). Both apps (the phone first, the web the same at the user's call, 2026-11-19) build islands with core's `islandBuilder` from their frame loop, within about 10 ms a frame, so the map stays smooth while they appear. They keep built islands and their shared materials between visits (the last 8), so a second visit only prepares them for the new screen. They keep every island drawn and animated in or out of view, and find a tapped topic from where the tap's ray meets the ground's level, not from the land's triangles. Working out an island (its model) is still one go, a short hitch. A coarser land mesh on the phone stays the fallback if needed.

- **Rocks round an island** (2026-11-19, the user: better spread, grouped, varied sizes): in groups round the coast, a few more off the cliff than off the beaches. Each group is a big rock (1.3–2.2) with a few middling ones (0.6–1.1) and pebbles (0.2–0.5) round it, plus a few lone rocks. Each is stretched its own way, the bigger sunk deeper, in one of four tints over their grey. None touch, none sit in the shallows or at the river's mouth. Rocks now cast shadows.

## User Story: The sea
- The Sailor sea (the user's pick, 2026-11-20, over the flat page blue and the "island v2" board's sea, tried in the web's Design lab), drawn by core's `sailorMap3d/sea` on both apps: one plane under every island's shallows, following the view, its pattern fixed to the world. Deeper away from the islands, the shallows' own blue next to them so there's no seam; slow soft swells; sparse white "~" wave marks drifting, fading as the view draws back. They give a drag something to follow over open sea.
- No sky or horizon: the tilt stops short of it. A far haze is left out until the islands and their shallows take it too; on the sea alone, far islands looked pasted on.

## User Story: Map config
- Every option of the Design lab's test form is the map's own (the user, 2026-11-19), so the backend can later send one config per map (proposed: `specs/subject-map.d.ts`, `getSubjectMap`). The options are:
  - its sections in route order (up to 8);
  - each section's island shape and turn;
  - each topic's place on the island (by number), its name and its items;
  - each item's name and state.
- Core's `sailorMap3d/mapConfig` holds the type (`MapSectionConfig`) and `mapRoute`, which turns a config into what both apps draw. Islands are laid out left, right, left… going down, at least 19.5 apart down the route as before. A turned island is kept safe from its neighbours (the user, 2026-11-19, over a bigger fixed gap: it would have made every map long and sparse): each island is placed by its real outline, mirrored and turned as drawn, and moves further down until its shallows are at least 2 from every island's before it. That leaves open sea between them, measured from the shallows' outer edge, not the coast. The user's screenshot, 2026-11-20, showed 4 between coasts letting the shallows run together. Unturned maps stay as compact as they were. A section may give its own place and mirroring (the demo route does, to keep its look). The crescent's and long island's distance grid is only built when the drawing first needs it, so the layout's outline costs nothing.
- The demo route is such a config (`subjectMapConfig`), the same for every subject until the backend sends real ones; its output is unchanged.
- Both apps support every option:
  - a topic place left empty has no name, no gems, and a tap on its land doesn't glide to it;
  - a turned island turns whole (its shallows' shader with it);
  - the view's limits follow the route (`routeBounds`; on the phone, `MapCamera` takes them).

## User Story: Design lab: map test data
- The web only (the user, 2026-11-19: no Design lab on the phone). The Design lab menu only shows or hides the test form ("Map test form": Hidden / Shown, `lib/mapLab`). The form is its own view over the map (`components/sailor/map3d/MapLab`), open as it's shown; × folds it to its button.
- Shown, the map draws the test route made in the form instead of the demo route (a map config: core's `labRoute` adds only the made-up names). The form sets:
  - the number of sections (1–8);
  - each section's island shape (cove, crescent, teardrop or long);
  - its turn (0–345°, in 15° steps), the island turned about its middle for more variety of shapes. The turn is drawing-level (core's `drawIsland` `turn`, the shallows' shader turned back with it), so real routes can use it later;
  - its topics, each with its place on the island by number (two topics swap if one takes the other's place), its name, and its items (each a name and a state).
- Islands are laid out as the demo route: left and right in turn, going down. An unused place stays empty, with no name and no gems. The view's limits follow the route (`routeBounds`).
- Names are made up at random, from one word to five or six, so labels are seen at every length (Arabic or English, as the app). Edits apply with Apply. New names renames every topic and item and applies at once. The map is built again each time, reusing the islands it has kept. The test route is saved in the browser.
