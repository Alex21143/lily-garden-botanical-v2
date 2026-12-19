PUT YOUR PHOTOS HERE
====================

1. Copy your photos into this folder (e.g. beach-day.jpg).
   Tip: short names, no spaces, lower-case: GitHub Pages is case-sensitive.
2. Open js/config.js and list them under gallery.photos, for example:

     { src: "assets/images/beach-day.jpg", caption: "Sunburnt and happy",
       date: "June 2026", category: "Adventures", order: 4 },

   category  → groups photos into tabs (optional)
   order     → lower numbers appear first (optional)
   enabled: false → hides a photo without deleting it (optional)

3. Timeline photos go in timeline.moments[].photo (they can reuse these files).

Recommended: JPG or WEBP, about 1600 px wide, under ~500 KB each.

placeholder-1.svg ... placeholder-8.svg are only stand-ins. Delete them
once your own photos are in config.js.

About "＋ Add photos (this browser only)" in the gallery:
photos added that way are stored ONLY in that one browser (IndexedDB).
They are NOT saved into this folder and will NOT appear on GitHub Pages
or on anyone else's device. Use it for quick previews; for the real
website, copy the files here and list them in config.js.
