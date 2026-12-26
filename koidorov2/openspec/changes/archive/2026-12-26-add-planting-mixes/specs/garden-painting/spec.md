## ADDED Requirements

### Requirement: Mix brushes
The brush bar SHALL offer mix brushes in a Mixes group after Plants. Each mix SHALL name its plants in three layers: low, mid and tall. The mixes SHALL be:

| Mix | Low | Mid | Tall |
|---|---|---|---|
| Dry meadow | Blue fescue | Feather grass, Yarrow, Daisy | Coneflower, Verbena |
| Grass bank | Blue fescue | Fountain grass, Black-eyed Susan | Red hot poker |
| Cottage border | Hardy geranium, Heuchera | Lavender, Salvia, Sedum | Allium |

#### Scenario: Mixes group
- **WHEN** every brush is unlocked
- **THEN** the brush bar shows a Mixes group after Plants holding Dry meadow, Grass bank and Cottage border, in that order

#### Scenario: Only its own plants
- **WHEN** the user paints a long Dry meadow stroke
- **THEN** it leaves only blue fescue, feather grass, yarrow, daisy, coneflower and verbena

#### Scenario: Not in the gallery
- **WHEN** the gallery is open
- **THEN** it shows no mix, because a mix adds no model of its own

### Requirement: Mix strokes paint in layers
A mix stroke SHALL scatter plants within the brush size along the stroke, at no more than the density spacing sets for plants. Low plants SHALL be spread evenly and SHALL be the most numerous. Mid plants SHALL come in small drifts of one kind. Tall plants SHALL be the fewest, each standing alone. Plants SHALL keep their room: no plant stands closer to another than 0.6 times the wider one's footprint radius, and tall, then mid, then low plants claim room first.

#### Scenario: Layer counts
- **WHEN** the user paints a long Dry meadow stroke
- **THEN** there are more blue fescue than feather grass, yarrow and daisy together, and more of those than coneflower and verbena together

#### Scenario: Mid plants in drifts
- **WHEN** the user paints a long Grass bank stroke
- **THEN** most fountain grass and Black-eyed Susan plants have a plant of the same kind as their nearest mid-layer neighbour

#### Scenario: Tall plants stand alone
- **WHEN** the user paints a long Cottage border stroke
- **THEN** no two allium are closer together than twice the spacing

#### Scenario: Plants keep their room
- **WHEN** the user paints a long Cottage border stroke at the tightest spacing
- **THEN** no two of its plants are closer than 0.6 times the wider one's footprint radius, and every layer is present

#### Scenario: No denser than a plant
- **WHEN** the same stroke is painted with Feather grass and with Grass bank, at the same size and spacing
- **THEN** Grass bank leaves no more plants than Feather grass, and at least half as many

### Requirement: A mix leaves ordinary plants
Every item a mix stroke places SHALL be an ordinary plant of its kind, with a plant's own varied size, turn and tint. Erasing, undo and redo, the item cap and saving SHALL treat it as that plant. The mix itself SHALL NOT be saved.

#### Scenario: Saved as plants
- **WHEN** the user paints Dry meadow, then undoes the stroke
- **THEN** the stroke's plants were saved as blue fescue, feather grass, yarrow, daisy, coneflower and verbena items, and undo removes them all

#### Scenario: Erasing part of a bed
- **WHEN** the user erases across part of a Cottage border bed
- **THEN** only the plants under the eraser are removed

#### Scenario: Item cap
- **GIVEN** the garden is a few items short of the cap
- **WHEN** the user paints a mix stroke
- **THEN** it places plants only up to the cap, as a plant brush does
