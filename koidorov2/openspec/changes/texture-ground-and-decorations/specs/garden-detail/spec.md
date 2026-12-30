## ADDED Requirements

### Requirement: Ground surfaces
From level 3, Soil, Path and Gravel SHALL each carry their own fine surface: crumbs and small clods for Soil, packed sand with small stones for Path, separate rounded pebbles for Gravel. The surface SHALL keep each ground's overall colour, SHALL repeat without a seam, and SHALL NOT delay the garden from showing. Grass, Water and bare cells SHALL carry none. Below level 3 grounds SHALL stay flat colour.

#### Scenario: Each ground its own surface
- **GIVEN** Detail is 3
- **WHEN** Soil, Path, Gravel, Grass and Water are painted
- **THEN** only the Soil, Path and Gravel pixels are marked for a surface, each for its own

#### Scenario: Colour kept
- **WHEN** a surface is averaged over one repeat
- **THEN** it neither brightens nor darkens the ground by more than 3%

#### Scenario: No seam
- **WHEN** a surface's opposite edges are compared
- **THEN** they differ no more than neighbouring pixels inside it do

#### Scenario: Level 2
- **WHEN** Detail is 2
- **THEN** no ground is marked for a surface

### Requirement: Decoration surfaces
From level 3, Rocks, Boulder, Cairn and Lantern SHALL look like weathered stone with rounded shapes, and Bench like wood with its grain along each board. Each SHALL stay inside the footprint it had.

#### Scenario: What each is made of
- **WHEN** the five decorations are built at level 3
- **THEN** Rocks, Boulder and Cairn are all stone, Bench is all wood, and Lantern is stone round plain panes

#### Scenario: Rounded rocks
- **WHEN** a Boulder is built at level 3
- **THEN** faces that meet share one normal, so no facet shows

### Requirement: Lantern light
From level 3, every Lantern SHALL glow, with a halo around it and a pool of warm light on the ground that fades out with distance and leaves the ground's surface visible. The glow SHALL be stronger at a lower Light setting. It SHALL waver slightly, and SHALL hold still under reduced motion. Below level 3 a Lantern SHALL give no light.

#### Scenario: Dimmer garden
- **WHEN** Light is lowered from 100% to 50%
- **THEN** the lantern's glow is stronger

#### Scenario: Reduced motion
- **WHEN** the system asks for reduced motion
- **THEN** the glow does not change from frame to frame

#### Scenario: Moved lantern
- **WHEN** a Lantern is moved or erased
- **THEN** its light moves or goes with it

## MODIFIED Requirements

### Requirement: Stepping stones
From level 2, every Stepping stones ground cell SHALL hold a flat 3D stone raised just above the ground, with ground showing in the gaps between them. From level 3 the stones SHALL be worn flagstones in several uneven shapes with a stone surface, and the ground between them SHALL be grit. A cell's stones SHALL depend only on that cell, so painting elsewhere does not move them. At level 1 the cell SHALL be flat stone-grey colour with no 3D stones. Stepping stones grow no grass blades.

#### Scenario: Painting stones
- **GIVEN** Detail is 3
- **WHEN** the user paints Stepping stones across grass
- **THEN** stones appear on the painted cells, ground shows between them, and those cells lose their grass blades

#### Scenario: Stable stones
- **GIVEN** a stepping-stone path at Detail 4
- **WHEN** the user paints Stepping stones on the next cells
- **THEN** the stones already laid keep their place, size and turn

#### Scenario: Flagstone shapes
- **WHEN** the flagstone shapes are built
- **THEN** each has its own outline, and none reaches past the stone radius

#### Scenario: Level 1
- **WHEN** Detail is 1
- **THEN** stepping-stone cells are flat colour and no 3D stones are drawn

### Requirement: Gravel ground
Gravel ground SHALL read as small grey stones: from level 3 its surface SHALL show separate pebbles with darker gaps, with a few loose 3D pebbles lying on it, and below level 3 it SHALL be flat grey colour. Gravel grows no grass blades.

#### Scenario: Gravel at level 3
- **GIVEN** a patch of Gravel at Detail 3
- **WHEN** its surface is read
- **THEN** it varies between lighter and darker greys more than Path's surface does

#### Scenario: Loose pebbles
- **WHEN** Gravel is painted at Detail 3
- **THEN** loose pebbles lie only on Gravel cells with Gravel on all four sides, and painting elsewhere does not move them
