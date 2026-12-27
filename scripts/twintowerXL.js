// Twin Tower XL
// Based on twintower.js / Twintower23.js by UmaruDoma
// https://github.com/UmaruDoma/Scriptcraft
//
// Interior after the original WTC 1 floor plans (83rd floor, 44th/78th floor
// sky lobbies, 7th floor mechanical level, stair sections, basement levels).
// Scale: 1.5 blocks = 1 metre.
//
// Stand on the block that marks the centre of the tower and run the script.
// That block becomes the lobby floor. The basements are dug out below it,
// the storeys go up above it, with the restaurant at the top.

var Breite         = 100;  // width and depth of the tower footprint in blocks
var HoeheStockwerk = 5;    // height of each floor in blocks
var MitInnenausbau = true; // false = only facade and floor slabs (much faster)
var MaxKeller      = 6;    // basement levels (WTC: concourse + B2..B6)
var MitAussichtsplattform = true;  // true: observation deck on the roof, false: antenna
var AntenneHoehe = 40;      // antenna height in blocks (the real one, 110 m = 165 blocks,
                            // does not fit under the build limit)
var VorherAbreissen = true; // clear the whole tower space first, top down, so a
                            // second run on the same spot leaves no loose items

// Parameters after the script name override the settings above:
//   /runscript twintowerXL [deck] [interior] [clear first]
//   /runscript twintowerXL true          observation deck on the roof
//   /runscript twintowerXL false         antenna on the roof
//   /runscript twintowerXL false false   antenna, no interior (fast)
// Each one is true/false (also ja/nein); leave it out to keep the setting above.
function Schalter(wert, vorgabe) {
    if (wert === undefined) return vorgabe;
    var w = String(wert).toLowerCase();
    if (w === "true" || w === "ja" || w === "an" || w === "1") return true;
    if (w === "false" || w === "nein" || w === "aus" || w === "0") return false;
    player.sendMessage("§eUnknown parameter '" + wert + "' (use true or false), keeping " + vorgabe + ".");
    return vorgabe;
}
var parameter = (typeof args !== "undefined") ? args : [];
MitAussichtsplattform = Schalter(parameter[0], MitAussichtsplattform);
MitInnenausbau        = Schalter(parameter[1], MitInnenausbau);
VorherAbreissen       = Schalter(parameter[2], VorherAbreissen);

// The marked block is the one you stand on.
var bodenY           = Math.floor(player.getY()) - 1;
var minBuildY        = -64;
var maxBuildY        = 319;
var fixedHeight      = 1 + (6 * HoeheStockwerk) + 1;  // base + lobby + roof
var mitDeck          = MitInnenausbau && MitAussichtsplattform;
var dachAufbau       = mitDeck ? 5 : AntenneHoehe + 1;  // deck or antenna on the roof
var AnzahlStockwerke = Math.floor((maxBuildY - bodenY - fixedHeight - dachAufbau) / HoeheStockwerk);
var AnzahlKeller     = MitInnenausbau
    ? Math.max(0, Math.min(MaxKeller, Math.floor((bodenY - minBuildY) / HoeheStockwerk)))
    : 0;

// ── Interior dimensions (1.5 blocks = 1 m) ─────────────────────────────────
// The real core is 41.1 m x 26.5 m (135 ft x 87 ft) -> 62 x 40 blocks,
// centred in the floor, long side running east-west like on the plans.

var KernBreite = 62;
var KernTiefe  = 40;
var KW = Math.floor((Breite + 1 - KernBreite) / 2);  // core corner, right axis
var KT = Math.floor((Breite + 1 - KernTiefe) / 2);   // core corner, forward axis
var Raum   = HoeheStockwerk - 1;  // free height of a room
var Stufen = HoeheStockwerk - 1;  // steps per flight (one flight per floor)
var LobbyHoehe = 6 * HoeheStockwerk - 1;

// ── Which real floor does storey k stand for? ──────────────────────────────
// Upper storey 0 is the 7th floor and the top storey is the 110th floor.
// The tower in Minecraft has fewer floors than the real one, so the special
// floors are spread over the storeys we have.

var ErsteEtage = 7;
var LetzteEtage = 110;
var Etagenart = {};    // storey number -> "technik", "skylobby" or "restaurant"
var EtagenNummer = {}; // storey number -> real WTC floor(s) it stands for
var Vorrang = { technik: 1, skylobby: 2, restaurant: 3 };

function Markiere(etage, art) {
    var k = Math.round((etage - ErsteEtage) * Math.max(1, AnzahlStockwerke - 1) / (LetzteEtage - ErsteEtage));
    if (k < 0 || k >= AnzahlStockwerke) return;
    if (Etagenart[k] && Vorrang[Etagenart[k]] > Vorrang[art]) return;
    if (Etagenart[k] !== art) EtagenNummer[k] = [];
    Etagenart[k] = art;
    EtagenNummer[k].push(etage);
}

// Mechanical floors, the two sky lobbies, and the restaurant
// "Windows on the World" on the 106th and 107th floor of WTC 1
[7, 8, 41, 42, 75, 76, 108, 109].forEach(function (e) { Markiere(e, "technik"); });
[44, 78].forEach(function (e) { Markiere(e, "skylobby"); });
[106, 107].forEach(function (e) { Markiere(e, "restaurant"); });

function Art(k) {
    return Etagenart[k] || "buero";
}

// Basement levels from the top down, after the WTC master plans
var Kellerart = ["concourse", "service", "parken", "parken", "parken", "lager"];
var Kellername = ["Concourse (shops)", "Service level", "Upper parking",
                  "Intermediate parking", "Lower parking", "Storage level"];

// Stair flights go forward on even storeys and back again on odd ones.
// Basement level b counts as storey -b.
function Lauf(k) {
    return ((k % 2) + 2) % 2;
}

// ── Helpers: build relative to the corner of the current floor ─────────────
// w = blocks to the right, h = blocks up from the floor slab, d = blocks forward

function Bei(w, h, d) {
    drone.move("ebene");
    return drone.right(w).up(h).fwd(d);
}

function Quader(mat, w, h, d, bw, bh, bd) {
    if (bw > 0 && bh > 0 && bd > 0) Bei(w, h, d).box(mat, bw, bh, bd);
}

function Waende(mat, w, h, d, bw, bh, bd) {
    if (bw > 0 && bh > 0 && bd > 0) Bei(w, h, d).box0(mat, bw, bh, bd);
}

// Same, but w and d are measured from the corner of the core
function K(mat, w, h, d, bw, bh, bd)  { Quader(mat, KW + w, h, KT + d, bw, bh, bd); }
function K0(mat, w, h, d, bw, bh, bd) { Waende(mat, KW + w, h, KT + d, bw, bh, bd); }

function ImKern(w, d, rand) {
    return w >= KW - rand && w < KW + KernBreite + rand &&
           d >= KT - rand && d < KT + KernTiefe + rand;
}

// Move to the floor at height h above the marked block and save it as "ebene"
function Ebene(h) {
    drone.move("turm");
    if (h > 0) drone.up(h);
    if (h < 0) drone.down(-h);
    drone.chkpt("ebene");
}

// ── Elevators ───────────────────────────────────────────────────────────────
// Local elevators (yellow): a column of twisting vines through every floor,
//   which you can climb: jump to go up, sneak to stop, let go to slide down
//   slowly. Step out through the door on any floor. A vine only needs the
//   block below it, so the column cannot collapse (scaffolding can, when
//   Minecraft checks it in the wrong order).
// Express elevators, like the real WTC: they go non-stop from the lobby to
//   one destination (sky lobby 1, sky lobby 2, restaurant, top floor).
//   Green = up: a bubble column (water above soul sand) carries you up and
//     ends exactly at floor level at the destination, so you come up like
//     in a pool and walk out. Bubbles give you air the whole way.
//   Red = down: a drop shaft from the destination into a water pool in the
//     lobby, so you land without damage.
//   Lobby doors of water shafts are two signs: you walk through them, but
//   they hold the water in.
//
// Ebene E: { art, k, lobby, keller, boden (lowest level), oben (top storey) }

// A door in the shaft wall at tw, with the coloured block above it and a
// sign on that block, on the elevator lobby side, saying where it goes.
function Tuer(tw, d, farbe, schilder, seite, text) {
    K(schilder ? "OAK_SIGN" : "AIR", tw, 1, d + 1, 1, 1, 2);
    K(schilder ? "OAK_SIGN" : "AIR", tw, 2, d + 1, 1, 1, 2);
    K(farbe, tw, 3, d + 1, 1, 1, 2);
    if (!text || !drone.sign) return;
    var vorTuer = (seite === "rechts") ? tw + 1 : tw - 1;    // lobby cell in front
    Bei(KW + vorTuer, 3, KT + d + 1).turn(seite === "rechts" ? 3 : 1)
        .sign(text[0], text[1], text[2], text[3]);
}

// Names of the express destinations for the signs
function Zielname(k) {
    if (k === AnzahlStockwerke - 1) return "ganz oben";
    return { skylobby: "Sky Lobby", restaurant: "Restaurant", technik: "Technik", buero: "Büros" }[Art(k)];
}
var Unterste = (AnzahlKeller > 0) ? "UG " + AnzahlKeller : "EG";


function Lokalschacht(w, d, seite, E, hoehe) {
    K0("GRAY_CONCRETE", w, 1, d, 4, hoehe, 4);
    if (!E.boden) K("TWISTING_VINES_PLANT", w + 1, 0, d + 1, 2, 1, 2);
    K("TWISTING_VINES_PLANT", w + 1, 1, d + 1, 2, hoehe, 2);
    if (E.oben || E.art !== "technik") {
        Tuer(seite === "rechts" ? w + 3 : w, d, "YELLOW_CONCRETE", false, seite,
             ["Lift gelb", Unterste + " bis", "Etage " + AnzahlStockwerke, "alle Etagen"]);
    }
}

function Expressschacht(w, d, seite, richtung, ziel, E, hoehe) {
    K0("GRAY_CONCRETE", w, 1, d, 4, hoehe, 4);
    var tw = (seite === "rechts") ? w + 3 : w;
    var farbe = (richtung === "hoch") ? "LIME_CONCRETE" : "RED_CONCRETE";

    if (E.keller || (!E.lobby && E.k > ziel)) {      // shaft ends: fill it
        K("GRAY_CONCRETE", w + 1, E.keller ? 1 : 0, d + 1, 2, hoehe + (E.keller ? 0 : 1), 2);
        return;
    }
    if (E.lobby) {
        if (richtung === "hoch") {
            K("SOUL_SAND", w + 1, 0, d + 1, 2, 1, 2);
            K("WATER", w + 1, 1, d + 1, 2, hoehe, 2);
        } else {
            K("WATER", w + 1, 1, d + 1, 2, 1, 2);     // landing pool
            K("AIR",   w + 1, 2, d + 1, 2, hoehe - 1, 2);
        }
        Tuer(tw, d, farbe, true, seite, (richtung === "hoch")
            ? ["Express ↑", "nonstop nach", "Etage " + (ziel + 1), Zielname(ziel)]
            : ["Express ↓", "Ankunft von", "Etage " + (ziel + 1), Zielname(ziel)]);
        return;
    }
    if (richtung === "hoch") {
        K("WATER", w + 1, 0, d + 1, 2, E.k === ziel ? 1 : hoehe + 1, 2);
        if (E.k === ziel) K("AIR", w + 1, 1, d + 1, 2, hoehe, 2);  // surface at floor level
    } else {
        K("AIR", w + 1, 0, d + 1, 2, hoehe + 1, 2);
    }
    if (E.k === ziel) Tuer(tw, d, farbe, false, seite, (richtung === "hoch")
        ? ["Express", "Ankunft", "aus der Lobby", ""]
        : ["Express ↓", "nonstop zur", "Lobby (EG)", "unten Wasser"]);
}

// An elevator bank: two columns of three shafts facing each other across
// a small elevator lobby that opens onto the main corridor.
// In an express bank the outer shafts go up and the middle one goes down.
function Aufzugbank(w, d, lobby, ziel, E, hoehe) {
    for (var i = 0; i < 3; i++) {
        var richtung = (i === 1) ? "runter" : "hoch";
        [[w, "rechts"], [w + 4 + lobby, "links"]].forEach(function (s) {
            if (ziel === undefined) Lokalschacht(s[0], d + 4 * i, s[1], E, hoehe);
            else Expressschacht(s[0], d + 4 * i, s[1], richtung, ziel, E, hoehe);
        });
    }
}

// Destination storey of each express bank
function ErstesStockwerk(art, nr) {
    var liste = [];
    for (var k = 0; k < AnzahlStockwerke; k++) if (Art(k) === art) liste.push(k);
    return liste.length > nr ? liste[nr] : AnzahlStockwerke - 1;
}
var Expressziele = {
    sued18: ErstesStockwerk("skylobby", 0),
    sued33: ErstesStockwerk("skylobby", 1),
    nord18: ErstesStockwerk("restaurant", 0),
    nord33: AnzahlStockwerke - 1
};

// ── Core: fire stairs ───────────────────────────────────────────────────────
// Concrete stairwell 6 x 9 blocks (4 m x 6 m). Two lanes: one flight goes up
// forward, the flight on the next floor comes back in the other lane.
// The floor slab is the landing at both ends.

function Treppenlauf(w, h, d, lauf) {
    var spur = (lauf === 0) ? w + 1 : w + 3;
    for (var i = 1; i <= Stufen; i++) {
        var vor = (lauf === 0) ? i : Stufen + 1 - i;
        K("SMOOTH_STONE", spur, h + 1, d + 1 + vor, 2, i, 1);
    }
}

function Treppenhaus(w, d, tuerHinten, hoehe, k, lobby) {
    var tiefe = Stufen + 5;  // walls + landing + steps + double landing
    K0("LIGHT_GRAY_CONCRETE", w, 1, d, 6, hoehe, tiefe);
    K("AIR", w + 1, 1, d + 1, 4, hoehe, tiefe - 2);
    K("AIR", w + 1, 1, tuerHinten ? d : d + tiefe - 1, 2, 3, 1);  // door

    if (!lobby) {
        Treppenlauf(w, 0, d, Lauf(k));
        return;
    }
    // The lobby is six storeys tall without floors in between, so the
    // stairwell gets its own landings there.
    for (var j = 0; j < 6; j++) {
        var basis = j * HoeheStockwerk;
        if (j > 0) {
            K("SMOOTH_STONE", w + 1, basis, d + 1, 4, 1, 1);
            K("SMOOTH_STONE", w + 1, basis, d + Stufen + 2, 4, 1, 2);
        }
        // j = 5 is the odd flight, so storey 0 above starts again with lane 0
        Treppenlauf(w, basis, d, Lauf(j));
    }
}

// The three stairwells: south-west, south-east, and one north of the corridor
var Treppenhaeuser = [
    { w: 0,  d: 6,  hinten: false },
    { w: 56, d: 6,  hinten: false },
    { w: 28, d: 22, hinten: true  }
];

// Holes in the slab at height h for the stair flights with the given lane
function Treppenloecher(h, lauf, dick) {
    Treppenhaeuser.forEach(function (t) {
        var spur = (lauf === 0) ? t.w + 1 : t.w + 3;
        K("AIR", spur, h, t.d + 2, 2, dick, Stufen);
    });
}

// ── Core: rest rooms, service rooms, air shafts ─────────────────────────────

function Waschraum(w, bw) {
    var a = w + 1, b = w + bw - 2;
    K("CAULDRON", a, 1, 1, 3, 1, 1);                   // wash basins
    for (var s = a + 4; s + 1 <= b; s += 2) {
        K("WHITE_CONCRETE", s, 1, 1, 1, 3, 2);         // stall partition
        K("QUARTZ_SLAB", s + 1, 1, 1, 1, 1, 1);        // toilet
    }
}

function Raeume(hoehe) {
    // South side of the core: men's and women's rest rooms, janitor closet
    K0("WHITE_CONCRETE", 6,  1, 0, 12, Raum, 6);  K("AIR", 11, 1, 5, 2, 2, 1);
    K0("WHITE_CONCRETE", 18, 1, 0, 11, Raum, 6);  K("AIR", 23, 1, 5, 1, 2, 1);
    K0("WHITE_CONCRETE", 33, 1, 0, 11, Raum, 6);  K("AIR", 38, 1, 5, 1, 2, 1);
    Waschraum(6, 12);
    Waschraum(18, 11);

    // North side: electrical room, telephone room, storage
    K0("WHITE_CONCRETE", 6,  1, 33, 12, Raum, 7);  K("AIR", 11, 1, 33, 2, 2, 1);
    K0("WHITE_CONCRETE", 18, 1, 33, 11, Raum, 7);  K("AIR", 23, 1, 33, 1, 2, 1);
    K0("WHITE_CONCRETE", 33, 1, 33, 11, Raum, 7);  K("AIR", 38, 1, 33, 1, 2, 1);
    K("IRON_BLOCK", 8,  1, 37, 8, 3, 1);           // switchboards
    K("IRON_BLOCK", 35, 1, 37, 7, 2, 1);           // telephone racks
    K0("WHITE_CONCRETE", 28, 1, 30, 6, Raum, 10);  // closet behind stair 2

    // Air shafts ("A.C. shaft"): solid, they run through every floor
    K("LIGHT_GRAY_CONCRETE", 1,  0, 1,  4,  hoehe + 1, 4);
    K("LIGHT_GRAY_CONCRETE", 57, 0, 1,  4,  hoehe + 1, 4);
    K("LIGHT_GRAY_CONCRETE", 44, 0, 1,  12, hoehe + 1, 5);
    K("LIGHT_GRAY_CONCRETE", 44, 0, 33, 12, hoehe + 1, 6);
    K("LIGHT_GRAY_CONCRETE", 1,  0, 30, 4,  hoehe + 1, 9);
    K("LIGHT_GRAY_CONCRETE", 57, 0, 30, 4,  hoehe + 1, 9);
}

// ── The whole core ──────────────────────────────────────────────────────────
// South row of elevators | main corridor | north row of elevators.

function BaueKern(E, k, hoehe) {
    K0("WHITE_CONCRETE", 0, 1, 0, KernBreite, hoehe, KernTiefe);

    E.k = k;
    [[5, "sued"], [22, "nord"]].forEach(function (r) {
        Aufzugbank(6,  r[0], 4, undefined,               E, hoehe);
        Aufzugbank(18, r[0], 3, Expressziele[r[1] + 18], E, hoehe);
        Aufzugbank(33, r[0], 3, Expressziele[r[1] + 33], E, hoehe);
        Aufzugbank(44, r[0], 4, undefined,               E, hoehe);
    });

    Raeume(hoehe);

    Treppenhaeuser.forEach(function (t) {
        Treppenhaus(t.w, t.d, t.hinten, hoehe, k, E.lobby);
    });

    // Openings: main corridor at both ends, cross corridor to the south
    K("AIR", 0,              1, 18, 1, 3, 3);
    K("AIR", KernBreite - 1, 1, 18, 1, 3, 3);
    K("AIR", 30,             1, 0,  2, 3, 1);

    BaueKernLicht(E.lobby);
}

// ── Core: glowstone lights in corridors, lobbies, rooms and stairwells ─────
// Ceiling lights hang in the top block of the room, above head height.
// Stairwells get their lights in the side walls, so they never block a step.

function BaueKernLicht(lobby) {
    var decke = Raum;

    for (var w = 3; w < KernBreite - 1; w += 6) {
        K("GLOWSTONE", w, decke, 19, 1, 1, 1);         // main corridor
    }
    K("GLOWSTONE", 30, decke, 4,  1, 1, 1);            // cross corridor
    K("GLOWSTONE", 30, decke, 10, 1, 1, 1);

    [11, 23, 38, 49].forEach(function (w) {            // elevator lobbies
        K("GLOWSTONE", w, decke, 8,  1, 1, 1);
        K("GLOWSTONE", w, decke, 14, 1, 1, 1);
        K("GLOWSTONE", w, decke, 25, 1, 1, 1);
        K("GLOWSTONE", w, decke, 31, 1, 1, 1);
    });

    [11, 23, 38].forEach(function (w) {                // rooms south and north
        K("GLOWSTONE", w, decke, 3,  1, 1, 1);
        K("GLOWSTONE", w, decke, 36, 1, 1, 1);
    });
    K("GLOWSTONE", 30, decke, 35, 1, 1, 1);            // closet behind stair 2

    var ebenen = lobby ? 6 : 1;
    Treppenhaeuser.forEach(function (t) {
        for (var j = 0; j < ebenen; j++) {
            var h = j * HoeheStockwerk + 3;
            K("GLOWSTONE", t.w,     h, t.d + 4, 1, 1, 1);  // left wall
            K("GLOWSTONE", t.w + 5, h, t.d + 4, 1, 1, 1);  // right wall
        }
    });
}

// ── Holes for whatever comes up from the storey below ──────────────────────

var Rolltreppen = [KW - 3, KW + KernBreite + 1];  // right-axis position
var RolltreppeD = KT + 17;                        // foot of the escalator

function BaueDurchbrueche(k) {
    Treppenloecher(0, Lauf(k - 1), 2);
    if (Art(k - 1) === "skylobby") {
        Rolltreppen.forEach(function (w) {
            Quader("AIR", w, 0, RolltreppeD + 1, 2, 2, Stufen);
        });
    }
}

// ── Outside the core: lights and furniture ─────────────────────────────────

// Sea lanterns in the slab: ceiling lights for the floor below
function BaueLichter() {
    for (var w = 3; w < Breite; w += 6) {
        for (var d = 3; d < Breite; d += 6) {
            if (!ImKern(w, d, 1)) Quader("SEA_LANTERN", w, 0, d, 1, 1, 1);
        }
    }
}

// Hanging glowstone lights, for floors without a lit slab above
function BaueHaengelichter() {
    for (var w = 3; w < Breite; w += 6) {
        for (var d = 3; d < Breite; d += 6) {
            if (!ImKern(w, d, 1)) Quader("GLOWSTONE", w, Raum, d, 1, 1, 1);
        }
    }
}

function Teppich(mat) {
    Quader(mat, 1, 1, 1, Breite - 1, 1, KT - 1);
    Quader(mat, 1, 1, KT + KernTiefe, Breite - 1, 1, Breite - KT - KernTiefe);
    Quader(mat, 1, 1, KT, KW - 1, 1, KernTiefe);
    Quader(mat, KW + KernBreite, 1, KT, Breite - KW - KernBreite, 1, KernTiefe);
}

function BaueBuero() {
    Teppich("LIGHT_GRAY_CARPET");

    // Desks (1.3 m) with a chair, one workplace every 3.3 x 4 m
    for (var w = 5; w + 2 < Breite - 4; w += 5) {
        for (var d = 5; d + 1 < Breite - 4; d += 6) {
            if (ImKern(w, d, 5) || ImKern(w + 1, d + 1, 5)) continue;
            Quader("SPRUCE_PLANKS", w, 1, d, 2, 1, 1);
            Quader("SPRUCE_SLAB",   w, 1, d + 1, 1, 1, 1);
        }
    }
}

function BaueSkylobby() {
    // Dark stone border round the core, like the stone floor of the sky lobby
    Quader("POLISHED_BLACKSTONE", KW - 2, 0, KT - 2, KernBreite + 4, 1, 2);
    Quader("POLISHED_BLACKSTONE", KW - 2, 0, KT + KernTiefe, KernBreite + 4, 1, 2);
    Quader("POLISHED_BLACKSTONE", KW - 2, 0, KT, 2, 1, KernTiefe);
    Quader("POLISHED_BLACKSTONE", KW + KernBreite, 0, KT, 2, 1, KernTiefe);

    // Escalators at both ends of the core, up to the floor above
    Rolltreppen.forEach(function (w) {
        for (var i = 1; i <= Stufen; i++) {
            Quader("BLACK_CONCRETE", w, 1, RolltreppeD + i, 2, i, 1);
        }
    });

    // Information desk in front of the core
    Quader("POLISHED_GRANITE", KW + 26, 1, KT - 6, 10, 1, 2);

    // Benches and planters in the waiting area
    for (var w = 6; w + 4 < Breite - 5; w += 10) {
        for (var d = 6; d + 2 < Breite - 5; d += 10) {
            if (ImKern(w, d, 6) || ImKern(w + 3, d + 1, 6)) continue;
            Quader("DARK_OAK_SLAB", w, 1, d, 4, 1, 1);
            Quader("MOSS_BLOCK", w + 1, 1, d + 2, 2, 1, 1);
            Quader("AZALEA",     w + 1, 2, d + 2, 2, 1, 1);
        }
    }
}

function BaueTechnik() {
    // Chillers along the north and south side
    for (var w = 8; w + 8 < Breite - 4; w += 12) {
        Quader("IRON_BLOCK", w, 1, 8, 8, 3, 5);
        Quader("IRON_BLOCK", w, 1, Breite - 13, 8, 3, 5);
    }
    // Fans along the east and west side
    for (var d = KT + 4; d + 4 < KT + KernTiefe; d += 8) {
        Quader("LIGHT_GRAY_CONCRETE", 6, 1, d, 4, 3, 4);
        Quader("LIGHT_GRAY_CONCRETE", Breite - 10, 1, d, 4, 3, 4);
    }
    // Pipes under the ceiling
    Quader("WAXED_COPPER_BLOCK", 4, Raum, 18, Breite - 8, 1, 1);
    Quader("WAXED_COPPER_BLOCK", 4, Raum, Breite - 19, Breite - 8, 1, 1);
}

// "Windows on the World": tables along the windows, a bar in front of the
// core, the kitchen behind it on the north side.
function BaueRestaurant() {
    Teppich("RED_CARPET");

    // Tables for four in two rings along the windows
    for (var ring = 0; ring < 2; ring++) {
        var a = 4 + ring * 7, b = Breite - 6 - ring * 7;
        for (var p = a; p <= b; p += 6) {
            [[p, a], [p, b], [a, p], [b, p]].forEach(function (t) {
                if (ImKern(t[0], t[1], 6)) return;
                Quader("DARK_OAK_PLANKS", t[0], 1, t[1], 1, 1, 1);  // table
                Quader("SPRUCE_SLAB", t[0] - 1, 1, t[1], 1, 1, 1);  // chairs
                Quader("SPRUCE_SLAB", t[0] + 1, 1, t[1], 1, 1, 1);
                Quader("SPRUCE_SLAB", t[0], 1, t[1] - 1, 1, 1, 1);
                Quader("SPRUCE_SLAB", t[0], 1, t[1] + 1, 1, 1, 1);
            });
        }
    }

    // Bar in front of the core with stools
    Quader("POLISHED_GRANITE", KW + 16, 1, KT - 5, 30, 1, 1);
    for (var s = KW + 17; s < KW + 46; s += 3) Quader("BIRCH_SLAB", s, 1, KT - 6, 1, 1, 1);
    Quader("BARREL", KW + 16, 1, KT - 3, 30, 1, 1);

    // Kitchen behind the core: stoves, ovens, sinks, work tops
    var kd = KT + KernTiefe + 3;
    Quader("SMOKER",         KW + 10, 1, kd,     14, 1, 1);
    Quader("FURNACE",        KW + 26, 1, kd,     14, 1, 1);
    Quader("CAULDRON",       KW + 10, 1, kd + 4, 6,  1, 1);
    Quader("CRAFTING_TABLE", KW + 18, 1, kd + 4, 22, 1, 1);
    Quader("WHITE_CONCRETE", KW + 8,  1, kd + 7, 34, 2, 1);  // kitchen wall
}

// ── Basements ───────────────────────────────────────────────────────────────

function KellerSchale() {
    Quader("AIR", 1, 1, 1, Breite - 1, Raum, Breite - 1);         // dig out
    Quader("SMOOTH_STONE", 0, 0, 0, Breite + 1, 1, Breite + 1);   // floor
    Waende("POLISHED_ANDESITE", 0, 1, 0, Breite + 1, Raum, Breite + 1);  // outer wall
}

// Concourse: shops along the outer walls, a wide shopping corridor round the core
function BaueConcourse() {
    Teppich("WHITE_CARPET");
    for (var p = 2; p + 10 < Breite - 1; p += 11) {
        [[p, 1], [p, Breite - 9]].forEach(function (s) {
            Waende("WHITE_CONCRETE", s[0], 1, s[1], 11, Raum, 9);
            Quader("GLASS", s[0] + 1, 1, s[1] === 1 ? s[1] + 8 : s[1], 9, 3, 1);  // shop window
            Quader("AIR",   s[0] + 5, 1, s[1] === 1 ? s[1] + 8 : s[1], 2, 2, 1);  // shop door
            Quader("BOOKSHELF", s[0] + 1, 1, s[1] === 1 ? s[1] + 1 : s[1] + 7, 9, 2, 1);  // shelves
            Quader("SPRUCE_PLANKS", s[0] + 3, 1, s[1] + 4, 5, 1, 1);  // counter
        });
    }
}

// Service level: loading dock with trucks and pallets
function BaueService() {
    for (var w = 6; w + 4 < Breite - 4; w += 9) {
        Quader("WHITE_CONCRETE", w, 1, 4, 3, 3, 6);       // truck box
        Quader("BLUE_CONCRETE",  w, 1, 10, 3, 2, 2);      // cab
        Quader("BLACK_STAINED_GLASS", w, 2, 11, 3, 1, 1); // windscreen
        Quader("BARREL", w, 1, Breite - 10, 3, 2, 3);     // pallets
    }
}

// Parking: rows of cars between white lines
var Autofarben = ["RED_CONCRETE", "BLUE_CONCRETE", "WHITE_CONCRETE", "BLACK_CONCRETE",
                  "YELLOW_CONCRETE", "LIGHT_GRAY_CONCRETE", "GREEN_CONCRETE"];

function BaueParken(ebene) {
    var n = ebene;
    for (var w = 3; w + 3 < Breite - 2; w += 4) {
        [4, Breite - 11].forEach(function (d) {
            Quader("WHITE_CONCRETE", w - 1, 0, d, 1, 1, 7);      // parking line
            if ((w + d + n) % 5 === 0) return;                    // free space
            var farbe = Autofarben[(w * 7 + d + n * 3) % Autofarben.length];
            Quader(farbe, w, 1, d + 1, 2, 1, 5);                  // car body
            Quader("BLACK_STAINED_GLASS", w, 2, d + 2, 2, 1, 3);  // roof and windows
        });
    }
    // Cars along the east and west side too
    for (var d = KT; d + 3 < KT + KernTiefe; d += 4) {
        [4, Breite - 11].forEach(function (w) {
            Quader("WHITE_CONCRETE", w, 0, d - 1, 7, 1, 1);
            if ((w + d + n) % 4 === 0) return;
            var farbe = Autofarben[(w + d * 3 + n) % Autofarben.length];
            Quader(farbe, w + 1, 1, d, 5, 1, 2);
            Quader("BLACK_STAINED_GLASS", w + 2, 2, d, 3, 1, 2);
        });
    }
}

// Storage level: tenant storage cages with chests
function BaueLager() {
    for (var w = 4; w + 6 < Breite - 3; w += 8) {
        [4, Breite - 11].forEach(function (d) {
            Waende("IRON_BARS", w, 1, d, 7, 3, 7);
            Quader("AIR",   w + 3, 1, d, 1, 2, 1);   // cage door
            Quader("CHEST", w + 1, 1, d + 5, 2, 1, 1);
            Quader("BARREL", w + 4, 1, d + 5, 2, 2, 1);
        });
    }
}

function BaueKeller(b) {
    Ebene(-b * HoeheStockwerk);
    KellerSchale();
    var art = Kellerart[b - 1];
    if (art === "concourse") BaueConcourse();
    if (art === "service")   BaueService();
    if (art === "parken")    BaueParken(b);
    if (art === "lager")     BaueLager();
    BaueHaengelichter();
    BaueKern({ art: "keller", keller: true, boden: b === AnzahlKeller }, -b, Raum);
    // Hole in this floor for the flight coming up from the level below
    if (b < AnzahlKeller) Treppenloecher(0, Lauf(-(b + 1)), 1);
}

// ── Ground floor: lobby ─────────────────────────────────────────────────────

function BaueBodenplatte() {
    Quader("QUARTZ_BLOCK", 0, 0, 0, Breite + 1, 1, Breite + 1);
}

// Six-storey lobby facade: one iron column, two glass, on all four sides,
// with an entrance in the middle of each side.
function BaueStockwerkeUnten6() {
    var hoehe = 6 * HoeheStockwerk;
    for (var i = 0; i <= Breite; i++) {
        var mat = (i % 3 === 0) ? "IRON_BLOCK" : "GLASS";
        Quader(mat, i, 0, 0, 1, hoehe, 1);
        Quader(mat, i, 0, Breite, 1, hoehe, 1);
        Quader(mat, 0, 0, i, 1, hoehe, 1);
        Quader(mat, Breite, 0, i, 1, hoehe, 1);
    }
    var mitte = Math.floor(Breite / 2) - 2;
    Quader("AIR", mitte, 1, 0, 4, 4, 1);
    Quader("AIR", mitte, 1, Breite, 4, 4, 1);
    Quader("AIR", 0, 1, mitte, 1, 4, 4);
    Quader("AIR", Breite, 1, mitte, 1, 4, 4);
}

// Reception desk between the south entrance and the core
function BaueEmpfang() {
    var w0 = KW + 20, d0 = KT - 12;
    Quader("POLISHED_GRANITE", w0, 1, d0, 22, 1, 1);       // counter
    Quader("POLISHED_GRANITE", w0, 1, d0 + 1, 1, 1, 3);    // sides
    Quader("POLISHED_GRANITE", w0 + 21, 1, d0 + 1, 1, 1, 3);
    Quader("BELL",    w0 + 11, 2, d0, 1, 1, 1);
    Quader("LANTERN", w0 + 2,  2, d0, 1, 1, 1);
    Quader("LANTERN", w0 + 19, 2, d0, 1, 1, 1);
    Quader("BIRCH_SLAB", w0 + 6,  1, d0 + 2, 1, 1, 1);     // chairs for the staff
    Quader("BIRCH_SLAB", w0 + 15, 1, d0 + 2, 1, 1, 1);
    Quader("LECTERN", w0 + 11, 1, d0 + 3, 1, 1, 1);        // visitors' book
}

// Mezzanine halfway up the lobby: a gallery 7 blocks wide that runs once
// round the hall along the inside of the facade, with a glass railing on
// the hall side and lights underneath. Open stairs on the south and north
// side lead up from the hall.
function BaueZwischengeschoss() {
    var h = 3 * HoeheStockwerk;
    var tief = 7, innen = Breite - 2 * tief - 1;   // ring 1..7 and 93..99

    Quader("QUARTZ_BLOCK", 1, h, 1, Breite - 1, 1, tief);                    // south
    Quader("QUARTZ_BLOCK", 1, h, Breite - tief, Breite - 1, 1, tief);        // north
    Quader("QUARTZ_BLOCK", 1, h, tief + 1, tief, 1, innen);                  // west
    Quader("QUARTZ_BLOCK", Breite - tief, h, tief + 1, tief, 1, innen);      // east

    // Glass railing along the inner edge
    Waende("GLASS", tief, h + 1, tief, Breite + 1 - 2 * tief, 1, Breite + 1 - 2 * tief);

    // Lights: glowstone in the gallery floor, sea lanterns hanging underneath
    var mitte = Math.floor(tief / 2) + 1;
    for (var p = 3; p < Breite - 1; p += 6) {
        [[p, mitte], [p, Breite - mitte], [mitte, p], [Breite - mitte, p]].forEach(function (t) {
            Quader("GLOWSTONE",   t[0], h,     t[1], 1, 1, 1);
            Quader("SEA_LANTERN", t[0], h - 1, t[1], 1, 1, 1);
        });
    }

    // Open stairs, three wide, from the hall up to the gallery
    [[tief + 1, tief], [Breite - tief - 3, Breite - tief]].forEach(function (seite) {
        for (var i = 1; i < h; i++) {
            Quader("POLISHED_ANDESITE", 19 + i, 1, seite[0], 1, i, 3);
        }
        Quader("AIR", 31, h + 1, seite[1], 3, 1, 1);  // gap in the railing at the top
    });
}

// Directory on the south wall of the core: one sign per group of floors
var Anzeige = { buero: "Büros", technik: "Technik", skylobby: "Sky Lobby", restaurant: "Restaurant" };
var KellerAnzeige = ["Ladenpassage", "Lieferzone", "Parkdeck oben", "Parkdeck Mitte",
                     "Parkdeck unten", "Lager"];

function WTCEtage(k) {
    return Math.round(ErsteEtage + k * (LetzteEtage - ErsteEtage) / Math.max(1, AnzahlStockwerke - 1));
}

function Wegweiser() {
    if (!drone.sign) {
        player.sendMessage("§eThis jsmn version cannot write signs yet; the directory is left out.");
        return;
    }
    var schilder = [["WTC 1", "Wegweiser", "", ""]];
    schilder.push(mitDeck ? ["Dach", "Aussichts-", "plattform", "über Treppe"]
                          : ["Dach", "Antenne", AntenneHoehe + " Blöcke", ""]);

    // Storeys from the top down, consecutive floors of one kind together
    var gruppen = [];
    for (var k = 0; k < AnzahlStockwerke; k++) {
        var art = Art(k), g = gruppen[gruppen.length - 1];
        if (g && g.art === art) g.bis = k; else gruppen.push({ art: art, von: k, bis: k });
    }
    gruppen.reverse().forEach(function (g) {
        var etage = "Etage " + (g.von + 1) + (g.bis > g.von ? "-" + (g.bis + 1) : "");
        var wtc = [];
        for (var k = g.von; k <= g.bis; k++) {
            wtc = wtc.concat(EtagenNummer[k] || [WTCEtage(k)]);
        }
        var wtcText = "WTC " + (wtc.length > 2 ? wtc[0] + "-" + wtc[wtc.length - 1] : wtc.join("/"));
        var express = false;
        for (var z in Expressziele) if (Expressziele[z] >= g.von && Expressziele[z] <= g.bis) express = true;
        var lift = (g.art === "technik" && g.bis !== AnzahlStockwerke - 1) ? "nur Treppe" :
                   (express ? "Gelb + Express" : "Lift gelb");
        schilder.push([etage, Anzeige[g.art], wtcText, lift]);
    });
    schilder.push(["EG", "Lobby", "Empfang", "Zwischengeschoss"]);
    for (var b = 1; b <= AnzahlKeller; b++) {
        schilder.push(["UG " + b, KellerAnzeige[b - 1], "", "Lift gelb"]);
    }
    schilder.push(["Lift gelb:", "Springen = hoch", "Schleichen = halt", "loslassen = runter"]);
    schilder.push(["Express grün:", "hoch, oben", "aus dem Wasser", "aussteigen"]);
    schilder.push(["Express rot:", "runter, unten", "im Wasser", "landen"]);

    // One row at eye height, left and right of the cross corridor
    var spalten = [];
    for (var s = 2; s < 29; s++) spalten.push(s);
    for (var s2 = 33; s2 < KernBreite - 2; s2++) spalten.push(s2);
    schilder.forEach(function (t, i) {
        if (i >= spalten.length) return;
        Bei(KW + spalten[i], 2, KT - 1).sign(t[0], t[1], t[2], t[3]);
        if ((i + 1) % 4 === 0) Quader("GLOWSTONE", KW + spalten[i], 3, KT - 1, 1, 1, 1);  // light over every 4th sign
    });
}

function BaueLobby() {
    Ebene(0);
    BaueBodenplatte();
    Quader("AIR", 1, 1, 1, Breite - 1, LobbyHoehe, Breite - 1);  // clear terrain
    BaueStockwerkeUnten6();
    if (!MitInnenausbau) return;
    BaueKern({ art: "lobby", lobby: true, boden: AnzahlKeller === 0 }, -1, LobbyHoehe);
    if (AnzahlKeller > 0) Treppenloecher(0, Lauf(-1), 1);
    BaueEmpfang();
    BaueZwischengeschoss();
    Wegweiser();
}

// ── Interior of one upper storey ────────────────────────────────────────────
// Called with the drone at the corner of the floor slab, in the slab's frame.

function BaueInnenausbau(k) {
    drone.chkpt("ebene");
    var art = Art(k);
    var oben = (k === AnzahlStockwerke - 1);
    BaueLichter();
    if (art === "buero")      BaueBuero();
    if (art === "skylobby")   BaueSkylobby();
    if (art === "technik")    BaueTechnik();
    if (art === "restaurant") BaueRestaurant();
    if (oben) BaueHaengelichter();  // the roof has no lights in it
    BaueKern({ art: art, oben: oben }, k, Raum);
    BaueDurchbrueche(k);
    drone.move("ebene");
}

// ── Floor slab between storeys ─────────────────────────────────────────────
// One block wider than Breite: the facade runs on a ring of Breite + 1 blocks.

function BaueZwischendecke() {
    drone.box("QUARTZ_BLOCK", Breite + 1, 1, Breite + 1);
}

// ── One upper storey: iron/glass facade on all 4 sides ─────────────────────

function BaueStockwerk() {
    for (var j = 0; j < 4; j++) {
        for (var i = 0; i < Breite / 2; i++) {
            drone.back(1);
            drone.box("IRON_BLOCK", 1, HoeheStockwerk, 1);
            drone.back(1);
            drone.box("GLASS", 1, HoeheStockwerk, 1);
        }
        drone.turn(3);
    }
}

// ── Roof slab ───────────────────────────────────────────────────────────────

function BaueDach() {
    drone.box("QUARTZ_BLOCK", Breite + 1, 1, Breite + 1);
}

// ── Observation deck on the roof ────────────────────────────────────────────
// After the "Top of the World" deck: a raised promenade set back from the
// edge, glass parapet, telescopes, benches and lanterns. The three stairwells
// come up onto the roof in small stair houses.

function BaueAussichtsplattform() {
    Ebene(6 * HoeheStockwerk + AnzahlStockwerke * HoeheStockwerk);  // roof slab
    var oberstes = AnzahlStockwerke - 1;

    // Stair houses: the top flight comes up through the roof into them
    Treppenloecher(0, Lauf(oberstes), 1);
    var tiefe = Stufen + 5;
    Treppenhaeuser.forEach(function (t) {
        K0("LIGHT_GRAY_CONCRETE", t.w, 1, t.d, 6, Raum, tiefe);
        K("LIGHT_GRAY_CONCRETE", t.w, Raum + 1, t.d, 6, 1, tiefe);           // roof
        K("AIR", t.w + 1, 1, t.hinten ? t.d : t.d + tiefe - 1, 2, 3, 1);    // door
        K("GLOWSTONE", t.w, 3, t.d + 4, 1, 1, 1);
        K("GLOWSTONE", t.w + 5, 3, t.d + 4, 1, 1, 1);
    });

    // Glass parapet along the edge, two blocks high
    Waende("GLASS", 0, 1, 0, Breite + 1, 2, Breite + 1);

    // Raised promenade, 6 wide, 8 blocks in from the edge
    var a = 8, breit = Breite + 1 - 16;
    Waende("POLISHED_ANDESITE", a, 1, a, breit, 1, breit);
    for (var r = 1; r < 6; r++) Waende("POLISHED_ANDESITE", a + r, 1, a + r, breit - 2 * r, 1, breit - 2 * r);
    Waende("GLASS", a + 5, 2, a + 5, breit - 10, 1, breit - 10);           // inner railing
    var mitte = Math.floor(Breite / 2);
    Quader("AIR", mitte - 1, 2, a + 5, 3, 1, 1);                            // gaps to the stairs
    Quader("AIR", mitte - 1, 2, a + breit - 6, 3, 1, 1);

    // Telescopes and benches along the parapet, lanterns on posts
    for (var p = 6; p < Breite - 4; p += 8) {
        [[p, 2], [p, Breite - 2], [2, p], [Breite - 2, p]].forEach(function (t) {
            Quader("IRON_BARS", t[0], 1, t[1], 1, 1, 1);
            Quader("LIGHTNING_ROD", t[0], 2, t[1], 1, 1, 1);
        });
        [[p + 3, 4], [p + 3, Breite - 4], [4, p + 3], [Breite - 4, p + 3]].forEach(function (t) {
            if (t[0] < Breite - 3 && t[1] < Breite - 3) Quader("SPRUCE_SLAB", t[0], 1, t[1], 1, 1, 1);
        });
    }
    for (var q = a + 4; q < a + breit; q += 12) {
        [[q, a + 2], [q, a + breit - 3], [a + 2, q], [a + breit - 3, q]].forEach(function (t) {
            Quader("OAK_FENCE", t[0], 2, t[1], 1, 2, 1);
            Quader("LANTERN",   t[0], 4, t[1], 1, 1, 1);
        });
    }
}

// ── Antenna on the roof ─────────────────────────────────────────────────────
// After the antenna on WTC 1: a base housing, a lattice mast with service
// platforms, a slim top mast and a lightning rod at the tip. Magma blocks
// glow red as aircraft warning lights.

function BaueAntenne() {
    Ebene(6 * HoeheStockwerk + AnzahlStockwerke * HoeheStockwerk);  // roof slab
    var m = Math.floor(Breite / 2);
    var sockel = 4, spitze = 2;
    var gitter = Math.floor((AntenneHoehe - sockel - spitze) * 0.6);
    var mast   = AntenneHoehe - sockel - spitze - gitter;

    Quader("LIGHT_GRAY_CONCRETE", m - 4, 1, m - 4, 9, sockel, 9);    // base housing
    [[m - 4, m - 4], [m + 4, m - 4], [m - 4, m + 4], [m + 4, m + 4]].forEach(function (e) {
        Quader("MAGMA_BLOCK", e[0], sockel, e[1], 1, 1, 1);
    });

    var h = sockel + 1;
    for (var i = 0; i < gitter; i++, h++) {                          // lattice mast
        Waende("IRON_BARS", m - 1, h, m - 1, 3, 1, 3);
        Quader("IRON_BLOCK", m, h, m, 1, 1, 1);
        if (i > 0 && i % 10 === 0) Waende("IRON_BLOCK", m - 2, h, m - 2, 5, 1, 5);  // platform
        if (i % 8 === 7) Quader("MAGMA_BLOCK", m - 1, h, m - 1, 1, 1, 1);           // warning light
    }
    for (var j = 0; j < mast; j++, h++) {                            // slim top mast
        Quader(j % 8 === 7 ? "MAGMA_BLOCK" : "IRON_BLOCK", m, h, m, 1, 1, 1);
    }
    Quader("MAGMA_BLOCK", m, h - 1, m, 1, 1, 1);                     // light at the top
    Quader("LIGHTNING_ROD", m, h, m, 1, spitze, 1);
}

// ── Main build sequence ─────────────────────────────────────────────────────

if (AnzahlStockwerke < 1) {
    player.sendMessage("§cNot enough space above you to build the tower. Move to lower ground.");
} else if (MitInnenausbau && Breite < KernBreite + 20) {
    player.sendMessage("§cBreite must be at least " + (KernBreite + 20) + " for the interior. Set MitInnenausbau = false or make the tower wider.");
} else {
player.sendMessage("Building Twin Tower XL (" + AnzahlKeller + " basements, " + AnzahlStockwerke +
    " floors, from Y=" + (bodenY - AnzahlKeller * HoeheStockwerk) + " to Y=" +
    (bodenY + fixedHeight + AnzahlStockwerke * HoeheStockwerk) + ") — please wait...");

// The marked block is the centre of the tower; "turm" is the corner of its
// footprint at the height of the marked block.
var halbe = Math.floor(Breite / 2);
drone.down(1).left(halbe).back(halbe);
drone.chkpt("turm");

if (VorherAbreissen) {
    // Top down, one layer at a time: anything resting on a block (carpet,
    // plants, vines) is gone before the block under it, so nothing drops.
    var unten = -AnzahlKeller * HoeheStockwerk;
    for (var y = maxBuildY - bodenY; y >= unten; y--) {
        Ebene(y);
        Quader("AIR", 0, 0, 0, Breite + 1, 1, Breite + 1);
    }
}

for (var b = AnzahlKeller; b >= 1; b--) BaueKeller(b);
BaueLobby();

Ebene(6 * HoeheStockwerk);
drone.turn(3);

for (var k = 0; k < AnzahlStockwerke; k++) {
    drone.turn(1);
    BaueZwischendecke();
    if (MitInnenausbau) BaueInnenausbau(k);
    drone.turn(3);
    BaueStockwerk();
    drone.up(HoeheStockwerk);
}

drone.turn(1);
BaueDach();
if (mitDeck) BaueAussichtsplattform(); else BaueAntenne();

var totalHeight = (6 + AnzahlStockwerke) * HoeheStockwerk + 1;
player.sendMessage("Twin Tower XL complete! Height: " + totalHeight + " blocks above ground.");

if (MitInnenausbau) {
    var liste = { skylobby: [], technik: [], restaurant: [] };
    for (var n = 0; n < AnzahlStockwerke; n++) {
        if (Etagenart[n]) liste[Etagenart[n]].push((n + 1) + " (WTC " + EtagenNummer[n].join("/") + ")");
    }
    player.sendMessage("Basements: " + Kellername.slice(0, AnzahlKeller).join(", "));
    player.sendMessage("Sky lobbies on storeys: " + liste.skylobby.join(", "));
    player.sendMessage("Restaurant on storeys: " + liste.restaurant.join(", "));
    player.sendMessage("Mechanical floors on storeys: " + liste.technik.join(", "));
    player.sendMessage("Elevators: yellow = local (climb the vines: jump up, sneak to stop), green = express up, red = express down.");
}
} // end height check
