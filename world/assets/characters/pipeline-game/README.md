# Game resident profiles

Twelve approved solid resident head profiles are embedded in manifest.json. They are built locally from the saved resident parameters with `node world/tests/build-game-profiles.cjs`. Runtime loads no point binaries. Older resident binaries are retained for provenance and are unused by the game.

The public children use generic code-built heads and bodies, with no external model or face data.
