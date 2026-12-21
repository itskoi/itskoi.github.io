# Spec Delta

## MODIFIED Requirements

### Requirement: Trees branch and leaf out
From level 2, each broadleaf tree (Phượng, Mai, Đào, Bằng lăng, Đa) SHALL be a trunk that splits into branches with leaves clustered at the tips; Thông a tapering trunk with tiers of needled branches; Dừa a curved, ringed trunk under a crown of fronds; Tre a clump of jointed canes. Each level SHALL have at least as many branch splits and more leaves than the level below. Trees of one species placed at different spots SHALL NOT all share one shape.

#### Scenario: Species at level 5
- **WHEN** Detail is 5
- **THEN** a Phượng shows feathery leaves and orange flower clusters, a Mai shows yellow blossoms, a Đào shows pink blossoms, a Bằng lăng shows purple blossoms, an Đa shows a wide dark crown with roots hanging from its branches, a Thông shows a narrow cone of dark needles, a Dừa shows a curved trunk under a crown of fronds, and a Tre shows jointed canes with narrow leaves

#### Scenario: Variety
- **WHEN** the user plants a row of Phượng at level 3
- **THEN** neighbouring trees have visibly different branches

#### Scenario: New trees vary too
- **WHEN** the user plants a row of Thông, or a row of Dừa, at level 3
- **THEN** neighbouring trees are not all the same shape

## ADDED Requirements

### Requirement: Stepping stones
From level 2, every Stepping stones ground cell SHALL hold flat 3D stones raised just above the ground, with ground showing in the gaps between them. A cell's stones SHALL depend only on that cell, so painting elsewhere does not move them. At level 1 the cell SHALL be flat stone-grey colour with no 3D stones. Stepping stones grow no grass blades.

#### Scenario: Painting stones
- **GIVEN** Detail is 3
- **WHEN** the user paints Stepping stones across grass
- **THEN** stones appear on the painted cells, ground shows between them, and those cells lose their grass blades

#### Scenario: Stable stones
- **GIVEN** a stepping-stone path at Detail 4
- **WHEN** the user paints Stepping stones on the next cells
- **THEN** the stones already laid keep their place, size and turn

#### Scenario: Level 1
- **WHEN** Detail is 1
- **THEN** stepping-stone cells are flat colour and no 3D stones are drawn

### Requirement: Gravel ground
Gravel ground SHALL read as small grey stones: from level 3 its texture SHALL be speckled with light and dark grains, and below level 3 it SHALL be flat grey colour. Gravel grows no grass blades.

#### Scenario: Gravel at level 3
- **GIVEN** a patch of Gravel at Detail 3
- **WHEN** the ground texture under it is read
- **THEN** neighbouring pixels vary between lighter and darker greys, more than a patch of Path does

### Requirement: New plants and rocks
From level 2, a Fern SHALL be a rosette of arching fronds, a Lavender a clump of narrow leaves under upright purple flower spikes, a Hydrangea a mound of leaves holding round heads of small blue-pink florets, a Boulder one large rounded rock, and a Cairn a stack of flattened stones that shrink toward the top.

#### Scenario: Plants at level 4
- **WHEN** Detail is 4
- **THEN** a Fern shows separate fronds, a Lavender shows purple spikes above green leaves, and a Hydrangea shows heads made of separate florets

#### Scenario: Cairn
- **WHEN** a Cairn is built at any level
- **THEN** it is at least three stones stacked, each narrower than the one below
