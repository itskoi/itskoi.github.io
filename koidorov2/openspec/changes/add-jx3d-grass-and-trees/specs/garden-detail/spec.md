## MODIFIED Requirements

### Requirement: Grass field
From level 2 up, every Grass ground cell SHALL grow clumps of grass sprays, each spray a cut-out showing a fan of blades that leans out from its clump's centre, and each level SHALL grow more sprays than the level below. Other grounds SHALL grow none. Spray tips SHALL sway with a breeze that rolls across the garden while their roots stay still, and SHALL stand still under reduced motion.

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
- **THEN** they gather around one or more clump centres, each spray turned to face away from its centre

#### Scenario: Breeze travels
- **GIVEN** two spray tips a few metres apart at the same moment
- **WHEN** the breeze is computed for both
- **THEN** they are at different points of the sway, and a spray's root does not move

#### Scenario: Reduced motion
- **WHEN** the system asks for reduced motion
- **THEN** the grass sprays and leaves do not move

## ADDED Requirements

### Requirement: Broadleaf roots and twigs
From level 2, each broadleaf tree (Phượng, Mai, Đào, Bằng lăng, Đa) SHALL have flared roots spreading from its trunk's base. From level 3, its last branches SHALL grow twigs, and its leaves SHALL hang from twigs and branches as sprays that are darker at the base than at the tip.

#### Scenario: Root flare
- **WHEN** a broadleaf tree is built at Detail 2 or higher
- **THEN** at least four roots spread out from the trunk's base along the ground, inside the tree's footprint

#### Scenario: Leaves on twigs
- **WHEN** a broadleaf tree is built at Detail 3 or higher
- **THEN** every leaf spray's base sits on a twig or branch, and its base is darker than its tip

### Requirement: Leaves flutter
From level 2, the tip of each tree leaf card SHALL move with the breeze on its own while its base stays on the branch, so a crown shimmers rather than bending as one piece. Under reduced motion leaves SHALL NOT move.

#### Scenario: Shimmer
- **GIVEN** a Phượng at Detail 4
- **WHEN** the breeze blows
- **THEN** the tips of its leaf cards move by different amounts, and their bases do not move

#### Scenario: Reduced motion
- **GIVEN** the system asks for reduced motion
- **WHEN** a tree is shown at Detail 4
- **THEN** its leaves do not move

### Requirement: Grass and trees match jx3d
At level 5, a fixed demo garden (a lawn with Phượng, Mai, Đào and Đa) SHALL be approved by the user against the grass and trees of the jx3d reference (thick clumped lawn, olive and ochre colour, shimmering twig-hung leaf sprays, flared roots) before this change is complete. This is checked by review, not by an automated test.

#### Scenario: Look approval
- **GIVEN** the demo garden shown at level 5
- **WHEN** the user compares its screenshot with jx3d's grass and trees
- **THEN** the user approves the look
