# garden-detail Specification

## Purpose
Lets the user choose how detailed the v2 garden is drawn, from today's low-poly draft up to a lush look with leafy branching trees, card-built flowers, smooth ground and soft shadows, so the garden looks rich on a strong machine and stays smooth on a weak one.

## Requirements

### Requirement: Detail slider
A Detail slider with levels 1 to 5 SHALL be shown next to the Edit/View switch, in both modes and during Work and breaks. Moving it SHALL redraw the garden at the new level right away and SHALL NOT change the saved garden or the undo history.

#### Scenario: Raising detail in View
- **GIVEN** the page is in View
- **WHEN** the user moves Detail from 3 to 5
- **THEN** the garden is redrawn at level 5, and the saved garden and Undo are unchanged

#### Scenario: During a session
- **GIVEN** a Work session is running
- **WHEN** the user changes Detail
- **THEN** the timer keeps running

### Requirement: Detail is remembered
The chosen detail level SHALL be saved on the device and restored on the next visit. A first visit, or a saved value that is missing or not a whole number from 1 to 5, SHALL use the default level, which is set by the performance check.

#### Scenario: Reload
- **WHEN** the user sets Detail to 4 and reloads the page
- **THEN** Detail is 4

#### Scenario: Bad saved value
- **GIVEN** the saved detail is "banana"
- **WHEN** the page opens
- **THEN** Detail shows the default level

### Requirement: Level 1 is the low-poly draft
At level 1 every model SHALL keep the same shape and triangle count as before the garden-detail change, coloured with the garden-look palette, Grass ground SHALL be flat colour with no blades, ground borders SHALL follow the square cells, and there SHALL be no shadows or ground shade.

#### Scenario: Lowest detail
- **WHEN** Detail is 1
- **THEN** each model has the same shape and triangle count as the pre-change model, and no grass blades, curved borders, shade or shadows are drawn

#### Scenario: Back to level 1
- **GIVEN** Detail is 1
- **WHEN** the user moves Detail to 5 and back to 1
- **THEN** the garden is drawn exactly as it was before the move

### Requirement: Models gain detail with the level
Every model (plants, trees, decorations, animals, and the growing tree beside the timer) SHALL have at least as many triangles at each level as at the level below, and more at level 5 than at level 1. At every level a model SHALL stay coloured, upright and inside its footprint.

#### Scenario: Feather grass at level 5
- **WHEN** Detail goes from 1 to 5
- **THEN** a Feather grass tuft has more blades, and each blade bends in more than one segment

#### Scenario: Every model fits
- **WHEN** any model is built at any level from 1 to 5
- **THEN** it stands on the ground, within its footprint radius and height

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

### Requirement: Plants are built from leaves and petals
From level 2, plumes, florets, petals and broad leaves SHALL be drawn as cut-out leaf and petal shapes rather than solid blocks.

#### Scenario: Allium at level 4
- **WHEN** Detail is 4
- **THEN** an Allium head is a ball of separate florets

### Requirement: Grass field
From level 2 up, every Grass ground cell SHALL grow 3D grass blades, and each level SHALL grow more blades than the level below. Other grounds SHALL grow none. Blades SHALL sway with the breeze and stand still under reduced motion.

#### Scenario: Painting grass
- **GIVEN** Detail is 3
- **WHEN** the user paints Grass on soil
- **THEN** blades appear on the painted cells and nowhere else

#### Scenario: Paving over grass
- **WHEN** the user paints Path over Grass cells
- **THEN** their blades are gone

#### Scenario: Reduced motion
- **WHEN** the system asks for reduced motion
- **THEN** the grass blades and leaves do not move

### Requirement: Grass field is stable
A cell's blades SHALL depend only on that cell and the detail level, so painting elsewhere SHALL NOT move them and the same garden SHALL look the same on every visit.

#### Scenario: Painting nearby
- **GIVEN** a patch of grass at Detail 4
- **WHEN** the user paints Grass on the next cells
- **THEN** the blades already on the patch keep their place, height and turn

### Requirement: Smooth ground edges
From level 3, the border between two different grounds SHALL be drawn as a smooth curve rather than square cell steps. Painting and erasing SHALL still change whole cells as the garden-painting capability says.

#### Scenario: Diagonal path
- **GIVEN** Detail is 3
- **WHEN** the user paints a diagonal Path stroke across grass
- **THEN** the path shows as a curved band, not a staircase

### Requirement: Ground shade under plants
From level 3, the ground SHALL be a little darker under each plant and tree, and the shade SHALL follow the garden as items are added, moved and removed.

#### Scenario: Moving a tree
- **GIVEN** Detail is 3
- **WHEN** the user moves a tree
- **THEN** the dark patch moves with it and none is left at the old spot

### Requirement: Shadows
From level 4, the sun SHALL cast soft shadows from every item onto the ground, and tree shadows SHALL show gaps between leaves. Levels 1 to 3 SHALL cast no shadows.

#### Scenario: Raising to level 4
- **GIVEN** a tree in an open spot at Detail 3
- **WHEN** the user raises Detail to 4
- **THEN** a shadow appears on the ground beside the tree, away from the sun

### Requirement: Level 5 matches the reference
At level 5, a fixed demo garden SHALL be approved by the user against the pastel look (lush leafy trees, a phượng in bloom, layered beds, soft shadows, smooth paths, soft colourful low-contrast tones) before this change is complete. This is checked by review, not by an automated test.

#### Scenario: Look approval
- **GIVEN** the demo garden shown at level 5
- **WHEN** the user compares its screenshot with the pastel look
- **THEN** the user approves the look

### Requirement: Smooth at the default level
On the reference machine (Apple M4, 1400×900 page, 2× pixels), the demo garden (about 40 trees and 2,000 plants) SHALL render at 60 fps at the default level, in every repeated reading. The highest level that does so SHALL be the default. At level 5, the demo garden SHALL render at 30 fps or more. A full garden (the item cap, every cell Grass) SHALL render at 60 fps at level 1.

#### Scenario: Demo garden, default detail
- **GIVEN** the demo garden on the reference machine
- **WHEN** it is shown at the default level
- **THEN** the measured frame rate is 60 fps

#### Scenario: Full garden, low-poly draft
- **GIVEN** a full garden on the reference machine
- **WHEN** it is shown at level 1
- **THEN** the measured frame rate is 60 fps

#### Scenario: Demo garden at level 5
- **GIVEN** the demo garden on the reference machine
- **WHEN** it is shown at level 5
- **THEN** the measured frame rate is at least 30 fps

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
