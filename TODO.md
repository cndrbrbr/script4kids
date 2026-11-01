# TODO

## Gefährliche Blöcke in Skripten und Baubefehlen sperren

**Problem:** Mit `/box`, `/sphere`, `/castle`, `/maze`, `/rainbow` und mit
JavaScript-Drohnen (`/runscript`) kann jeder Spieler beliebige Materialien
setzen, auch **TNT, Lava und Feuer**. Die Berechtigung `jsmn.runscript` ist
`default: true`, gilt also für alle Spieler, nicht nur für OPs.

- `DroneAPI.parseMaterial()` nimmt jeden Namen an (`Material.valueOf`).
- Die Blöcke werden direkt mit `Block.setType(...)` gesetzt. Dabei entsteht
  **kein `BlockPlaceEvent`**. Schutz- und Protokoll-Plugins wie BlockWatch,
  CoreProtect oder WorldGuard sehen deshalb nicht, wer die Blöcke gesetzt
  hat, und können es auch nicht verhindern.

**Vorfall:** Auf SoftSurvival (nc3 mc4) hat ein Spieler am 01.10.2026 mit
`/castle TNT` ein TNT-Schloss gebaut. Kurz darauf sind dort 543 TNT
explodiert, 73 Blöcke sind übrig geblieben. Am 03.10.2026 kamen mehrere
`/sphere TNT` dazu. Im Protokoll stand der Spieler als Verursacher nicht drin.

**Vorschlag:**
- [ ] Sperrliste in der `config.yml`, z. B.
  `blocked-materials: [TNT, LAVA, FIRE, SOUL_FIRE, RESPAWN_ANCHOR, END_CRYSTAL]`
  (`END_CRYSTAL` ist ein Gegenstand, kein Block, und lässt sich ohnehin nicht
  per `setType` setzen. Er steht nur der Vollständigkeit halber dabei.)
  Steht ein gesperrtes Material im Befehl oder Skript, wird stattdessen
  `OAK_PLANKS` gesetzt (wie bei unbekannten Namen) oder der Befehl mit einer
  Meldung abgebrochen.
- [ ] Berechtigung `jsmn.dangerous` (Standard: op), mit der die Sperrliste
  nicht gilt, zum Beispiel für Lehrkräfte.
- [ ] Prüfung an einer Stelle: in `parseMaterial()` und überall, wo direkt
  ein `Material` übergeben wird (Box-, Sphere-, Castle-, Maze- und
  Rainbow-Befehle, `DroneAPI`).
- [ ] Optional: Protokoll-Plugins informieren, wer gebaut hat. Zum Beispiel
  ein eigenes Event `ScriptBuildEvent(Spieler, Bereich, Material, Anzahl)`
  anbieten, das BlockWatch auswerten kann, oder größere Bauten mit Spieler
  und Koordinaten ins Server-Log schreiben.
- [ ] Optional: Obergrenze für die Größe pro Befehl bzw. Skriptlauf, zum
  Beispiel `max-blocks: 50000`. Auf SoftSurvival stand eine Pyramide aus
  166.650 TNT-Blöcken, deren Herkunft sich nicht mehr klären ließ.
