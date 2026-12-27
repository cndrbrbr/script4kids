# Twin Tower XL: WTC 1 after the original plans

`twintowerXL.js` builds the north tower of the World Trade Center (WTC 1)
from the basements to the roof, laid out after the original floor plans:
the master plans of the basement levels, the 83rd floor (typical office
floor), the sky lobbies on the 44th and 78th floor, the 7th floor
mechanical level and the stair sections. The smaller `twintower.js` is
still there and unchanged.

Based on `twintower.js` / `Twintower23.js` by UmaruDoma
(<https://github.com/UmaruDoma/Scriptcraft>).

## Running it

Stand on the block that marks the centre of the tower and type:

```
/runscript twintowerXL              observation deck on the roof
/runscript twintowerXL false        antenna on the roof
/runscript twintowerXL false false  antenna, no interior (fast)
```

| Parameter | Setting in the script | `true` | `false` |
|---|---|---|---|
| 1st | `MitAussichtsplattform` | observation deck | antenna |
| 2nd | `MitInnenausbau` | full interior | facade and floor slabs only |
| 3rd | `VorherAbreissen` | clear the tower space first | build over whatever is there |

`ja`/`nein`, `an`/`aus` and `1`/`0` work too. A parameter you leave out
keeps the setting at the top of the script. Parameters need jsmn 1.2.0; on
an older plugin the script uses the settings in the file.

The marked block becomes the lobby floor. The basements are dug out below
it, the storeys go up as high as the world allows (build limit Y=319).
Starting at Y=64 gives 6 basements and 43 storeys with the observation deck,
36 with the antenna. Building takes a while, and the server stands still
meanwhile; if the game disconnects, join again when it is done.

Other settings at the top of the script: `Breite` (100), `HoeheStockwerk`
(5), `MaxKeller` (6), `AntenneHoehe` (40).

## Scale

**1.5 blocks = 1 metre.**

| Part | Real size | Blocks |
|---|---|---|
| Tower footprint | 63.4 m | 95 (the script uses 100) |
| Core | 41.1 m × 26.5 m | 62 × 40 |
| Elevator shaft | 2.7 m | 4 × 4 |
| Stairwell | 4 m × 6 m | 6 × 9 |
| Antenna | 110 m | 165 (the script uses 40: more does not fit under Y=319) |

## From the basement to the roof

The real tower has 110 floors, the Minecraft tower fewer. The special floors
are spread evenly over the storeys there are.

```mermaid
flowchart BT
    UG6["UG 6 Storage<br/>storage cages"]
    UG3["UG 3-5 Parking decks<br/>rows of cars"]
    UG2["UG 2 Service level<br/>loading dock, trucks"]
    UG1["UG 1 Concourse<br/>shops"]
    L["Lobby, 6 storeys high<br/>reception, gallery, directory"]
    T1["Mechanical floor WTC 7/8"]
    B1["Offices"]
    S1["Sky lobby WTC 44"]
    B2["Offices"]
    S2["Sky lobby WTC 78"]
    B3["Offices"]
    R["Restaurant WTC 106/107<br/>Windows on the World"]
    T4["Mechanical floor WTC 108/109"]
    D["Roof: observation deck or antenna"]
    UG6 --> UG3 --> UG2 --> UG1 --> L --> T1 --> B1 --> S1 --> B2 --> S2 --> B3 --> R --> T4 --> D
```

Mechanical floors WTC 41/42 and 75/76 sit just below the sky lobbies.

| Level | What is there |
|---|---|
| Basements | outer retaining wall, core with stairs and local elevators, hanging lights; shops, loading dock, parking or storage cages |
| Lobby | entrance in the middle of each side, reception desk, gallery round the hall, floor directory on signs |
| Office | carpet, desks with chairs, ceiling lights |
| Sky lobby | stone border, escalators to the floor above, info desk, benches, planters |
| Mechanical | chillers, fans, copper pipes under the ceiling |
| Restaurant | red carpet, tables for four along the windows, bar with stools, kitchen behind the core |
| Roof | observation deck: raised promenade, glass parapet, telescopes, benches, lanterns, stair houses. Or the antenna: base, lattice mast with platforms, slim mast, red warning lights |

## Lobby

- **Reception desk** between the south entrance and the core.
- **Gallery** halfway up the hall, 7 blocks wide, once round along the
  inside of the facade, with a glass railing towards the hall and lights
  underneath. Two open stairs lead up from the hall.
- **Floor directory**: a row of signs on the south wall of the core with
  every group of floors, its WTC floor numbers and which elevator stops
  there, plus a short guide to the elevators. Every 4th sign has a light
  above it. Needs `drone.sign` from jsmn 1.2.0.

## The core

The core sits in the middle of every level, long side east-west as on the
plans. Two rows of elevator banks face each other across the main corridor.

```mermaid
flowchart TB
    subgraph N["North side"]
        direction LR
        N1["Air shaft"] --- N2["Electrical room"] --- N3["Storage"] --- N4["Telephone room"] --- N5["Air shafts"]
    end
    subgraph NR["North row of elevators"]
        direction LR
        A2["Local"] --- B2["Express to the restaurant"] --- ST2["Stair 2"] --- C2["Express to the top floor"] --- D2["Local"]
    end
    K["Main corridor, open at both ends"]
    subgraph SR["South row of elevators"]
        direction LR
        ST1["Stair 1"] --- A1["Local"] --- B1["Express to sky lobby 1"] --- X["Cross corridor"] --- C1["Express to sky lobby 2"] --- D1["Local"] --- ST3["Stair 3"]
    end
    subgraph S["South side"]
        direction LR
        S1["Air shaft"] --- S2["Men's rest room"] --- S3["Women's rest room"] --- S4["Janitor"] --- S5["Air shafts"]
    end
    N --- NR --- K --- SR --- S
```

Corridors, elevator lobbies, rooms and stairwells have glowstone lights.

## Elevators

The colour above each door tells which kind it is, and a sign on that
coloured block says where the elevator goes: "Lift gelb, UG 6 bis Etage 43",
"Express ↑ nonstop nach Etage 16, Sky Lobby", "Express ↓ nonstop zur Lobby".

```mermaid
flowchart LR
    subgraph G["Yellow: local"]
        G1["Twisting vines through every floor"] --> G2["Jump: up<br/>Sneak: stop<br/>Let go: slowly down"]
    end
    subgraph E["Green and red: express"]
        E1["Lobby"] -- "green: bubble column,<br/>non-stop" --> E2["Destination<br/>water ends at floor level"]
        E2 -- "red: drop shaft" --> E3["Water pool<br/>in the lobby"]
    end
```

- **Local (yellow)**: a column of twisting vines in every shaft of the
  outer banks. You climb it like a ladder and step out on any floor. The
  local elevators stop on every level except mechanical floors, basements
  included. Vines only need the block below them, so a column can never
  collapse.
- **Express up (green)**: water above soul sand makes a bubble column that
  goes non-stop from the lobby to its destination, like the real express
  elevators. At the destination the water ends exactly at floor level, so
  you come up like in a pool and walk out. The bubbles give you air the
  whole way. Lobby doors are two signs: you walk through them, but they
  hold the water in.
- **Express down (red)**: a drop shaft from the destination into a water
  pool in the lobby, so you land without damage.

## Stairs

Three stairwells run from the lowest basement to the top floor, with the
observation deck up onto the roof. Each stairwell has two lanes: on even
storeys the flight goes up forward in one lane, on odd storeys it comes back
in the other. The floor slabs are the landings, with a hole above each
flight for headroom. In the six-storey lobby the stairwells get their own
landings.

The steps are full blocks, so you jump up them: the drone cannot set which
way a stair block faces. The escalators in the sky lobbies work the same way.

## Build order

```mermaid
flowchart TD
    A["Clear the tower space,<br/>top down, layer by layer"] --> B["Basements, bottom up"]
    B --> C["Lobby: floor, facade, core,<br/>reception, gallery, directory"]
    C --> D{"For every storey"}
    D --> E["Floor slab and lights"]
    E --> F["Furniture for the floor type"]
    F --> G["Core: shafts, rooms, stairs"]
    G --> H["Holes for stairs and escalators<br/>coming up from below"]
    H --> I["Facade"]
    I --> D
    D -- "done" --> J["Roof, then deck or antenna"]
```

Clearing goes top down so that anything resting on a block (carpet, plants,
vines) is gone before the block under it: nothing drops as an item when you
build twice on the same spot.

## Things to know

- The tower places about 1.2 million blocks, and clearing the space first
  sets about as many again. The server stands still while it builds.
- Building a second tower that overlaps an old one at a different spot can
  still knock loose blocks off the old tower where the two meet.
- The interior is laid out for `Breite = 100`. Below 82 the script stops
  with a message; set the second parameter to `false` for small towers.
- In a superflat world the ground is too low for basements; the tower then
  starts at the lobby.
