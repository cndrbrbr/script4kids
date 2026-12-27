// Twin Tower
// Based on Twintower23.js by UmaruDoma
// https://github.com/UmaruDoma/Scriptcraft
//
// Interior after the original WTC 1 floor plans (83rd floor, 44th/78th floor
// sky lobbies, 7th floor mechanical level, stair sections).
// Scale: 1.5 blocks = 1 metre.

var Breite         = 100;  // width and depth of the tower footprint in blocks
var HoeheStockwerk = 5;    // height of each floor in blocks
var MitInnenausbau = true; // false = only facade and floor slabs (much faster)

// Calculate how many upper floors fit between the player's position
// and the world build limit (Y=319), accounting for the base slab,
// the 6-storey lower section, and the roof slab.
var startY           = Math.floor(player.getY());
var maxBuildY        = 319;
var fixedHeight      = 1 + (6 * HoeheStockwerk) + 1;  // base + lower section + roof
var AnzahlStockwerke = Math.floor((maxBuildY - startY - fixedHeight) / HoeheStockwerk);

// ── Interior dimensions (1.5 blocks = 1 m) ─────────────────────────────────
// The real core is 41.1 m x 26.5 m (135 ft x 87 ft) -> 62 x 40 blocks,
// centred in the floor, long side running east-west like on the plans.

var KernBreite = 62;
var KernTiefe  = 40;
var KW = Math.floor((Breite + 1 - KernBreite) / 2);  // core corner, right axis
var KT = Math.floor((Breite + 1 - KernTiefe) / 2);   // core corner, forward axis
var Raum   = HoeheStockwerk - 1;  // free height of a room
var Stufen = HoeheStockwerk - 1;  // steps per flight (one flight per floor)

// ── Which real floor does storey k stand for? ──────────────────────────────
// Upper storey 0 is the 7th floor and the top storey is the 110th floor.
// The tower in Minecraft has fewer floors than the real one, so the special
// floors are spread over the storeys we have.

var ErsteEtage = 7;
var LetzteEtage = 110;
var Etagenart = {};    // storey number -> "technik" or "skylobby"
var EtagenNummer = {}; // storey number -> real WTC floor(s) it stands for

function Markiere(etage, art) {
    var k = Math.round((etage - ErsteEtage) * Math.max(1, AnzahlStockwerke - 1) / (LetzteEtage - ErsteEtage));
    if (k < 0 || k >= AnzahlStockwerke || Etagenart[k] === "skylobby") return;
    if (Etagenart[k] !== art) EtagenNummer[k] = [];
    Etagenart[k] = art;
    EtagenNummer[k].push(etage);
}

// Mechanical floors (always two storeys) and the two sky lobbies of WTC 1
[7, 8, 41, 42, 75, 76, 108, 109].forEach(function (e) { Markiere(e, "technik"); });
[44, 78].forEach(function (e) { Markiere(e, "skylobby"); });

function Art(k) {
    return Etagenart[k] || "buero";
}

// Stair flights go forward on even storeys and back again on odd ones.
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

// ── Core: elevator shafts ───────────────────────────────────────────────────
// A shaft is 4 x 4 blocks (2.7 m). Inside it is open all the way down,
// so the shafts of all floors join up into one long shaft.

function Schacht(w, d, tuer, hoehe, offenUnten) {
    K0("GRAY_CONCRETE", w, 1, d, 4, hoehe, 4);
    K("AIR", w + 1, 1, d + 1, 2, hoehe, 2);
    if (offenUnten) K("AIR", w + 1, 0, d + 1, 2, 1, 2);
    if (tuer === "rechts") K("IRON_BLOCK", w + 3, 1, d + 1, 1, 3, 2);
    if (tuer === "links")  K("IRON_BLOCK", w,     1, d + 1, 1, 3, 2);
}

// An elevator bank: two columns of three shafts facing each other across
// a small elevator lobby that opens onto the main corridor.
function Aufzugbank(w, d, lobby, mitTueren, hoehe, offenUnten) {
    for (var i = 0; i < 3; i++) {
        Schacht(w,             d + 4 * i, mitTueren ? "rechts" : "", hoehe, offenUnten);
        Schacht(w + 4 + lobby, d + 4 * i, mitTueren ? "links"  : "", hoehe, offenUnten);
    }
}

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
// Local elevators stop on every floor, express elevators only in the
// lobby and the sky lobbies. Mechanical floors have no elevator doors.

function BaueKern(art, k, hoehe) {
    var lobby  = (art === "lobby");
    var lokal  = (art !== "technik");
    var express = lobby || art === "skylobby";

    K0("WHITE_CONCRETE", 0, 1, 0, KernBreite, hoehe, KernTiefe);

    [5, 22].forEach(function (reihe) {
        Aufzugbank(6,  reihe, 4, lokal,   hoehe, !lobby);
        Aufzugbank(18, reihe, 3, express, hoehe, !lobby);
        Aufzugbank(33, reihe, 3, express, hoehe, !lobby);
        Aufzugbank(44, reihe, 4, lokal,   hoehe, !lobby);
    });

    Raeume(hoehe);

    Treppenhaeuser.forEach(function (t) {
        Treppenhaus(t.w, t.d, t.hinten, hoehe, k, lobby);
    });

    // Openings: main corridor at both ends, cross corridor to the south
    K("AIR", 0,              1, 18, 1, 3, 3);
    K("AIR", KernBreite - 1, 1, 18, 1, 3, 3);
    K("AIR", 30,             1, 0,  2, 3, 1);
}

// ── Holes for whatever comes up from the storey below ──────────────────────

var Rolltreppen = [KW - 3, KW + KernBreite + 1];  // right-axis position
var RolltreppeD = KT + 17;                        // foot of the escalator

function BaueDurchbrueche(k) {
    var lauf = Lauf(k - 1);
    Treppenhaeuser.forEach(function (t) {
        var spur = (lauf === 0) ? t.w + 1 : t.w + 3;
        K("AIR", spur, 0, t.d + 2, 2, 2, Stufen);
    });
    if (Art(k - 1) === "skylobby") {
        Rolltreppen.forEach(function (w) {
            Quader("AIR", w, 0, RolltreppeD + 1, 2, 2, Stufen);
        });
    }
}

// ── Outside the core: ceiling lights and furniture ─────────────────────────

function BaueLichter() {
    for (var w = 3; w < Breite; w += 6) {
        for (var d = 3; d < Breite; d += 6) {
            if (!ImKern(w, d, 1)) Quader("SEA_LANTERN", w, 0, d, 1, 1, 1);
        }
    }
}

function BaueBuero() {
    // Carpet in the open office space around the core
    Quader("LIGHT_GRAY_CARPET", 1, 1, 1, Breite - 1, 1, KT - 1);
    Quader("LIGHT_GRAY_CARPET", 1, 1, KT + KernTiefe, Breite - 1, 1, Breite - KT - KernTiefe);
    Quader("LIGHT_GRAY_CARPET", 1, 1, KT, KW - 1, 1, KernTiefe);
    Quader("LIGHT_GRAY_CARPET", KW + KernBreite, 1, KT, Breite - KW - KernBreite, 1, KernTiefe);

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

// ── Interior of one upper storey ────────────────────────────────────────────
// Called with the drone at the corner of the floor slab, in the slab's frame.

function BaueInnenausbau(k) {
    drone.chkpt("ebene");
    var art = Art(k);
    BaueLichter();
    if (art === "buero")    BaueBuero();
    if (art === "skylobby") BaueSkylobby();
    if (art === "technik")  BaueTechnik();
    BaueKern(art, k, Raum);
    BaueDurchbrueche(k);
    drone.move("ebene");
}

// Core inside the six-storey lobby: shafts and stairs start at the ground
function BaueLobbyKern() {
    drone.turn(1);
    drone.chkpt("ebene");
    BaueKern("lobby", -1, 6 * HoeheStockwerk - 1);
    drone.move("ebene");
    drone.turn(3);
}

// ── Base slab ──────────────────────────────────────────────────────────────

function BaueBodenplatte() {
    drone.box("QUARTZ_BLOCK", Breite, 1, Breite);
}

// ── Lower section: 6-storey-tall iron/glass facade on all 4 sides ──────────

function BaueStockwerkeUnten6() {
    drone.turn(3);
    drone.back(1);
    for (var j = 0; j < 4; j++) {
        for (var i = 0; i < Breite / 3; i++) {
            drone.back(1);
            drone.box("IRON_BLOCK", 1, 6 * HoeheStockwerk, 1);
            drone.back(1);
            drone.box("GLASS", 1, 6 * HoeheStockwerk, 1);
            drone.back(1);
            drone.box("GLASS", 1, 6 * HoeheStockwerk, 1);
        }
        drone.turn(3);
    }
}

// ── Floor slab between storeys ─────────────────────────────────────────────
// One block wider than Breite: the facade runs on a ring of Breite + 1 blocks,
// so a Breite-wide slab left a gap along two sides.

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

// ── Main build sequence ─────────────────────────────────────────────────────

if (AnzahlStockwerke < 1) {
    player.sendMessage("§cNot enough space above you to build the tower. Move to lower ground.");
} else if (MitInnenausbau && Breite < KernBreite + 20) {
    player.sendMessage("§cBreite must be at least " + (KernBreite + 20) + " for the interior. Set MitInnenausbau = false or make the tower wider.");
} else {
player.sendMessage("Building Twin Tower (" + AnzahlStockwerke + " floors, from Y=" + startY + " to Y=" + (startY + fixedHeight + AnzahlStockwerke * HoeheStockwerk) + ") — please wait...");

BaueBodenplatte();
BaueStockwerkeUnten6();
if (MitInnenausbau) BaueLobbyKern();
drone.up(6 * HoeheStockwerk);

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

var totalHeight = (6 + AnzahlStockwerke) * HoeheStockwerk + 1;
player.sendMessage("Twin Tower complete! Height: " + totalHeight + " blocks.");

if (MitInnenausbau) {
    var liste = { skylobby: [], technik: [] };
    for (var n = 0; n < AnzahlStockwerke; n++) {
        if (Etagenart[n]) liste[Etagenart[n]].push((n + 1) + " (WTC " + EtagenNummer[n].join("/") + ")");
    }
    player.sendMessage("Sky lobbies on storeys: " + liste.skylobby.join(", "));
    player.sendMessage("Mechanical floors on storeys: " + liste.technik.join(", "));
}
} // end height check
