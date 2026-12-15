# HACKNITR 8 image prompts (Gemini)

The art is built from separate layers, not one flat picture. Each element is generated alone and cut out, then the layers are stacked into the intro scene and the menu backdrop. Layers can be moved, swapped or rearranged without regenerating everything. Layout and animations don't change; only the art does.

## How to generate (read once)

1. **Use one Gemini chat for the whole kit.** Attach `New-Home.png` as a style reference in the first message. Paste the STYLE block at the start of every prompt.
2. **Cut-outs don't use a "transparent background".** Gemini paints a fake checkerboard instead. Each cut-out prompt asks for a flat chroma-key background that the subject never uses:
   - `#00FF00` pure green for subjects with no green
   - `#FF00FF` pure magenta for subjects that contain green (palms, rickshaw, greenery)

   The key colour is removed afterwards (remove.bg, Photoshop "Select > Color Range", or ask Claude Code).
3. **One subject per image.** Show it whole and centred, with about 8% empty margin on every side, nothing cropped, no ground shadow, no reflection, and no other objects.
4. **Use the same light everywhere:** a warm sun from the upper left, soft shading on the right side of every object. Consistent light is what makes separate layers look like one scene.
5. **Use the same camera for buildings:** a straight-on side view at eye level, no strong perspective. That way the strips can be lined up along one horizon.
6. **Use the largest size Gemini offers.** If an edge comes out soft or wobbly, regenerate with "crisp clean silhouette edge" added. Don't upscale a blurry result.
7. Save raw results to `public/intro/raw/<name>.png` (the names below). Claude Code cuts them out and exports `.webp` files into `public/`.

## STYLE (paste first, every time)

> Bold painted illustration in the style of modern video-game key art: cel-shaded with clean dark-purple outlines, smooth painterly gradients, crisp readable silhouettes, joyful daytime mood. Palette (provisional; replace with the exact hex values from Claude Design): sky cyan #3CC8EA, sun yellow #FFD24A, peach #FFB37A, deep purple #4B1F8F (outlines, shadows, ink), hot pink #FF5FA8, teal #22C3C3, white #FFFFFF, dark ink #1E0F3D. Warm sunlight from the upper left, soft purple-tinted shadows on the right. Original artwork. No text, no letters, no logos, no watermarks, no signatures, no real or recognisable people.

---

## A. Full-bleed layers (no cut-out)

### A1. `sky.png` — 16:9
> Wide 16:9 daytime sky only, nothing else: a cyan-to-turquoise gradient from top to middle, warming into golden yellow and soft peach near the bottom edge. Stylised painterly clouds in yellow and peach with purple-tinted undersides, heavier at the top and on the right. The left 40% of the frame stays calmer, with fewer and smaller clouds. A soft sun glow low in the centre-right. No birds, no ground, no buildings.

### A2. `river.png` — 21:9
> Wide 21:9 calm river surface seen from a low angle, filling the whole frame: water reflecting a cyan and golden sky, horizontal painted shimmer strokes in white, yellow and pink, darker purple-teal at the bottom edge. No objects, no boats, no shore.

---

## B. Cut-outs: buildings and landmarks (side view, one per image)

### B1. `temple.png` — 1:1, background #00FF00
> One ancient Odisha-style stone temple inspired by the Konark Sun Temple: a tall curved shikhara tower, carved stone wheels on the base, wide front steps, a small saffron flag on top. Warm sandstone in peach and orange with purple shadows. Straight side-on view, whole building visible and centred, flat base line. Background: flat solid pure green #00FF00, no gradient, no shadow on the background.

### B2. `bridge.png` — 21:9, background #00FF00
> One long steel cantilever truss bridge (inspired by the great river bridges of eastern India), straight side-on view spanning the whole width, lavender-purple steel with white highlights, a flat deck. Show only the bridge, with no water, no land and no vehicles. Background: flat solid pure green #00FF00.

### B3. `arch.png` — 3:4, background #00FF00
> One monumental sandstone ceremonial archway (a grand memorial gate), peach and salmon stone with purple shadows, straight front view, whole structure centred. Background: flat solid pure green #00FF00.

### B4. `palace.png` — 4:3, background #00FF00
> One grand white-marble domed palace with a large central dome, four smaller corner domes and arched windows, tinted pale pink and lavender by the sunlight, straight front view, whole building centred. Background: flat solid pure green #00FF00.

### B5. `skyline.png` — 21:9, background #00FF00
> A distant skyline strip of an Indian river city in Odisha, matching a scene with a Konark-style sandstone temple, a white domed palace, a sandstone memorial arch and a steel truss bridge. From left to right, a varied, rhythmic silhouette: clusters of small Odisha temple spires (curved shikhara towers with round amalaka tops), a couple of white domes with small minarets, a clock tower, mid-rise apartment blocks with rooftop water tanks, a few modern glass towers (not too tall, nothing taller than 40% of the image height), scattered coconut palm tops between buildings, and low hills peeking behind on the far left and right. Painted as flat, solid, opaque shapes in soft lavender, pale pink and peach (distance colours), very light purple outlines, small pale-yellow lit windows. All buildings stand on one perfectly flat, straight base line along the bottom edge. Wide 21:9 strip, straight side-on view, no perspective. NO mist, NO glow, NO haze, NO transparency, NO fog at the base — every shape has a crisp clean edge (the build script adds the distance fade). No water, no ground, no sky, no clouds, no birds, no text. Background: flat solid pure green #00FF00, no gradient.

---

## C. Cut-outs: foreground and props

### C1. `promenade.png` — 21:9, background #FF00FF
> A riverside promenade strip seen from the front: a white stone balustrade railing with posts, running the full width, with a paved walkway in front of it in warm peach tones and purple shadows. Small flowering shrubs at both ends. Show only this strip, with no sky and no water. Background: flat solid pure magenta #FF00FF.

### C2. `palm-left.png` — 9:16, background #FF00FF
> One tall coconut palm tree leaning to the right, with a full lush crown of fronds painted in purple, magenta and teal-green with yellow sun highlights, a curved textured trunk. The whole tree is visible, roots cut flat at the bottom. Background: flat solid pure magenta #FF00FF.

### C3. `palm-right.png` — 9:16, background #FF00FF
> One medium coconut palm tree leaning to the left, crown of fronds in purple and teal-green with yellow highlights, slimmer than a big palm, the whole tree visible, flat base. Background: flat solid pure magenta #FF00FF.

### C4. `bush-cluster.png` — 16:9, background #FF00FF
> A wide low cluster of tropical bushes and flowering shrubs, teal-green and purple leaves with pink and yellow flowers, flat bottom edge. Background: flat solid pure magenta #FF00FF.

### C5. `rickshaw.png` — 4:3, background #FF00FF
> One Indian auto-rickshaw seen in a three-quarter front view, yellow roof, green body, chrome details, a stylised faceless driver silhouette inside, wheels fully visible. Background: flat solid pure magenta #FF00FF.

### C6. `metro.png` — 21:9, background #00FF00
> One short modern metro train (three carriages) on an elevated track section, straight side-on view, white body with purple and pink stripes, glowing windows, the whole train and track visible. Background: flat solid pure green #00FF00.

### C7. `clouds.png` — 16:9, background #00FF00
> Four separate stylised painted clouds spread apart with clear space between them, golden yellow and peach with purple undersides, matching the sky. Background: flat solid pure green #00FF00.

### C8. `birds.png` — 16:9, background #FFFFFF
> A small flock of five simple flying bird silhouettes in deep purple #4B1F8F, spaced apart, varied wing poses. Background: flat solid pure white #FFFFFF.

---

## D. Gallery tiles (full images, no cut-out) — 1:1 each

Same STYLE, with stylised faces (no real people):

- `gallery-1.png` **Night Shift:** a hackathon hall in the evening, rows of glowing laptops, students as stylised figures, purple room lit with pink and cyan screen light.
- `gallery-2.png` **The Crew:** five friends with arms around each other on the riverside promenade, cyan sky and yellow sun behind, seen from behind.
- `gallery-3.png` **Build Mode:** close-up of hands on a keyboard and a monitor of abstract colourful code shapes, teal and pink glow.
- `gallery-4.png` **City Lights:** the city skyline and bridge at golden hour from a hill, warm windows lighting up.
- `gallery-5.png` **Idea in Motion:** a whiteboard full of sketches and arrows, a glowing yellow light bulb, a stylised figure from behind.
- `gallery-6.png` **After Hours:** a rooftop at sunrise, two stylised figures with laptops and chai, peach and cyan sky.

---

## Not for Gemini

- **Wordmark** (`logo.svg` + `mask.svg`): has to be vector, so make it in Claude Design. Image models can't produce clean SVG or reliable lettering.
- **Map pins and UI icons:** already drawn in code.

## How the layers stack (back to front)

**Intro scene:** sky → clouds → skyline → bridge → arch + palace → river → temple → promenade → bushes → palms → rickshaw → birds. Keep rich detail around 72% across, 50% down: the zoom starts inside the stem of the "I" there.

**Menu backdrop:** the same layers rearranged. Keep the left 40% to sky, river and a low promenade only, with no tall landmarks, so the menu text stays readable. Put the landmarks, metro and rickshaw on the right.
