# Changes

## 2026-12-27 — v1.2.0

### Added: script parameters

**`RunScriptCommand.java`**, **`ScriptManager.java`**
- Everything after the script name in `/runscript` reaches the script as the
  JavaScript array `args`, e.g. `/runscript tower 20 GLASS` gives
  `args = ["20", "GLASS"]`. Scripts that ignore `args` work as before.

### Added: `drone.sign(line1, ..., line4)`

**`DroneAPI.java`**
- Hangs a wall sign with up to four lines of text on the block in front of
  the drone, text facing the drone.

### Added: `scripts/twintowerXL.js`

- The big twin tower after the WTC 1 floor plans, at 1.5 blocks = 1 metre:
  six basements (shops, loading dock, three parking decks, storage), lobby
  with reception desk, gallery round the hall and a floor directory on
  signs, office floors, sky lobbies, mechanical floors, the restaurant
  "Windows on the World", and an observation deck or an antenna on the
  roof (`/runscript twintowerXL true|false`).
- Working elevators: climbable vine columns for the local elevators, water
  bubble columns and drop shafts for non-stop express elevators. A sign
  above every elevator door says where it goes.
- Clears the tower space top-down before building, so building twice on the
  same spot leaves no loose items.
- Documented in `scripts/twintowerXL.md`. `scripts/twintower.js` is
  unchanged.

**`HANDBUCH.txt`**
- Script parameters, `drone.sign` and `twintowerXL.js`.

Tested: plugin built for 26.4.1 and run on a Paper 26.4.1 test server;
`args` and the sign-held bubble column checked
there. Earlier versions of the tower were built on the test server; the
final version was checked in a simulated world (stairs walkable from the
lowest basement to the roof, no water leaks, every elevator column
supported) but not yet built in game.

---

## 2026-12-27

### Added: `drone.flowerMeadow(width, depth)`

**`DroneAPI.java`**
- Plants a meadow of mixed flowers (about 60 %) and short grass, width
  blocks to the right and depth blocks forward from the drone. The ground
  below becomes grass block, so bees find flowers and sheep can eat grass
  to regrow their wool. No wither rose. Capped at 128 × 128.
- Flower and grass names are looked up at runtime (`SHORT_GRASS`, falling
  back to `GRASS` on older versions).

**`HANDBUCH.txt`**, **`scripts/blumenwiese.js`**
- Documentation and an example script.

### Added: build for Minecraft/Spigot 26.4.1

**`pom.xml`**
- New Maven profile `mc-26.4.1` (spigot-api `26.4.1-R0.1-SNAPSHOT`,
  classifier `mc26.4.1`). `api-version` stays `26.4`, so the jar loads on
  26.4 and 26.4.1.

**`.github/workflows/build.yml`**
- CI builds 26.4.1 as well; a tag `v<version>-mc26.4.1` publishes its own
  release.

Tested: builds for 1.21.11 (Java 21) and 26.4.1 (Java 25) compile. Not yet
tested on a running server.

---

## 2026-10-03 — v1.1.0

### Added: builds and releases for Spigot 1.21.11 and 26.3

**`pom.xml`**
- Version `1.0-SNAPSHOT` → `1.1.0`; jar is now `jsmn-<version>-mc<minecraft>.jar`.
- New Maven profile `mc-26.3` (Spigot 26.3 API, `api-version: 26.3`); the
  default build still targets 1.21.11. `plugin.yml` version and api-version
  are filled in by the build.
- GraalVM `24.1.2` → `25.0.4`. 24.1.2 fails on Java 25 (needed by Spigot 26.x)
  with `jdk.vm.ci.services.Services does not have member field
  IS_BUILDING_NATIVE_IMAGE`. 25.0.4 runs on Java 21 and 25.
- Shade now merges `META-INF/services` and keeps `Multi-Release: true`.
- Spigot's plugin class loader ignores multi-release jar entries, so Truffle's
  Java-21 classes under `META-INF/versions/` are copied over their base
  versions after shading (otherwise GraalVM 25 refuses to start).

**`.github/workflows/build.yml`**
- CI builds both jars. A tag `v<version>-mc<minecraft>` publishes a separate
  release for that Minecraft version.

Tested: both jars load and run a script on Spigot 1.21.11 (Java 21) and
Spigot 26.3 (Java 25).

---

## 2026-04-12

### Updated: Spigot API version and Java target

**`pom.xml`**
- `spigot-api` updated from `1.20.4-R0.1-SNAPSHOT` → `1.21.11-R0.2-SNAPSHOT`,
  matching the exact Spigot server version in use on all workshop servers.
- `java.version` updated from `17` → `21`, matching the GraalVM JDK 21 runtime.

**`src/main/resources/plugin.yml`**
- `api-version` updated from `1.20` → `1.21.11`, which suppresses the Spigot
  enum-compatibility warning that appeared in the server log on every start.

---

## 2026-04-11

### Fixed: GraalVM shaded into plugin JAR

**`pom.xml`** — Switch GraalVM dependencies back to compile scope so the
maven-shade-plugin bundles them into the fat JAR.

An earlier change (2026-03-22) had set the GraalVM dependencies to `provided`
scope, expecting the GraalVM JDK to supply them at runtime. This only works
when the server JVM is a full GraalVM distribution with the SDK modules on the
classpath. On a standard JDK or a GraalVM JDK where those modules are not
exported to unnamed modules, the plugin failed to enable with
`NoClassDefFoundError: org/graalvm/polyglot/PolyglotException`, and the HTTP
upload server on port 25580 never started.

The fix is to shade the GraalVM polyglot API and JS engine into the plugin JAR
so it is self-contained and works regardless of the host JDK:
- `org.graalvm.polyglot:polyglot:24.1.2` — compile scope (shaded)
- `org.graalvm.polyglot:js-community:24.1.2` — compile scope / pom type (shaded
  transitively, brings in the JS language and Truffle runtime JARs)

---

## 2026-03-22

### Changed: Use GraalVM JDK at runtime instead of shading

**`pom.xml`** — Set GraalVM dependencies to `provided` scope to avoid
classloader conflicts between the shaded GraalVM classes and the JDK's own
GraalVM runtime. Intended for use with a GraalVM CE JDK as the server runtime.

*(This approach was later reversed on 2026-04-11; see above.)*

---

## 2026-03-01

### Added: Full plugin feature set

**Commands** — All drone building operations are now available as Minecraft chat
commands with tab completion:

| Command | Description |
|---|---|
| `/runscript <name>` | Run a JavaScript file from the player's scripts folder |
| `/savescript <name> <code…>` | Save a script directly from chat |
| `/listscripts` | List all scripts on the server |
| `/myscripts` | List only the current player's own scripts |
| `/box <material> [W H D]` | Place a solid box |
| `/box0 <material> [W H D]` | Place a hollow box |
| `/sphere <material> [radius]` | Build a solid sphere |
| `/sphere0 <material> [radius]` | Build a hollow sphere |
| `/maze <material> <cols> <rows> [height]` | Generate a random maze |
| `/rainbow [radius]` | Build a rainbow arch |
| `/castle <material> [side] [height]` | Build a castle with towers and battlements |

**Script upload** — HTTP upload server on port 25580 with a browser-based upload
page (`upload.html`). Players can upload `.js` files directly to their personal
script folder without needing Minecraft chat.

**Per-player script folders** — Scripts are stored per player so workshop
participants don't overwrite each other's work.

**GraalVM upgraded** — Polyglot / JS engine updated to `24.1.2` for Java 21
compatibility.

**Documentation** — `README.md` with installation guide, workshop setup
instructions, and JavaScript API reference; `HANDBUCH.txt` with a detailed
German-language user guide for workshop participants.

---

## 2026-02-27 — 2026-02-28

### Initial development

- Basic Spigot plugin scaffolding with `/runscript` and `/listscripts`
- `ScriptManager` for loading and executing JavaScript files via GraalVM Polyglot
- Iterative additions: `/myscripts`, HTTP script upload, drone API (`DroneAPI`),
  `PlayerAPI`, `ConsoleAPI`
- `BoxCommand`, `MazeCommand`, `SphereCommand`, `RainbowCommand`, `CastleCommand`
  added progressively
