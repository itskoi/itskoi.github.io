# Spec Delta

## MODIFIED Requirements

### Requirement: Blank start
A new garden SHALL be a fixed square of grass with nothing on it. The v1 garden SHALL NOT be copied in. A garden already saved on the device SHALL keep its ground as saved.

#### Scenario: First visit
- **WHEN** v2 opens with no saved garden
- **THEN** the garden is all grass and holds no plants, trees, decorations or animals

#### Scenario: Older saved garden
- **GIVEN** a saved garden whose ground is all soil
- **WHEN** v2 opens
- **THEN** its ground is still all soil

### Requirement: Eraser
The eraser SHALL return ground cells under the stroke to grass and remove every item under it.

#### Scenario: Erasing
- **WHEN** the user erases across a drift on a path
- **THEN** those plants are gone and the cells are grass
