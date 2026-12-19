# 🌸 A Year in Bloom: An Immersive 3D Lily Garden (v2 · botanical realism)

This is a hand-built 3D lily garden website made for one special person.

The visitor can:
- walk through the garden at any time from dawn to a starry night,
- follow a small hidden story,
- browse a photo gallery,
- play seven games,
- read a letter, answer one final question and watch a cinematic ending.

It's **plain HTML, CSS and JavaScript**, plus **Three.js** for the 3D.
There's no framework, no build step, no database and no backend.
Everything personal lives in **one file: `js/config.js`**.

---

## Botanical realism & environmental polish (this version)

This is a copy of the visual-refined version with a second, focused realism pass. **No features were added or removed**, and `js/config.js` (all personal text, gallery and music settings) is byte-for-byte the same as before.

**Fixed: the large white polygon in the grass.** It came from the drifting petals. Each petal respawned anywhere within 11 m of the camera, so one could pass right beside or through the eye. A 10 cm petal that close fills a big part of the screen and, with its old strong glow, reads as a flat white shape. Petals now respawn at least 1.8 m to the side and are pushed back out if they drift within about 1.3 m. They also shrink as they get close and glow much less. The ground-mist sprites had a related edge problem: their soft blobs were clipped by the texture border, which can show as a pale rectangle. Their edges now fade to nothing, and a mist bank thins out as you walk into it. A test walks the whole path and measures how close the nearest petal gets (see Testing).

**Lilies.** New petal shape built from a smooth outline curve: rounded base, broad middle and a tapered tip. The petals have a gentle backward curl, a midrib groove, slightly rolled edges and a soft ruffle only on the margins, and the inner and outer petals overlap. Slender filaments carry balanced anthers, and the style ends in a three-lobed stigma. Petals glow less in daylight so they read as soft rather than plastic. Each flower head now sways and nods on its own rhythm. The five varieties and their config options are unchanged.

**Grass & ground.** Grass is now tufts of 7–9 thin, curved blades with soft tips and varied height, colour and lean. Underneath are clover patches, leafy rosettes, fallen petals and bare-soil patches. Everything is instanced. The path stays clear.

**Butterflies.** They are about 12–16 cm across, in proportion with the lilies. Each has shaped fore and hind wings with veins and edge spots, a body, head and clubbed antennae. They flap at different speeds, glide now and then, bob gently, hover above the flowers and keep a little distance from the camera. Their click areas are the same size as before, so the games and the golden butterfly trail work as they did.

**Trees.** Foliage now grows in clumps around the branch tips, and each crown leans a little to one side with a few gaps. The silhouettes are less round. The oak, poplar, cypress, willow and cherry shapes are all kept.

**Lamps & props.** The lamps have a turned base and slender post, a glass lantern with a small warm flame and a domed cap. They are lit only at dusk and night, or when you click them. The pond-rim stones are now smooth instead of faceted, the bench has softened edges, and the arch has round posts. Path stones have rounded shoulders and sit in a ring of packed soil, with a contact shadow.

**Light & camera.** The sunburst is now a few soft beams instead of many thin spokes. Light shafts, sun glow, golden-hour exposure and the daytime flower glow are all lower, so the foreground flowers don't wash out. The pink, lavender and golden mood is kept. The walking "breath" bob is about three times smaller. The near clipping plane was raised slightly, and the large showcase lilies stand a little farther from the path so the camera never brushes them.

**Performance.** All new ground detail is instanced, and the quality presets scale it. On the high preset the scene is about 2.2 M triangles, compared with 1.7 M before. Medium and low use lighter grass, fewer ground plants and simpler flower centres. Adaptive resolution, the 2D fallback and reduced motion are unchanged.

### Earlier: visual-refined pass

That pass was a visual polish of v2. It changes how the garden looks and keeps every feature, setting and personal text from v2.

**Lilies**
- Each flower has six botanical tepals: three broad inner ones with wavy edges and three narrower outer ones.
- The tepals rise steeply from a deep throat, sweep outward, then curl back to long pointed tips.
- Long stamens reach out of the flower carrying pollen-dusted anthers, and the style ends in a three-lobed stigma.
- Heads nod outward on short stems, so the field shows the classic three-quarter lily silhouette instead of flat stars.
- Petals are painted per pixel: a soft gradient from a coloured centre band to pale edges, a green throat and nectar line, faint veins and raised freckles.
- Lighting: warm light glows through the petals and a silky sheen picks up the sky colour at their edges.
- Five varieties: **Pink Stargazer**, **White Oriental**, **Soft Peach**, **White & Pink Hybrid** and **Deep Pink** (`environment.lilyVarieties`).
- Opening stages range from buds and young trumpets to open and fully curled-back flowers.
- Large, detailed "hero" lilies frame the start of the path.

**Flower field**
- Flowers grow in natural clusters placed by a soft density map, with meadow gaps between clusters.
- Neighbouring clusters share a colour, forming colour drifts, and each cluster has its own height and bloom stage.
- The grass grows in tufts and lighter, darker or drier patches. It's lit like the ground, so the old dark spikes are gone.
- Wildflowers are scattered through the grass, and the ground has a detailed texture.

**Trees and background**
- Trees are generated with real branch structures and leafy canopies, in five kinds: oak, poplar, cypress, willow and flowering cherry.
- There are three shape variations per kind, with small colour differences between trees.
- Layers create depth: foreground lilies, midground trees, distant trees, then three mountain ridges that fade into haze.
- Distant objects are softer and paler (atmospheric perspective).
- The old tree by the path and the tree in the secret glade use the same branch-and-leaf method. The garden arch is now covered in small climbing roses and leaves.

**Path**
- The path is made of irregular, slightly domed stones with mossy edges and a stone texture.
- Stones vary in size, rotation and spacing, with occasional pairs and small pebbles.
- Each stone has a soft contact shadow.
- A few stones glow gently, mostly at dusk and night.

**Welcome screen**
- The text now sits over the sky, so the path, flowers and horizon stay visible below it.
- The layout has a clearer hierarchy, more spacing, soft text shadows and a borderless scrim behind the text instead of a box.
- The buttons are more refined glass, with a soft glow and gentle hover and press feedback.
- The camera opens at eye level at the start of the path, with lilies in the foreground.

**Lighting**
- Fog is a little lighter, so the garden looks less washed out while keeping the pink and lavender mood.
- Soft light shafts appear when the sun is low.
- At night, lanterns cast warm pools of light (dynamic lights on high and medium quality), and fireflies have a soft halo.

## Contents

1. [What's new in v2](#1-whats-new-in-v2)
2. [Run it locally](#2-run-it-locally)
3. [Make it yours (checklist)](#3-make-it-yours-checklist)
4. [Photos & categories](#4-photos--categories)
5. [Music & ambient sound](#5-music--ambient-sound)
6. [The secret garden story](#6-the-secret-garden-story)
7. [Everything you can change in `config.js`](#7-everything-you-can-change-in-configjs)
8. [Performance & mobile](#8-performance--mobile)
9. [Deploy to GitHub Pages](#9-deploy-to-github-pages)
10. [Troubleshooting](#10-troubleshooting)
11. [Project structure](#11-project-structure)
12. [Testing & known limitations](#12-testing--known-limitations)

---

## 1. What's new in v2

**1. More realistic lilies**
- Petals are pointed and lance-shaped, curl back at the tips, and have cupped edges, a midrib groove and gently ruffled edges.
- Each petal is slightly different in length, curl and twist.
- Each flower has curved stamens with pollen-dusted anthers, a three-lobed stigma and a green nectar line.
- There are five plant shapes, from young trumpet-shaped flowers to fully curled-back ones. Neighbouring flowers bloom at similar stages, and every flower gets a small colour variation of its own.
- Sunlight now glows through the petals when you look toward the sun.
- Wind gusts roll across the field in visible waves.

**2. Cinematic environment**
- There are six lighting moods: dawn, morning, golden hour, sunset, twilight and starry night. Each section blends smoothly into its mood.
- The sky has sun rays, a halo, clouds, stars and a faint milky band at night.
- Added scenery: layered distant mountains, drifting ground mist, a pond with lily pads, a stone bench, an old tree, and lanterns that light up at dusk.
- Pollen floats by day and fireflies come out at night.

**3. Gallery upgrade**
- Polaroids look more realistic: paper texture, tape, a gloss highlight and a slight curl.
- Photos can be grouped into **categories**, with smooth transitions between them.
- Photos have an **order** and can be turned off with **enabled: false**.
- Clicking a photo **zooms it out from its card** into the viewer.
- The viewer has previous/next buttons and works with swipe and the keyboard. There's a cinematic slideshow and a **background blur** toggle.
- There are **temporary browser uploads**, clearly labelled. See section 4.

**4. Secret garden story**
- There's a **Garden Journal** (📖) with 29 pages in six chapters, unlocked by exploring:
  - **Petal milestones:** collecting petals unlocks short messages.
  - **Lily memories:** each special lily reveals one.
  - **Heart fragments:** one for each hidden heart.
  - **Hidden notes:** three, found by the bench, under the old tree and beside a lantern.
  - **The Golden Lily** and **the time capsule**.
  - **Game pages:** one for each finished game.
  - **The Secret Glade:** finishing all seven games opens a glade behind the arch, and the camera flies there.
- New pages announce themselves with a small "new page" card.
- Lanterns can be lit, and lighting every one is a small secret of its own.

**5. Cinematic ending**
- The playful "Let me think…" button still dodges and teases.
- After **Yes**, the interface fades and the camera rises over the garden.
- Lanterns and lilies glow, petals fall, and the music crossfades into a finale track.
- An envelope rises and opens, and the letter is revealed line by line.
- A final message then appears over the garden.
- The visitor can skip the sequence at any point, re-read the letter, replay from the start or go back to the garden.

**6. Music & ambient audio**
- The playlist has previous/next and smooth crossfades.
- The sound panel shows the track title and artist, plus a small visualizer.
- Volume and mute work on iPhone too, because they're handled by Web Audio.
- A missing file is skipped automatically.
- **Generated** nature sounds change with the time of day: wind, birds by day, crickets at night.
- Music still starts **only** after Enter.

**7. Mobile & performance**
- Touch controls: drag to look around, pinch or two-finger drag to walk.
- Tap targets are larger, and the sound panel becomes a bottom sheet on phones. Gallery swipes work, including swiping down to close the viewer.
- Phones use a separate quality setting (`performance.mobileQuality`).
- **Adaptive resolution:** sharpness goes up or down automatically to keep the frame rate smooth.
- The garden pauses while a game or the photo viewer is open.
- If a low-memory device **loses its graphics context**, the site switches to the painted garden instead of freezing.
- All GPU resources are cleaned up when the page closes.

**Extras**
- An optional **dedication** that appears only on a chosen date.
- An optional **"days together" counter**.
- **Replay from the start** that keeps saved progress. Reset is a separate, explicit button.
- **Config validation:** a mistake in an optional setting never crashes the site. While you run it locally, a small **"⚠ setup notes"** badge explains what to fix. Visitors on the published site never see it.

---

## 2. Run it locally

The site uses JavaScript modules, so it needs a tiny local server. If you double-click `index.html`, the page shows a friendly reminder instead.

### Option A: VS Code + Live Server (recommended)

1. Open the `lily-garden-botanical-v2` folder in VS Code (**File → Open Folder…**).
2. Install the **Live Server** extension by Ritwick Dey. VS Code suggests it automatically.
3. Right-click `index.html` and choose **Open with Live Server**, or click **Go Live** in the status bar.
4. The site opens at `http://127.0.0.1:5500/`.

Live Server reloads the page every time you save, so edits to `config.js` show up immediately.

### Option B: Any static server

```bash
cd lily-garden-botanical-v2
python3 -m http.server 8000      # then open http://localhost:8000
```

No `npm install` is needed. Three.js and the fonts are bundled, so everything works offline.

---

## 3. Make it yours (checklist)

Open **`js/config.js`**. Every setting has a comment.

- [ ] `site`: names and year
- [ ] `welcome`: entrance text
- [ ] `dedication` (optional): a message for one special date
- [ ] `relationship.startDate` (optional): turns on the day counter
- [ ] `garden.lilyMessages`: six `{ title, message }` memories
- [ ] `garden.specialLily`: the Golden Lily note
- [ ] `story`: petal milestones, heart fragments, hidden notes, game fragments, secret glade
- [ ] `gallery.photos`: your photos, captions, dates, categories, order
- [ ] `timeline.moments`
- [ ] `letter`
- [ ] `finale`: the question, the playful replies, `endingLetter`, the closing line
- [ ] `games`: win messages and the nine flower messages
- [ ] `surprises`: time capsule, Easter eggs, lantern whispers
- [ ] `music.tracks` and `music.finaleTrack`

> 💡 **Testing tips**
> - Click the 🌸 counter at the top right for **Replay from the start**, which keeps your progress, or **Reset progress**, which starts completely fresh.
> - Add `?dedication=1` to the address to preview the dedication on any day.

---

## 4. Photos & categories

1. Copy your photos into **`assets/images/`**.
2. List them in `config.js`:

```js
photos: [
  { src: "assets/images/first-date.jpg", caption: "The day it all started", date: "January 2026", category: "Firsts", order: 1 },
  { src: "assets/images/beach.jpg",      caption: "Sunburnt and happy",     category: "Adventures", order: 2 },
  { src: "assets/images/blurry.jpg",     caption: "Maybe later",            enabled: false },   // hidden
],
```

- **category** creates the tabs above the gallery. An "All" tab is added automatically.
- **order** sorts the photos, lowest first.
- **enabled: false** hides a photo without deleting it.
- Memory Match uses the first 6 photos. The Photo Puzzle lets the visitor choose any of them.
- Keep photos around 1600 px wide, under ~500 KB each.
- File names are case-sensitive on GitHub Pages.

### ⚠ Temporary browser uploads vs. permanent photos

The gallery's **＋ Add photos (this browser only)** button is for quick previews:

- Photos added this way are stored **only in that one browser** (IndexedDB) and are marked *"Temporary · this browser"*. They survive a reload on that device.
- They are **not** copied into `assets/images/`, **not** included when you upload the project to GitHub, and **not** visible to anyone else.
- You can edit a temporary photo's caption by clicking it, and remove it with ✕.
- **To make a photo permanent:** copy the file into `assets/images/` and add it to `config.js`.
- To hide the button completely, set `gallery.allowBrowserUploads: false`.

---

## 5. Music & ambient sound

```js
music: {
  tracks: [
    { src: "assets/music/our-song.mp3", title: "Our Song", artist: "The Band" },
    { src: "assets/music/second.mp3",   title: "Second Song" },
  ],
  finaleTrack: { src: "assets/music/finale.mp3", title: "Another Year" },  // "" = keep the playlist
  volume: 0.55, crossfadeSeconds: 3, shuffle: false, showVisualizer: true,
  ambientNature: true, ambientVolume: 0.25,
  ambience: { wind: true, birds: true, insects: true },
}
```

- The four MP3s included are gentle placeholder melodies generated for this project. Replace them freely.
- The ♪ panel has previous / play-pause / next, the track title, volume, mute and a **Nature sounds** switch.
- The nature sounds follow the lighting: birdsong at dawn and in the morning, then crickets from sunset into the night.
- If a track is missing, it's skipped and logged in the console. If none exist, the panel shows a hint and the site keeps working.

---

## 6. The secret garden story

Each discovery adds a page to the **Garden Journal** (📖 at the top right). Locked pages show a gentle hint.

| Discovery | Where | Unlocks |
|---|---|---|
| Glowing petals | floating along the path | messages at 3, 8 and 15 petals (`story.petalMilestones`) |
| Glowing lilies | six, beside the path | a memory each (`garden.lilyMessages`) |
| Hidden hearts | seven, low among the flowers | a story fragment each (`story.heartFragments`) |
| Folded notes | on the bench, under the old tree, beside a lantern | `story.hiddenNotes` |
| The Golden Lily & time capsule | under the arch at the end of the path | `garden.specialLily`, `surprises.timeCapsule` |
| Games | Games tab | one page each (`story.gameFragments`) |
| All seven games | | **The Secret Glade** behind the arch: the camera flies there and its heart holds `story.secretScene` |

---

## 7. Everything you can change in `config.js`

| Section | What it controls |
|---|---|
| `site`, `welcome` | Title, names, entrance text and buttons |
| `dedication` | Date (`"MM-DD"` yearly or `"YYYY-MM-DD"` once), title, message |
| `relationship` | `startDate` and label for the day counter |
| `garden` | Lily memories, the Golden Lily, petal counter label |
| `story` | Journal title, petal milestones, heart fragments, hidden notes, game fragments, secret glade |
| `gallery` | Photos (src, caption, date, category, order, enabled), slideshow speed, blur, uploads on/off |
| `timeline` | Moments |
| `letter` | The letter section |
| `finale` | Question, Yes button, playful "No" button and replies, ending letter, signature, P.S., closing line, Skip/Replay labels |
| `games` | All game messages, petal game length/target, butterfly catches, flower messages, Secret Bloom |
| `surprises` | Time capsule, Easter eggs, lantern whispers |
| `music` | Playlist, finale track, volume, fades, crossfade, shuffle, visualizer, nature sounds |
| `colors` | Interface colours |
| `environment` | Quality, flower density, wind, shadows, butterflies, falling petals, lanterns, scenery, transition speed, petal translucency, **lily varieties & colours**, **mood per section** |
| `performance` | Desktop quality, mobile quality, adaptive resolution, target fps |
| `animation` | Reduced motion, letter speed, camera glides, cinematic ending on/off |

---

## 8. Performance & mobile

- **Quality presets:** `high`, `medium` and `low`. Choose one in `performance.desktopQuality` / `performance.mobileQuality` (or the older `environment.quality`). To force one while testing, add **`?quality=low`** (or `medium` / `high`) to the address.
- **Adaptive resolution** (`performance.adaptiveResolution`) watches the frame rate and adjusts sharpness to stay smooth. It turns shadows off only as a last resort.
- **Weak or low-memory devices** automatically get the low preset: fewer flowers, particles and butterflies, and smaller textures.
- **Reduced motion:** the site follows the device setting. Camera flights become instant and particles are calmer. Set `animation.reduceMotion` to override.
- **No WebGL?** A painted 2D garden appears and every game, note, lantern and the ending still work. To preview it, add `?no3d` to the address.

---

## 9. Deploy to GitHub Pages

> Test locally first. Nothing has been pushed anywhere.

```bash
cd lily-garden-botanical-v2
git init
git add .
git commit -m "A Year in Bloom 🌸"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/year-in-bloom.git
git push -u origin main
```

Then turn on Pages:
1. In the repository, go to **Settings → Pages**.
2. Set **Source** to *Deploy from a branch*.
3. Set **Branch** to `main`, choose the **/ (root)** folder, and click **Save**.

After a minute, the site is live at `https://YOUR-USERNAME.github.io/year-in-bloom/`. All paths are relative, so it works in that sub-folder.

A public repository means anyone with the link can see your photos.

---

## 10. Troubleshooting

| Problem | Fix |
|---|---|
| "This garden needs a tiny local server" | Use Live Server (section 2). |
| Stuck on "Planting the garden…" with a *typo* message | A missing comma or quote in `config.js`. The message names the line. |
| "⚠ setup notes" badge | Click it: it lists optional settings that were ignored and why. |
| A photo shows "Photo missing" | Check the path and capitalisation. |
| No music | Check the file names in `music.tracks`. Use the ♪ panel → Play. |
| Slow on an old phone | `performance.mobileQuality: "low"` or a lower `environment.flowerDensity`. |
| Uploaded photos missing on GitHub | Expected: uploads are browser-only. See section 4. |
| Start over | 🌸 counter → **Reset progress**. To replay without losing progress, choose **Replay from the start**. |

---

## 11. Project structure

```
lily-garden-botanical-v2/
├── index.html
├── README.md · .gitignore · .vscode/ (Live Server settings)
├── css/
│   ├── styles.css        liquid-glass design system, sections, modals
│   ├── animations.css    keyframes + reduced-motion rules
│   ├── games.css         game hub and games
│   ├── experience.css    gallery v2, music player, journal, ending, extras   (new)
│   └── responsive.css    tablet & phone layouts
├── js/
│   ├── config.js         ⭐ EVERYTHING YOU EDIT
│   ├── config-validate.js  defaults + friendly validation (new)
│   ├── main.js           boots everything
│   ├── garden3d.js       Three.js scene, moods, story objects, ending camera
│   ├── scenery.js        trees, mountains, stone path, wildflowers, light shafts
│   ├── flora.js          grass tufts, clover, rosettes, butterflies, garden lamps (botanical v2)
│   ├── lily-geometry.js  procedural botanical lilies (v4) and per-pixel petal textures
│   ├── fallback-garden.js  painted garden (no WebGL / context loss)
│   ├── story.js          Garden Journal & story progression (new)
│   ├── gallery.js        polaroids, categories, viewer, browser uploads
│   ├── music.js          playlist, crossfades, visualizer, nature sounds
│   ├── finale.js         final question + cinematic ending
│   ├── interactions.js   garden events, HUD, surprises, Easter eggs
│   ├── navigation.js · memories.js · letter.js · progress.js · utils.js
│   └── games/            index.js + the seven games
├── vendor/three.module.min.js   Three.js r187 (MIT), bundled for offline use
└── assets/
    ├── images/   your photos (placeholders included)
    ├── music/    your MP3s (4 placeholder tracks included)
    └── fonts/    Cormorant Garamond, Jost, Pinyon Script (SIL OFL)
```

---

## 12. Testing & known limitations

### Automated tests that were actually run (botanical v2)

All of these ran on this exact code in headless Chrome with software WebGL (SwiftShader), at 1280×800 and at 390×844 with touch.

- **Syntax:** every JavaScript module (including the new `js/flora.js`) parsed with esbuild, with no errors.
- **Asset references:** every path in HTML, CSS and JS exists. The only flagged names are two examples inside comments in `config.js` and two `#id` fragments inside inline SVG data in the CSS.
- **Existing suites, re-run unchanged: 98 / 98 passed.**
  - Core suite: 67 / 67. Garden clicks, journal, moods and sound, gallery (categories, uploads, viewer, slideshow), playlist, all 7 games, Secret Bloom, letter, Yes/No, full ending, Skip, Replay, persistence, adaptive resolution, 2D fallback, no 404s, no JavaScript errors.
  - Variants & mobile: 29 / 29. Broken config, personal config, no-WebGL garden, reduced-motion ending, phone touch targets, drag/pinch, viewer swipe, maze pad, phone ending.
  - Edge checks: 2 / 2. Config typo message, and the file:// reminder.
- **New geometry check.** Every mesh in the scene was scanned for non-finite positions and normals, out-of-range indices, indices that aren't a multiple of 3, more than 5 % zero-area triangles, and non-finite instance matrices. **Result: 0 problems** on high, medium and low. The previous version had 3 meshes with zero-area triangles: the time-capsule jar, a rose-blossom fan and the old butterfly body. These are fixed or replaced.
- **New near-camera check (the white-polygon bug).** The test walks the whole path from z = 13 to z = −28 in 103 rendered frames and measures how close any visible falling petal and any butterfly get to the camera.

  | | previous version | botanical v2 |
  |---|---|---|
  | closest falling petal | 0.55 m | 1.27 m |
  | largest petal on screen | 18.7 % of screen height | 5.8 % |
  | closest butterfly | 0.11 m | 0.89 m |

- **Triangle budget** (whole scene, high preset): 1.68 M before → 2.19 M now. Medium measured 1.67 M and low 0.75 M before the final trim of flower centres and ground cover, so both are now a little lower.

### Manual visual checks (screenshots reviewed, not automated)

- **Botanical v2:**
  - walking views along the whole path;
  - all six moods (dawn, morning, golden, sunset, twilight, night);
  - lily varieties next to the previous version;
  - butterfly close-ups, grass and ground cover, stone path, and a lamp at night;
  - the phone garden on the low preset, golden and night.
- **Visual-refined pass, compared with the previous version's screenshots:**
  - welcome screen on desktop and phone;
  - the garden in golden hour, morning, sunset and night;
  - lily close-ups (front, side and top views);
  - the arch and secret glade, the envelope and the final screen.
- **Earlier checks (v2):**

- Garden in golden, morning, twilight and night moods.
- Journal, discovery card, Secret Glade, envelope and final screen.
- Gallery, music panel, setup notes.
- Phone layouts for welcome, garden, gallery, viewer, sound panel, journal, envelope and final screen.

### Known limitations

- **Frame rate was not measured on a real GPU or phone.** The test machine has no graphics card, so the frame rate there is not representative. Adaptive resolution is built in, but please try the site on your own phone and laptop. If it's slow, use `?quality=low` or `performance.mobileQuality: "low"`.
- **Safari / iOS were not tested.** The code uses standard features (WebGL, ES modules, Web Audio, IndexedDB, `backdrop-filter`), but please check on an iPhone. iOS always needs one tap before audio plays, which Enter provides.
- **Realism:** flowers, trees and scenery are generated in code, without photo-scanned models or textures. That keeps the site at about 5 MB and fast on phones.
  - Up close the lilies read clearly as lilies, but they are still stylised-realistic.
  - Tree leaves are textured cards, which look best at mid and long distance. The canopies are clumpier now, but they are still cards.
  - Butterflies are seen mostly from above or the side. From exactly eye level, their wings can look thin for a moment, as real ones do.
  - Depth of field and bloom post-processing are intentionally left out; fog, haze and light give the depth instead.
- **Performance cost of the polish:** botanical v2 adds about 30 % more triangles on the high preset (grass tufts and ground cover). The medium preset is now about as heavy as the old high preset. The new trees, wildflowers, hero lilies and lantern lights also add work for the graphics card. The low preset turns off light shafts and lantern lights and thins out trees and flowers. Frame rate was still not measured on real hardware.
- **Browser uploads** stay on one device only (by design, with no backend).
- The **placeholder music** is simple generated melody, so replace it with real songs.
- Progress is saved per browser (localStorage) and doesn't sync between devices.

Made with Three.js, plain JavaScript and a lot of lilies. 🌷
