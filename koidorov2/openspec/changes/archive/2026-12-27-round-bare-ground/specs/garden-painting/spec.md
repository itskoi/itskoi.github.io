# Spec Delta

## MODIFIED Requirements

### Requirement: Blank start
A new garden SHALL be a fixed round plot of bare cells with nothing on it. The v1 garden SHALL NOT be copied in. A garden already saved on the device SHALL keep its ground as saved inside the circle.

#### Scenario: First visit
- **WHEN** v2 opens with no saved garden
- **THEN** every cell of the garden is bare and it holds no plants, trees, decorations or animals

#### Scenario: Older saved garden
- **GIVEN** a saved garden whose ground is all soil
- **WHEN** v2 opens
- **THEN** every cell inside the circle is still soil

### Requirement: Eraser
The eraser SHALL return ground cells under the stroke to bare and remove every item under it.

#### Scenario: Erasing
- **WHEN** the user erases across a drift on a path
- **THEN** those plants are gone and the cells are bare

## ADDED Requirements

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
