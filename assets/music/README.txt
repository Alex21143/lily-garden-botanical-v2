PUT YOUR MUSIC HERE
===================

1. Copy your MP3s into this folder (e.g. our-song.mp3).
2. Open js/config.js and edit music.tracks:

     tracks: [
       { src: "assets/music/our-song.mp3", title: "Our Song", artist: "The Band" },
       { src: "assets/music/second.mp3",   title: "Second Song" },
     ],

   The list is the playlist (previous / next, smooth crossfades).
   A plain path also works: "assets/music/our-song.mp3"

3. music.finaleTrack is played during the cinematic ending.
   Set it to "" to keep the playlist going instead.

Included placeholders (generated for this project, free to use. Replace them):
  garden-theme.mp3 · morning-walk.mp3 · lantern-waltz.mp3 · finale.mp3

Music never autoplays: it starts only after "Enter the Garden".
A missing file is skipped automatically. If none exist, the site keeps working.
