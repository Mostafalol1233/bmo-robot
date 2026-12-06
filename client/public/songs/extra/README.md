# Add more Adventure Time songs

Drop legally obtained audio files into this folder, then list them in
`manifest.json`:

```json
[
  {
    "title": "Song Title",
    "artist": "Artist",
    "file": "song-title.mp3"
  }
]
```

Supported formats: `.mp3`, `.wav`, `.ogg`, `.m4a`, `.flac`.

The player reads `/songs/extra/manifest.json` at runtime and appends every
entry after the built-in 9 songs. Keep the example entry or delete it - entries
whose file is missing are simply skipped.

Do not place music here unless you have the rights to redistribute it.
