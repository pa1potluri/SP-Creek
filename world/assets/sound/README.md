# Optional calm sound recordings

Add locally owned, child-friendly recordings here. Nothing is downloaded.
Accepted lowercase names: river.ogg, sea.ogg, waterfall.ogg, rain.ogg,
wind.ogg, forest.ogg, or the same names with .mp3. Ogg is tried first;
missing, invalid, or unsupported files fall back to the softened synthesis.
Wind also supplies sea breeze, hill wind and balloon air; forest supplies leaves.
Steam stays synthesized. Birds, owls, piano, train, mill, chimes and music keep their voices.

Recordings are fetched and decoded once after sound is enabled by a user click,
or before offline MP4 mixing. Buffers are shared across live playback and export
chunks. Reload after adding files. A 100 ms overlap at the loop boundary removes
hard cuts (clips must be at least 0.25 seconds); use steady, clean recordings
without speech or sudden sounds. Existing distance, pan and volume controls apply.
Noise beds are halved, river uses 0.15 at the bank and fades out within 15 metres of it.
All continuous noise beds have an additional steep 3.5 kHz ceiling.
