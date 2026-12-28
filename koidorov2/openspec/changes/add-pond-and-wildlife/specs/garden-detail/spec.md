# Spec Delta

## ADDED Requirements

### Requirement: Pond surface
From level 3, Water SHALL read as a pond sitting a little below the ground: a soft band of dark wet earth SHALL run along its edge, and the water SHALL shade from muddy olive shallows by the bank to deep teal toward its middle. Water against bare cells SHALL end at the cut-out with no bank. Levels 1 and 2 SHALL keep Water flat blue. Water grows no grass blades.

#### Scenario: Bank and depth
- **GIVEN** a pond four cells across, surrounded by grass, at Detail 3
- **WHEN** the ground texture is read from the bank to the pond's middle
- **THEN** it passes from dark earth to an olive shallow to a teal middle that is darker than the shallow

#### Scenario: Level 2
- **WHEN** Detail is 2
- **THEN** Water cells are flat blue with no bank

### Requirement: Pond light and ripples
From level 3, the pond SHALL catch a pale sheen of the sky, stronger the lower the camera looks across it, and SHALL carry faint wavelets and a few small twinkles that drift slowly across it, the slowest taking at least 4 s to repeat. The sheen, wavelets and twinkles SHALL fade out over the bank band. Under reduced motion the surface SHALL be still.

#### Scenario: Moving water
- **GIVEN** a pond at Detail 3
- **WHEN** the same patch of water is read twice, 1 s apart
- **THEN** its brightness has changed

#### Scenario: Reduced motion
- **GIVEN** the system asks for reduced motion
- **WHEN** the same patch of water is read twice, 1 s apart
- **THEN** its brightness is the same

### Requirement: Lily pads
From level 3, some Water cells whose eight neighbours are all Water SHALL hold a cluster of two to five floating lily pads of different sizes, each a notched round leaf. About a third of the pads SHALL carry a cupped water lily, white or pink, with a yellow centre. A cell's pads SHALL depend only on that cell, so painting elsewhere does not move them. Below level 3 there SHALL be none.

#### Scenario: Open water
- **GIVEN** a pond five cells across at Detail 4
- **WHEN** the garden is drawn
- **THEN** pads float only on cells away from the bank, and some carry a flower

#### Scenario: Stable pads
- **GIVEN** a pond at Detail 3
- **WHEN** the user paints Water on cells away from it
- **THEN** the pads already shown keep their place

### Requirement: Bank planting and pebbles
From level 3, Water cells that touch painted non-water ground SHALL be edged by a loose scatter of pebbles on some of those sides, and SHALL grow clumps of sedge, yellow flag iris or bulrush in patches about three cells long, with open bank between patches. Bank plants SHALL sway with the breeze and stand still under reduced motion. A cell's pebbles and plants SHALL depend only on that cell and which of its neighbours are painted ground. Below level 3 there SHALL be none.

#### Scenario: A pond's edge
- **GIVEN** a pond in grass at Detail 3
- **WHEN** the garden is drawn
- **THEN** pebbles and bank plants appear only on cells along its edge, and some stretches of edge have no plants

### Requirement: Songbird model
The songbird SHALL be a robin about 14 cm long: a rounded body with an olive-brown back, an orange face and breast, a cream belly, a short dark beak, two wings and a tail. It SHALL have a level-1 draft, gain detail with the level, and have its head, wings and legs separate from its body so they can move.

#### Scenario: Robin size and colours
- **WHEN** the songbird is built at Detail 3
- **THEN** it is 12 to 16 cm long, its breast is orange and its back brown

### Requirement: Butterfly model
The butterfly SHALL be about 11 cm across, with a slender body, antennae and two pairs of wings painted with veins and markings in one of four kinds chosen by its seed: monarch, swallowtail, cabbage white or blue. It SHALL have a level-1 draft, gain detail with the level, and have its wings separate from its body so they can move.

#### Scenario: Wingspan
- **WHEN** the butterfly is built at any level
- **THEN** its wingspan is 9 to 12 cm

#### Scenario: Four kinds
- **WHEN** butterflies are placed with many different seeds
- **THEN** all four kinds appear

### Requirement: Songbirds and butterflies leave no ground shade
Songbirds and butterflies SHALL NOT darken the ground under the spot they were placed, since they move away from it. The corgi's ground shade SHALL stay as it is.

#### Scenario: A placed songbird
- **GIVEN** Detail is 3
- **WHEN** the user places a songbird on grass
- **THEN** the ground texture is the same as before it was placed
