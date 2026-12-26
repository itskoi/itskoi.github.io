## ADDED Requirements

### Requirement: Colourful border plants
At every level, each of the nine border plants (Hardy geranium, Heuchera, Black-eyed Susan, Salvia, Yarrow, Sedum, Red hot poker, Verbena, Daisy) SHALL show its own flower colour over its own form. From level 2 they SHALL be built from the leaf texture's shapes, with baked shade, like the other plants.

#### Scenario: Flower colours
- **WHEN** each border plant is built at Detail 3
- **THEN** it holds its flower colour: blue-violet for Hardy geranium and Salvia, pink for Heuchera and Sedum, golden yellow for Black-eyed Susan, cream for Yarrow, red and yellow for Red hot poker, purple for Verbena, and white with a yellow eye for Daisy

#### Scenario: Heuchera's leaves
- **WHEN** Heuchera is built at Detail 3
- **THEN** its leaves are plum-purple (hue 300° to 350°), not green

#### Scenario: Forms
- **WHEN** Detail is 3
- **THEN** Hardy geranium is a low leafy mound, Black-eyed Susan shows daisies with dark centres, Salvia upright spikes, Yarrow flat plates, Sedum a fleshy clump under flat heads, Red hot poker torches on tall stems, Verbena small heads on tall, airy stems, and Daisy flat white daisies

#### Scenario: Low, mid and tall
- **WHEN** the border plants' footprints are compared
- **THEN** Hardy geranium and Heuchera are no taller than 0.5 m, and Red hot poker and Verbena are taller than 1 m

#### Scenario: Like the other plants
- **WHEN** each border plant is built at every level from 1 to 5
- **THEN** it is coloured, upright and inside its footprint, as the existing plants are

### Requirement: Finer bed grasses
From level 2, Blue fescue, Feather grass and Fountain grass SHALL be built from fine, arching blades, more of them than before at each level. Feather grass SHALL carry upright plumes on thin stems standing above its blades, and Fountain grass SHALL carry plumes that lean out on arching stems.

#### Scenario: Finer and fuller
- **WHEN** the three grasses are built at Detail 3
- **THEN** each has at least 50 blades, and no blade is wider than 0.024 m at its base (the old blades were 0.036 m)

#### Scenario: Plumes
- **WHEN** Feather grass and Fountain grass are built at Detail 3
- **THEN** Feather grass's plumes start, on average, above the tips of its blades, and Fountain grass's plumes lean further from upright than Feather grass's

### Requirement: A denser, lower lawn
From level 2, each Grass cell SHALL grow twice as many sprays as before, each no taller than 0.2 m, spread over the whole cell and kept inside it. Each spray SHALL show at least 14 fine blades. From level 3, the Grass ground between sprays SHALL carry a fine grain and soft patches of lighter and darker olive, not one flat tone. The demo garden SHALL still meet "Smooth at the default level".

#### Scenario: Twice as dense
- **WHEN** the lawn is laid out at each level from 2 to 5
- **THEN** each Grass cell grows twice the sprays it grew before (10, 18, 26 and 34), and each level still grows more than the level below

#### Scenario: Inside the cell
- **WHEN** a Grass cell's sprays are laid out at Detail 5
- **THEN** every spray stands inside that cell, and the sprays reach into all four quarters of it

#### Scenario: Low sprays
- **WHEN** a lawn spray is built
- **THEN** it stands no taller than 0.2 m

#### Scenario: Fine blades
- **WHEN** the lawn tuft is laid out
- **THEN** it has at least 14 blades, each narrower than the old tuft's blades

#### Scenario: Grain on the grass ground
- **GIVEN** a large Grass patch at Detail 3
- **WHEN** the ground texture is built
- **THEN** neighbouring pixels of grass vary in brightness, and the patch holds both lighter and darker areas than its average

## MODIFIED Requirements

### Requirement: Grass field
From level 2 up, every Grass ground cell SHALL grow grass sprays spread across the cell around one or more clump centres, each spray a cut-out showing a fan of blades that leans out from its own clump's centre, and each level SHALL grow more sprays than the level below. Other grounds SHALL grow none. Spray tips SHALL sway with a breeze that rolls across the garden while their roots stay still, and SHALL stand still under reduced motion.

#### Scenario: Painting grass
- **GIVEN** Detail is 3
- **WHEN** the user paints Grass on soil
- **THEN** sprays appear on the painted cells and nowhere else

#### Scenario: Paving over grass
- **WHEN** the user paints Path over Grass cells
- **THEN** their sprays are gone

#### Scenario: Clumps
- **GIVEN** a Grass cell at Detail 3
- **WHEN** its sprays are laid out
- **THEN** each spray belongs to one of the cell's clump centres and is turned to face away from it

#### Scenario: Breeze travels
- **GIVEN** two spray tips a few metres apart at the same moment
- **WHEN** the breeze is computed for both
- **THEN** they are at different points of the sway, and a spray's root does not move

#### Scenario: Reduced motion
- **WHEN** the system asks for reduced motion
- **THEN** the grass sprays and leaves do not move
