/* =====================================================================
   A YEAR IN BLOOM: SITE CONFIGURATION
   ---------------------------------------------------------------------
   This is the ONLY file you need to edit to personalise the website.

   • Text: change anything between the quotes "like this".
   • Photos: drop your files into  assets/images/  and point to them
     here, e.g.  src: "assets/images/beach-day.jpg"
   • Music: drop MP3s into  assets/music/  and list them in  music.tracks.
   • Missing image or song? The site keeps working and shows a soft
     placeholder instead, so you can never "break" it.
   • Every setting marked (optional) can be deleted or left empty.
     A wrong optional value never crashes the site. When you run it
     locally, a small "Setup notes" badge appears in the bottom-left
     corner explaining what to fix. Visitors on the published site never
     see it.

   Tip: keep the commas at the end of each line. If the page shows a
   "typo" message, it names the line with the missing comma or quote.
   ===================================================================== */

export const CONFIG = {

  /* ---------------------------------------------------------------
     1. BASICS
     --------------------------------------------------------------- */
  site: {
    title: "A Year in Bloom",                 // Browser tab + welcome title
    recipientName: "Ellie",                   // Who this garden is for
    senderName: "Sam",                        // You (used to sign the letter)
    year: "2026",                             // The year you are celebrating
    nextYear: "2027",
  },

  /* ---------------------------------------------------------------
     2. WELCOME / ENTRANCE SCREEN
     --------------------------------------------------------------- */
  welcome: {
    eyebrow: "A garden planted for",          // small line above the name
    subtitle: "Every lily here grew from a moment we shared this year.",
    enterButton: "Enter the Garden",
    enterQuietButton: "Enter without sound",
    hint: "Best with sound on · drag to look around · scroll to wander",
  },

  /* ---------------------------------------------------------------
     2b. OPTIONAL PERSONAL TOUCHES
     --------------------------------------------------------------- */
  // A dedication that appears ONLY on a special date (e.g. an anniversary).
  // date: "MM-DD" repeats every year (e.g. "12-24"), or "YYYY-MM-DD" for one day only.
  // Leave date: "" to turn it off.
  dedication: {
    date: "",                                // e.g. "02-14"  or  "2026-12-24"
    title: "Happy anniversary",
    message: "One year ago today, the first seed of this garden was planted. Thank you for every day since.",
  },

  // Relationship day counter. Shows "XXX days together" on the welcome
  // screen and the ending. Leave startDate: "" to hide it completely.
  relationship: {
    startDate: "",                           // "YYYY-MM-DD", e.g. "2025-12-17"
    label: "days of us",                     // text after the number
  },

  /* ---------------------------------------------------------------
     3. THE GARDEN (3D scene messages)
     Click the glowing lilies in the garden to read these.
     Each entry can be a plain sentence, or { title, message } if you
     want each lily to have its own memory title.
     --------------------------------------------------------------- */
  garden: {
    intro: "Wander slowly. Some lilies glow when they have something to tell you.",
    lilyMessages: [
      { title: "The first laugh",   message: "This lily remembers the first time you made me laugh so hard I cried." },
      { title: "Ordinary Tuesdays", message: "You turned ordinary Tuesdays into something I looked forward to." },
      { title: "Home safe",         message: "Thank you for every 'text me when you get home.'" },
      { title: "Patience",          message: "You were patient with me on the days I wasn't patient with myself." },
      { title: "On repeat",         message: "This one grew from all the songs we played on repeat." },
      { title: "Home",              message: "You make every place feel a little more like home." },
    ],
    // The special golden lily at the end of the path:
    specialLily: {
      title: "The Golden Lily",
      message: "If this whole garden had to be summed up in one flower, it would be this one: rare, warm, and quietly the brightest thing in the field. That's you. Thank you for being exactly who you are.",
    },
    // Collect glowing petals floating in the garden:
    petalMessage: "Petals collected",
  },

  /* ---------------------------------------------------------------
     4. THE SECRET GARDEN STORY
     The garden tells a small story as it is explored. Every discovery
     adds a page to the Journal (the 📖 button at the top right).
     --------------------------------------------------------------- */
  story: {
    journalTitle: "The Garden Journal",
    // Petal milestones: reached by collecting glowing petals.
    petalMilestones: [
      { at: 3,  title: "A handful of petals",   text: "The first petals are the easiest to miss. Like the first time you smiled at me and I pretended not to notice." },
      { at: 8,  title: "Half a bloom",          text: "Somewhere around the middle of the year I realised I'd stopped counting the days and started counting the moments." },
      { at: 15, title: "A whole lily",          text: "Every petal, gathered. It turns out a year is made the same way: one small, glowing moment at a time." },
    ],
    // One fragment per hidden heart, in the order they are found.
    heartFragments: [
      "Hearts hide in the strangest places. I found mine in a coffee shop queue.",
      "You remember the little things, the name of my childhood dog and how I take my tea.",
      "There was a week this year when everything went wrong, and you made it feel like nothing did.",
      "I like who I am when I'm with you. That's rare.",
      "You laugh at my worst jokes. Never stop.",
      "Some days the bravest thing I did was tell you how I felt.",
      "Seven hearts. All of them were always yours.",
    ],
    // Hidden notes tucked into secret corners of the garden.
    hiddenNotes: [
      { place: "beside the stone bench", title: "A note on the bench", text: "If you're reading this, you're sitting where I imagined us sitting: nowhere to be, nothing to fix, just the two of us and the evening." },
      { place: "under the old tree",     title: "A note under the tree", text: "Roots grow quietly, and you'd never know they were there. That's how I felt about you this year." },
      { place: "by the lantern",         title: "A note by the lantern", text: "You have a way of lighting up rooms you've only just walked into." },
    ],
    // Shown in the journal when each game is finished.
    gameFragments: {
      petals:    "Caught: every falling moment, before it touched the ground.",
      hearts:    "Found: every heart in the garden. Kept: all of them.",
      memory:    "Matched: our memories, two by two.",
      butterfly: "Followed: a golden trail, wherever it led.",
      flowers:   "Opened: nine flowers, nine small truths.",
      puzzle:    "Solved: a picture of us, piece by piece.",
      maze:      "Arrived: at the golden lily, the long way round.",
    },
    // Unlocked after all seven games: a hidden glade appears behind the arch.
    secretScene: {
      title: "The Secret Glade",
      message: "Behind the arch there was always one more garden. This is where I keep the moments I haven't told anyone about, and every one of them is you.",
    },
  },

  /* ---------------------------------------------------------------
     5. PHOTO GALLERY
     Put photos in assets/images/ and list them here.
     Supported: .jpg .jpeg .png .webp .gif .svg
       src       the file (required)
       caption   text under the photo
       date      (optional) shown under the caption
       category  (optional) groups photos into tabs, e.g. "Adventures"
       order     (optional) lower numbers appear first
       enabled   (optional) set to false to hide a photo without deleting it
     --------------------------------------------------------------- */
  gallery: {
    heading: "Pressed Between Pages",
    subheading: "Little moments, kept like flowers in a book.",
    slideshowSeconds: 5,                       // seconds per photo in slideshow
    backgroundBlur: true,                      // blur the garden behind the photo viewer
    allowBrowserUploads: true,                 // "Add photos" button: TEMPORARY, this browser only (see README)
    allCategoryLabel: "All",
    photos: [
      { src: "assets/images/placeholder-1.svg", caption: "The day it all started", date: "January 2026",  category: "Firsts",     order: 1 },
      { src: "assets/images/placeholder-2.svg", caption: "Coffee that went cold because we talked too long", date: "February 2026", category: "Everyday", order: 2 },
      { src: "assets/images/placeholder-3.svg", caption: "Our spring walk through the botanical garden", date: "April 2026", category: "Adventures", order: 3 },
      { src: "assets/images/placeholder-4.svg", caption: "Sunburnt and completely happy", date: "June 2026", category: "Adventures", order: 4 },
      { src: "assets/images/placeholder-5.svg", caption: "That road trip playlist", date: "August 2026", category: "Adventures", order: 5 },
      { src: "assets/images/placeholder-6.svg", caption: "Golden hour, golden company", date: "September 2026", category: "Everyday", order: 6 },
      { src: "assets/images/placeholder-7.svg", caption: "The night of a hundred lanterns", date: "October 2026", category: "Firsts", order: 7 },
      { src: "assets/images/placeholder-8.svg", caption: "Every ordinary day with you", date: "December 2026", category: "Everyday", order: 8, enabled: true },
    ],
  },

  /* ---------------------------------------------------------------
     6. MEMORY TIMELINE (shown in order, top to bottom)
     "photo" is optional. Set it to "" for a text-only moment.
     --------------------------------------------------------------- */
  timeline: {
    heading: "The Year, Petal by Petal",
    subheading: "A few of the moments that made this year ours.",
    moments: [
      { date: "January 2026",   title: "A first hello",       text: "Neither of us knew it yet, but a whole garden was about to start growing.", photo: "assets/images/placeholder-1.svg" },
      { date: "March 2026",     title: "The rainy-day plan",  text: "Our picnic got rained out, so we built one on the living room floor instead.", photo: "assets/images/placeholder-3.svg" },
      { date: "May 2026",       title: "Learning each other", text: "Favourite songs, worst jokes, the way you take your tea. I kept every detail.", photo: "" },
      { date: "July 2026",      title: "Summer, mostly laughing", text: "Long evenings, late dinners, and the kind of tired that comes from a perfect day.", photo: "assets/images/placeholder-4.svg" },
      { date: "October 2026",   title: "When things got hard", text: "You stayed. You listened. You made the hard weeks lighter just by being there.", photo: "assets/images/placeholder-7.svg" },
      { date: "December 2026",  title: "Right now",           text: "Planting this garden for you, and hoping you'll walk through next year with me.", photo: "assets/images/placeholder-8.svg" },
    ],
  },

  /* ---------------------------------------------------------------
     7. THE LETTER (the "Letter" section)
     Each string in "paragraphs" becomes its own paragraph.
     --------------------------------------------------------------- */
  letter: {
    heading: "A Letter, Folded Into a Lily",
    greeting: "Dear Ellie,",
    paragraphs: [
      "Thank you for this year. For showing up, again and again, in the big moments and in all the small ones nobody else would notice.",
      "I don't think you know how much your presence changes a room. Things feel calmer when you're near, and funnier, and somehow more worth paying attention to.",
      "When I look back on the past twelve months, the memories I hold closest all have you in them: the long talks, the silly detours, the quiet evenings that didn't need anything else.",
      "I'm so grateful for every one of them. And I'd love to keep making more: new places, new inside jokes, new ordinary days that turn out to be the good ones.",
      "So here is my wish, written in a garden instead of a card: another year, side by side.",
    ],
    signOff: "With all my heart,",
    signature: "Sam",
  },

  /* ---------------------------------------------------------------
     8. THE FINAL QUESTION & CINEMATIC ENDING
     --------------------------------------------------------------- */
  finale: {
    preface: "Thank you for being part of my year.",
    message: "If there's one thing I'd love to carry into the next one, it's more moments with you.",
    question: "Would you spend another year with me?",
    yesButton: "Yes, a thousand times",
    playfulButton: "Let me think…",            // the playful "No" button
    // Each tap on the playful button shows the next line:
    playfulReplies: [
      "Are you sure? The lilies are watching 🌷",
      "Think a little faster? 🙂",
      "The butterflies voted yes already…",
      "That button is getting very small…",
      "Okay, there's really only one answer now 💛",
    ],
    // ---- After "Yes": the cinematic ending ----
    afterYesTitle: "Then here's to another year in bloom.",
    // The letter inside the envelope (one string per paragraph):
    endingLetter: [
      "I can't wait to plant the next garden with you: one memory, one petal, one day at a time.",
      "Whatever next year brings, I already know my favourite part of it.",
    ],
    endingSignature: "Yours, Sam",
    afterYesMessage: "I can't wait to plant the next garden with you: one memory, one petal, one day at a time.", // (used by older layouts)
    finalSurprise: "P.S. Look up. Every star tonight is a moment I'm already looking forward to.",
    closingLine: "Chapter Two begins now.",
    skipButton: "Skip ›",                       // lets impatient visitors jump to the end
    replayButton: "↺ Walk through again",
  },

  /* ---------------------------------------------------------------
     9. GAMES: messages shown when each game is finished
     --------------------------------------------------------------- */
  games: {
    petals: {
      seconds: 30,                // how long the round lasts
      target: 20,                 // score needed to "complete" the game
      winMessage: "You caught every bit of my attention. Just like this whole year.",
      tryAgainMessage: "So close! The petals were playing hard to get.",
    },
    hearts: {
      winMessage: "You found every hidden heart. To be fair, they were all yours anyway.",
    },
    memoryMatch: {
      useGalleryPhotos: true,     // true = use your gallery photos on the cards
      winMessage: "Perfect match, which I already knew about us.",
    },
    butterfly: {
      catches: 6,                 // butterflies to catch to win
      winMessage: "You followed the trail all the way. I'd follow you anywhere too.",
    },
    flowers: {
      intro: "Pick a flower. Each one is holding a little message for you.",
      messages: [
        "Your laugh is my favourite sound.",
        "You make hard days feel lighter.",
        "I love how curious you are about everything.",
        "Thank you for always saving me the last bite.",
        "You're my favourite notification.",
        "Being around you feels like a deep breath.",
        "You make me want to be kinder.",
        "Every plan is better with you in it.",
        "I'm proud of you, always.",
      ],
      winMessage: "You've opened every flower. There's a whole garden of reasons, and these are only nine.",
    },
    puzzle: {
      winMessage: "Piece by piece, just like this year came together.",
    },
    maze: {
      winMessage: "You found your way to the golden lily. I'm so glad you found your way to me.",
    },
    // Unlocked after completing all games:
    secretSurprise: {
      title: "The Secret Bloom",
      message: "You played every game in the garden, which means you've officially seen every corner of it. Here's the secret: I made all of this because you make my world feel like this. Thank you for this year. Let's grow another one.",
    },
  },

  /* ---------------------------------------------------------------
     10. EXTRA SURPRISES
     --------------------------------------------------------------- */
  surprises: {
    // A time capsule hidden in the garden (look near the arch at the end of the path).
    timeCapsule: {
      title: "Time Capsule · Open in 2027",
      openDate: "2027-12-17",          // YYYY-MM-DD
      lockUntilOpenDate: false,        // true = sealed until openDate (shows a countdown)
      letter: "Hello from a year ago! If you're reading this, we made it through another whole year. I hope we laughed more than we worried, tried at least one new food, and still argue about the same silly movie. Whatever happened, I hope you know I'm still grateful for you, maybe even more than I was when I wrote this.",
    },
    // Easter egg: type the recipient's name anywhere on the page.
    nameEasterEgg: "You typed my favourite word. 🌸",
    // Easter egg: click the moon three times at night (final section).
    moonEasterEgg: "Even the moon agrees: you're the brightest thing out tonight.",
    // Easter egg: click the logo in the top-left five times.
    logoEasterEgg: "You found the gardener's secret. Here, have a shower of petals.",
    // Clicking a lantern along the path lights it and shows one of these:
    lanternWhispers: [
      "A little light, for the way home.",
      "Lit, just for you.",
      "Every lantern here is a wish for next year.",
    ],
  },

  /* ---------------------------------------------------------------
     11. MUSIC & SOUND
     Put MP3 files in assets/music/ and list them here.
     Each track can be just a path, or { src, title, artist }.
     Missing files are skipped automatically.
     --------------------------------------------------------------- */
  music: {
    tracks: [
      { src: "assets/music/garden-theme.mp3",   title: "Garden Theme",   artist: "placeholder" },
      { src: "assets/music/morning-walk.mp3",   title: "Morning Walk",   artist: "placeholder" },
      { src: "assets/music/lantern-waltz.mp3",  title: "Lantern Waltz",  artist: "placeholder" },
      // { src: "assets/music/our-song.mp3", title: "Our Song", artist: "The Band" },
    ],
    // Played during the cinematic ending (crossfades in). "" = keep the playlist.
    finaleTrack: { src: "assets/music/finale.mp3", title: "Another Year", artist: "placeholder" },
    volume: 0.55,                // 0.0 – 1.0 starting volume
    fadeSeconds: 2.5,            // smooth fade-in / fade-out time
    crossfadeSeconds: 3,         // overlap between tracks
    shuffle: false,
    showVisualizer: true,        // tiny animated bars in the sound panel
    // Generated nature sounds (no files needed). They change with the time of day.
    ambientNature: true,         // master on/off for wind, birds and night insects
    ambientVolume: 0.25,         // 0.0 – 1.0
    ambience: { wind: true, birds: true, insects: true },
  },

  /* ---------------------------------------------------------------
     12. COLOURS (interface)
     --------------------------------------------------------------- */
  colors: {
    accent: "#f4a6c0",           // buttons, highlights (soft lily pink)
    accentDeep: "#d9668f",       // pressed / strong accents
    gold: "#f6d58e",             // golden details, rewards
    text: "#fffaf6",             // main text on glass
    glassTint: "rgba(30, 22, 36, 0.38)", // glass panel tint (darker = more readable)
  },

  /* ---------------------------------------------------------------
     13. 3D ENVIRONMENT
     --------------------------------------------------------------- */
  environment: {
    quality: "auto",             // "auto" | "high" | "medium" | "low"
    flowerDensity: 1.0,          // 0.3 – 1.5  (lower = faster on old phones)
    windStrength: 1.0,           // 0 – 2
    shadows: true,               // soft sun shadows (auto-disabled on "low")
    butterflies: 7,              // number of free-flying butterflies
    fallingPetals: true,
    lanterns: true,              // path lanterns that glow at dusk and night
    scenery: true,               // distant hills, bench, old tree, pond
    transitionSeconds: 4,        // how long lighting takes to change between moods
    petalTranslucency: 0.6,      // 0 – 1: how much sunlight glows through petals
    // Lily varieties and how common each one is (weight).
    // Colours: base, throat (centre), stripe (down the middle), speckles.
    lilyVarieties: [
      // base = petal edge colour · stripe = centre band · throat = heart of the flower
      // speckle = freckles · stripeWidth 0–1 (how wide the centre band is) · spotDensity 0–2
      { name: "Pink Stargazer",      weight: 3, base: "#fdeef3", stripe: "#dc3f7c", throat: "#f4e6c8", speckle: "#7a1035", stripeWidth: 0.78, spotDensity: 1.3 },
      { name: "White Oriental",      weight: 3, base: "#fffdf7", stripe: "#f3d77a", throat: "#d9e8a4", speckle: "#c98f3a", stripeWidth: 0.22, spotDensity: 0.35 },
      { name: "Soft Peach",          weight: 2, base: "#ffe8d6", stripe: "#ffb48a", throat: "#ffe7a6", speckle: "#b35a2c", stripeWidth: 0.62, spotDensity: 0.6 },
      { name: "White & Pink Hybrid", weight: 3, base: "#ffffff", stripe: "#f28db2", throat: "#eef3c6", speckle: "#b23a68", stripeWidth: 0.45, spotDensity: 0.9 },
      { name: "Deep Pink",           weight: 2, base: "#f37aa6", stripe: "#c31f5a", throat: "#f7d3dd", speckle: "#5e0d2c", stripeWidth: 0.9,  spotDensity: 1.0 },
    ],
    // Lighting mood per section. Choose from:
    //   "dawn" | "morning" | "golden" | "sunset" | "twilight" | "night"
    //   (older names "day" and "dusk" still work)
    moods: {
      welcome: "dawn",
      garden: "golden",
      gallery: "morning",
      games: "golden",
      timeline: "sunset",
      letter: "twilight",
      question: "night",
    },
  },

  /* ---------------------------------------------------------------
     14. PERFORMANCE
     --------------------------------------------------------------- */
  performance: {
    desktopQuality: "auto",      // "auto" | "high" | "medium" | "low"
    mobileQuality: "medium",     // used on phones/tablets when desktopQuality is "auto"
    adaptiveResolution: true,    // lower/raise sharpness automatically to keep it smooth
    targetFps: 50,
    // Tip: add ?quality=low to the address to force a level while testing.
  },

  /* ---------------------------------------------------------------
     15. ANIMATION PREFERENCES
     --------------------------------------------------------------- */
  animation: {
    reduceMotion: "auto",        // "auto" (follow the device setting) | true | false
    textRevealSpeed: 1.0,        // 0.5 = slower, 2 = faster letter reveal
    cameraTransitions: true,     // smooth camera glides between sections
    cinematicEnding: true,       // false = simple ending without the camera flight
  },
};
