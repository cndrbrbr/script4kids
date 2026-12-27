# Twin Tower: interior after the WTC 1 floor plans

`twintower.js` builds a tower modelled on the north tower of the World Trade
Center (WTC 1). Besides the iron and glass facade, every level gets an
interior laid out after the original floor plans: the 83rd floor (typical
office floor), the sky lobbies on the 44th and 78th floor, the 7th floor
mechanical level, and the stair sections.

Based on `Twintower23.js` by UmaruDoma
(<https://github.com/UmaruDoma/Scriptcraft>).

## Running it

```
/runscript twintower
```

The tower is built from where you stand, as high as the world allows
(build limit Y=319). Starting at Y=64 gives 44 storeys. When it is done, the
script tells you which storeys are sky lobbies and mechanical floors.

| Setting | Default | Meaning |
|---|---|---|
| `Breite` | `100` | Width and depth of the tower in blocks. At least 82 for the interior. |
| `HoeheStockwerk` | `5` | Height of one storey in blocks. |
| `MitInnenausbau` | `true` | `false` builds only facade and floor slabs, about twice as fast. |

## Scale

**1.5 blocks = 1 metre.**

| Part | Real size | Blocks |
|---|---|---|
| Tower footprint | 63.4 m | 95 (the script uses 100) |
| Core | 41.1 m × 26.5 m | 62 × 40 |
| Elevator shaft | 2.7 m | 4 × 4 |
| Stairwell | 4 m × 6 m | 6 × 9 |
| Main corridor | 3.3 m | 5 |

## Floor types

The real tower has 110 floors, the Minecraft tower fewer. The special floors
are spread evenly over the storeys there are.

```mermaid
flowchart BT
    L["Lobby, 6 storeys high<br/>core, shafts and stairs start here"]
    T1["Mechanical floor<br/>WTC 7/8"]
    B1["Office floors"]
    T2["Mechanical floor<br/>WTC 41/42"]
    S1["Sky lobby<br/>WTC 44"]
    B2["Office floors"]
    T3["Mechanical floor<br/>WTC 75/76"]
    S2["Sky lobby<br/>WTC 78"]
    B3["Office floors"]
    T4["Mechanical floor<br/>WTC 108/109"]
    R["Roof"]
    L --> T1 --> B1 --> T2 --> S1 --> B2 --> T3 --> S2 --> B3 --> T4 --> R
```

| Floor type | Outside the core | Elevator doors |
|---|---|---|
| Lobby | stone floor | all elevators |
| Office | carpet, desks with chairs, ceiling lights | local elevators |
| Sky lobby | stone border, escalators to the floor above, info desk, benches, planters | local and express elevators |
| Mechanical | chillers, fans, copper pipes under the ceiling | none |

## The core

The core sits in the middle of every floor, long side east-west as on the
plans. Two rows of elevator banks face each other across the main corridor.
Each bank has two columns of three shafts with a small elevator lobby
between them.

```mermaid
flowchart TB
    subgraph N["North side of the core"]
        direction LR
        N1["Air shaft"] --- N2["Electrical room"] --- N3["Storage"] --- N4["Telephone room"] --- N5["Air shafts"]
    end
    subgraph NR["North row of elevators"]
        direction LR
        A2["Local bank"] --- B2["Express bank"] --- ST2["Stair 2"] --- C2["Express bank"] --- D2["Local bank"]
    end
    K["Main corridor, open at both ends"]
    subgraph SR["South row of elevators"]
        direction LR
        ST1["Stair 1"] --- A1["Local bank"] --- B1["Express bank"] --- X["Cross corridor"] --- C1["Express bank"] --- D1["Local bank"] --- ST3["Stair 3"]
    end
    subgraph S["South side of the core"]
        direction LR
        S1["Air shaft"] --- S2["Men's rest room"] --- S3["Women's rest room"] --- S4["Janitor"] --- S5["Air shafts"]
    end
    N --- NR --- K --- SR --- S
```

- **Elevator shafts** are open from floor to floor, so they join up into long
  shafts from the ground to the top. Their doors are iron blocks, so nobody
  can fall in.
- **Air shafts** are solid and run through every floor.
- **Rest rooms** have wash basins (cauldrons) and stalls with toilets.

## Stairs

Each stairwell has two lanes. On even storeys the flight goes up forward in
one lane, on odd storeys it comes back in the other. The floor slabs are the
landings, with a hole above each flight for headroom. In the six-storey
lobby the stairwell gets its own landings.

```mermaid
flowchart LR
    F0["Floor k<br/>landing front"] -- "lane 1, forward" --> F1["Floor k+1<br/>landing back"]
    F1 -- "lane 2, back" --> F2["Floor k+2<br/>landing front"]
    F2 -- "lane 1, forward" --> F3["..."]
```

The steps are full blocks, so you jump up them: the drone cannot set which
way a stair block faces. The escalators in the sky lobbies work the same way.

## Build order

```mermaid
flowchart TD
    A["Base slab"] --> B["Lobby facade, 6 storeys"]
    B --> C["Lobby core"]
    C --> D{"For every storey"}
    D --> E["Floor slab"]
    E --> F["Ceiling lights"]
    F --> G["Furniture for the floor type"]
    G --> H["Core: shafts, rooms, stairs"]
    H --> I["Holes for stairs and escalators<br/>coming up from below"]
    I --> J["Facade"]
    J --> D
    D -- "done" --> K["Roof"]
```

## Things to know

- With the interior the script places about 1.05 million blocks instead of
  0.55 million. Building takes about twice as long and can make the server
  lag.
- The interior is laid out for `Breite = 100`. Below 82 the script stops
  with a message; set `MitInnenausbau = false` for small towers.
