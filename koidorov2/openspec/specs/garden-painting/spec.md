# garden-painting Specification

## Purpose

Defines what a v2 garden holds and how each brush, the eraser, select, undo and saving change it.

## Requirements

### Requirement: Blank start
A new garden SHALL be a fixed round plot of bare cells with nothing on it. The v1 garden SHALL NOT be copied in. A garden already saved on the device SHALL keep its ground as saved inside the circle.

#### Scenario: First visit
- **WHEN** v2 opens with no saved garden
- **THEN** every cell of the garden is bare and it holds no plants, trees, decorations or animals

#### Scenario: Older saved garden
- **GIVEN** a saved garden whose ground is all soil
- **WHEN** v2 opens
- **THEN** every cell inside the circle is still soil

### Requirement: Only unlocked brushes paint
The system SHALL let the user pick and paint only with unlocked brushes. Locked brushes SHALL be shown disabled with the count that unlocks them.

#### Scenario: Locked brush
- **GIVEN** a count of 23
- **WHEN** the user tries to pick Bench
- **THEN** it cannot be picked and is labelled as unlocking at 25

### Requirement: Ground brushes
A ground brush SHALL set every ground cell within the brush size of the stroke to its ground: soil, grass, path, water, gravel or stepping stones. Gardens saved before gravel and stepping stones existed SHALL load with their ground unchanged.

#### Scenario: Painting a path
- **WHEN** the user drags the Path brush across grass
- **THEN** the cells under the stroke become path and no other cell changes

#### Scenario: Painting gravel
- **WHEN** the user drags the Gravel brush across grass
- **THEN** the cells under the stroke become gravel and no other cell changes

#### Scenario: Older saved garden
- **GIVEN** a garden saved before this change with soil, grass, path and water cells
- **WHEN** v2 opens
- **THEN** every cell has the ground it was saved with

### Requirement: Plant brushes
A plant brush SHALL scatter plants within the brush size along the stroke, at a density set by spacing. Each plant SHALL vary in size, turn and tint.

#### Scenario: A drift
- **WHEN** the user drags Feather grass along a line
- **THEN** plants appear along that line, no two with the same size, turn and tint

#### Scenario: Denser
- **WHEN** the same stroke is painted with tighter spacing
- **THEN** it leaves more plants

### Requirement: Tree, decoration and animal brushes
A tree or decoration brush SHALL place one item on a click and, on a drag, a row of items along the stroke no closer together than the spacing. An animal brush SHALL place one animal per click.

#### Scenario: Click
- **WHEN** the user clicks once with Lantern
- **THEN** exactly one lantern is placed at that point

#### Scenario: Drag
- **WHEN** the user drags Phượng along a line longer than the spacing
- **THEN** several trees are placed along it, each at least the spacing from the next

### Requirement: Size and spacing
Every brush SHALL have a size and a spacing the user can change; they SHALL apply to the next stroke.

#### Scenario: Larger size
- **WHEN** the user raises the size and paints grass
- **THEN** the stroke covers a wider band

### Requirement: Eraser
The eraser SHALL return ground cells under the stroke to bare and remove every item under it.

#### Scenario: Erasing
- **WHEN** the user erases across a drift on a path
- **THEN** those plants are gone and the cells are bare

### Requirement: Select
The Select tool SHALL pick one tree, decoration or animal, which the user can then move, turn or delete. Painting brushes SHALL NOT select.

#### Scenario: Moving a tree
- **WHEN** the user selects a tree and drags it
- **THEN** the tree moves and nothing else changes

#### Scenario: Painting over a tree
- **WHEN** the user clicks an existing tree with the Phượng brush
- **THEN** a new tree is placed and the existing one is not selected

### Requirement: Undo and redo
Each stroke, and each move, turn or delete, SHALL be one step the user can undo and redo.

#### Scenario: Undo a stroke
- **WHEN** the user paints a stroke and presses Undo
- **THEN** the garden is as it was before the stroke, and Redo brings the stroke back

### Requirement: Item cap
The garden SHALL hold at most a fixed number of items. A stroke past the cap SHALL place what fits and tell the user the garden is full.

#### Scenario: Full garden
- **GIVEN** a garden at its cap
- **WHEN** the user paints a drift
- **THEN** no items are added and a message says the garden is full

### Requirement: Saved on the device
The garden SHALL be saved on the device after every change and restored on the next visit. An unreadable saved garden SHALL be backed up, and the system SHALL NOT save over the only copy.

#### Scenario: Reload
- **WHEN** the user paints and reloads the page
- **THEN** the garden is as they left it

#### Scenario: Unreadable save
- **WHEN** the saved garden cannot be read
- **THEN** it is backed up, the user is told, and a blank garden is shown

### Requirement: Mix brushes
The brush panel SHALL offer mix brushes in a Mixes tab after Plants. Each mix SHALL name its plants in three layers: low, mid and tall. The mixes SHALL include:

| Mix | Low | Mid | Tall |
|---|---|---|---|
| Dry meadow | Blue fescue | Feather grass, Yarrow, Daisy | Coneflower, Verbena |
| Grass bank | Blue fescue | Fountain grass, Black-eyed Susan | Red hot poker |
| Cottage border | Hardy geranium, Heuchera | Lavender, Salvia, Sedum | Allium |

#### Scenario: Mixes group
- **WHEN** every brush is unlocked
- **THEN** the brush panel shows a Mixes tab after Plants that holds Dry meadow, Grass bank, Cottage border and Tropical bed, in that order

#### Scenario: Only its own plants
- **WHEN** the user paints a long Dry meadow stroke
- **THEN** it leaves only blue fescue, feather grass, yarrow, daisy, coneflower and verbena

#### Scenario: Not in the gallery
- **WHEN** the Mixes tab is open
- **THEN** each mix's avatar is drawn from its plants' models, because a mix adds no model of its own; the gallery it was once left out of no longer exists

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

### Requirement: Tropical bed mix
The Mixes group SHALL offer a Tropical bed mix after Cottage border, with Caladium, Anthurium and Calathea low; Alocasia, Monstera and Bird of paradise mid; and Banana tall. It SHALL paint in layers and leave ordinary plants, as the other mixes do, and its wide-crowned bananas SHALL stand apart.

#### Scenario: A tropical bed
- **WHEN** the user paints a long Tropical bed stroke
- **THEN** it leaves only caladium, anthurium, calathea, alocasia, monstera, bird of paradise and banana, with every layer present

#### Scenario: Bananas stand apart
- **WHEN** the user paints a long Tropical bed stroke at the tightest spacing
- **THEN** no two bananas stand closer together than twice Banana's footprint radius

### Requirement: Round garden
The garden SHALL be a circle of radius 16 m centred on the old square's centre. A cell SHALL belong to the garden when its centre lies inside the circle. Strokes, placed items, moved items and picks SHALL stay inside the circle.

#### Scenario: Stroke past the rim
- **WHEN** the user drags the Path brush from the middle of the garden out past the circle's rim
- **THEN** only cells inside the circle become path

#### Scenario: Old corner
- **WHEN** the user clicks with Lantern where the old square's corner was, outside the circle
- **THEN** nothing is placed

#### Scenario: Moving to the rim
- **WHEN** the user selects a tree and drags it out past the rim
- **THEN** the tree stops inside the circle

### Requirement: Items on bare cells
Plant, mix, tree, decoration and animal brushes SHALL place items on any cell inside the circle, bare or painted.

#### Scenario: Planting on a new garden
- **GIVEN** a new garden with no ground painted
- **WHEN** the user drags Feather grass across the middle
- **THEN** plants appear along the stroke and the cells under them stay bare

### Requirement: Older saves lose their corners
When a saved garden loads, every cell outside the circle SHALL become bare and every item standing outside the circle SHALL be dropped. Everything inside the circle SHALL load as saved.

#### Scenario: Square save
- **GIVEN** a saved garden that is all grass with a lantern in the old square's corner and a tree in the middle
- **WHEN** v2 opens
- **THEN** cells inside the circle are grass, cells outside it are bare, the tree is there and the lantern is gone
