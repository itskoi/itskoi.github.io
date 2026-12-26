# Spec Delta

## MODIFIED Requirements

### Requirement: Level 1 is the low-poly draft
At level 1 every model SHALL keep the same shape and triangle count as before the garden-detail change, coloured with the garden-look palette, Grass ground SHALL be flat colour with no blades, ground borders SHALL follow the square cells, including borders between painted ground and bare cells, and there SHALL be no shadows or ground shade.

#### Scenario: Lowest detail
- **WHEN** Detail is 1
- **THEN** each model has the same shape and triangle count as the pre-change model, and no grass blades, curved borders, shade or shadows are drawn

#### Scenario: Back to level 1
- **GIVEN** Detail is 1
- **WHEN** the user moves Detail to 5 and back to 1
- **THEN** the garden is drawn exactly as it was before the move

#### Scenario: Painted patch at level 1
- **GIVEN** Detail is 1 and a new garden
- **WHEN** the user paints a diagonal Path stroke
- **THEN** the path's edge against bare cells steps along the square cells

### Requirement: Smooth ground edges
From level 3, the border between two different grounds SHALL be drawn as a smooth curve rather than square cell steps, and so SHALL the border between painted ground and bare cells. Painting and erasing SHALL still change whole cells as the garden-painting capability says.

#### Scenario: Diagonal path
- **GIVEN** Detail is 3
- **WHEN** the user paints a diagonal Path stroke across grass
- **THEN** the path shows as a curved band, not a staircase

#### Scenario: Diagonal path on bare cells
- **GIVEN** Detail is 3 and a new garden
- **WHEN** the user paints a diagonal Path stroke
- **THEN** the path shows as a curved band against the grid, not a staircase

### Requirement: Ground shade under plants
From level 3, painted ground SHALL be a little darker under each plant and tree, and the shade SHALL follow the garden as items are added, moved and removed. Bare cells SHALL show no shade.

#### Scenario: Moving a tree
- **GIVEN** Detail is 3
- **WHEN** the user moves a tree
- **THEN** the dark patch moves with it and none is left at the old spot

#### Scenario: Tree on bare cells
- **GIVEN** Detail is 3 and a new garden
- **WHEN** the user places a tree
- **THEN** the cells round it still show plain paper and grid lines

### Requirement: Shadows
From level 4, the sun SHALL cast soft shadows from every item onto painted ground, and tree shadows SHALL show gaps between leaves. Bare cells SHALL show no shadows. Levels 1 to 3 SHALL cast no shadows.

#### Scenario: Raising to level 4
- **GIVEN** a tree in an open spot of grass at Detail 3
- **WHEN** the user raises Detail to 4
- **THEN** a shadow appears on the ground beside the tree, away from the sun
