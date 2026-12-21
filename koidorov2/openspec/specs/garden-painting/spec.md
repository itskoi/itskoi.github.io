# garden-painting Specification

## Purpose

Defines what a v2 garden holds and how each brush, the eraser, select, undo and saving change it.

## Requirements

### Requirement: Blank start
A new garden SHALL be a fixed square of grass with nothing on it. The v1 garden SHALL NOT be copied in. A garden already saved on the device SHALL keep its ground as saved.

#### Scenario: First visit
- **WHEN** v2 opens with no saved garden
- **THEN** the garden is all grass and holds no plants, trees, decorations or animals

#### Scenario: Older saved garden
- **GIVEN** a saved garden whose ground is all soil
- **WHEN** v2 opens
- **THEN** its ground is still all soil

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
The eraser SHALL return ground cells under the stroke to grass and remove every item under it.

#### Scenario: Erasing
- **WHEN** the user erases across a drift on a path
- **THEN** those plants are gone and the cells are grass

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
