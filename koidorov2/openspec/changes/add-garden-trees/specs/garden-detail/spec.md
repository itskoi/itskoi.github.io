## ADDED Requirements

### Requirement: Garden trees at every level
Each of the eleven garden trees (Snowy mespilus, West Himalayan birch, Paperbark maple, Crab apple, Katsura tree, Persian ironwood, Rowan, Scots pine, Cabbage tree, Canary Island date palm, Screw pine) SHALL have a model at every Detail level: a simple low-poly draft at level 1, and from level 2 four different shapes that gain leaves as the level rises. Each SHALL stand upright inside its footprint, between 2.5 m and 5 m tall, with Scots pine the tallest and Snowy mespilus the shortest.

#### Scenario: Every level
- **WHEN** each garden tree is built at Detail 1 to 5
- **THEN** it has coloured geometry, stands on the ground and lies inside its footprint, and from Detail 2 its four shapes differ and each level has more leaf cards than the one below

#### Scenario: Sizes in order
- **WHEN** the eleven garden trees are built at Detail 3
- **THEN** every one is 2.5 to 5 m tall, Scots pine is the tallest and Snowy mespilus the shortest

### Requirement: Garden broadleaf trees grow clump crowns
From level 2, the seven broadleaf garden trees (Snowy mespilus, West Himalayan birch, Paperbark maple, Crab apple, Katsura tree, Persian ironwood, Rowan) SHALL carry one rounded clump of leaf cards per branch, as the timer's broadleaf trees do, with leaves hanging from twigs from level 3. Snowy mespilus and Persian ironwood SHALL rise from several stems.

#### Scenario: Clumps
- **WHEN** a broadleaf garden tree is built at Detail 3
- **THEN** every card's base lies within 1.2 radii of its clump's centre, at least 70% of its leaf cards lie in the outer half of their clump, and at least 90% face away from their clump's centre

#### Scenario: On twigs
- **WHEN** a broadleaf garden tree is built at Detail 3 to 5
- **THEN** every leaf card's base sits on a twig or branch

#### Scenario: Several stems
- **WHEN** a Snowy mespilus or a Persian ironwood is built at Detail 2 to 5
- **THEN** at least three separate stems leave the ground

### Requirement: Garden tree leaves, bark and flowers
From level 2, the broadleaf garden trees SHALL show their own leaf and bark: Katsura tree a round, heart-shaped leaf; Paperbark maple a leaf of three leaflets and cinnamon-red bark; West Himalayan birch a small toothed leaf and white bark; Rowan a leaf of leaflets in a row. Snowy mespilus SHALL flower white, Crab apple pink, and Rowan in white flower heads.

#### Scenario: Leaf outlines
- **WHEN** the new leaves are drawn
- **THEN** the heart leaf is 0.85 to 1.2 times as long as wide with a notch at its base; the three-part leaf has three leaflets from one point; the toothed leaf is 1.3 to 1.9 times as long as wide with at least 8 teeth on each side; the row leaf has at least 11 leaflets, in pairs along a stalk with one at its tip

#### Scenario: Bark
- **WHEN** a West Himalayan birch and a Paperbark maple are built at Detail 3
- **THEN** most of the birch's bark has lightness at least 0.75, and most of the maple's bark has a hue of 5° to 25° and saturation at least 0.4

#### Scenario: Flowers
- **WHEN** a Snowy mespilus, a Crab apple and a Rowan are built at Detail 5
- **THEN** each shows flower cards: white (lightness at least 0.85) on the Snowy mespilus and the Rowan, pink (hue 330° to 360° or 0° to 10°) on the Crab apple

### Requirement: Scots pine
From level 2, Scots pine SHALL be a pine whose trunk turns orange in its upper part, with a flat, spreading top.

#### Scenario: Orange upper bark
- **WHEN** a Scots pine is built at Detail 3
- **THEN** most of its bark above 60% of its height has a hue of 15° to 35°, and most below 30% is darker

#### Scenario: Flat top
- **WHEN** a Scots pine is built at Detail 3
- **THEN** the needle cards in the top 25% of its height span at least 60% of its crown's widest span

### Requirement: Canary Island date palm
From level 2, Canary Island date palm SHALL have a thick, straight trunk under a dense, round crown of stiff fronds.

#### Scenario: Thick, straight trunk
- **WHEN** a Canary Island date palm and a Dừa are built at Detail 3
- **THEN** the date palm's trunk is at least 1.5 times as thick as Dừa's at the foot, and its top lies within 0.15 m of straight above its foot

#### Scenario: Round crown
- **WHEN** a Canary Island date palm is built at Detail 3
- **THEN** it has at least 24 green fronds, and every green leaflet card's centre lies within 1.3 m above or below the top of the trunk

### Requirement: Rosette trees
From level 2, Cabbage tree and Screw pine SHALL each have a trunk that forks into branches, each branch ending in a ball of long, narrow leaves. Screw pine SHALL stand on stilt roots.

#### Scenario: Leaf balls
- **WHEN** a Cabbage tree or a Screw pine is built at Detail 3
- **THEN** its trunk forks into at least three branches, and every leaf card's base lies within 0.25 m of a branch tip

#### Scenario: Stilt roots
- **WHEN** a Screw pine is built at Detail 2 to 5
- **THEN** at least four roots run from its trunk down to the ground, each reaching the ground at least 0.3 m from the trunk's foot

### Requirement: Garden trees approved
The eleven garden trees SHALL be approved by the user on the gallery, at the default level and at level 5, before this change is complete. This is checked by review, not by an automated test.

#### Scenario: Review
- **GIVEN** screenshots of the gallery with all nineteen trees at the default level and at level 5, wide and close up
- **WHEN** the user compares them with the approved mockup
- **THEN** the user approves each garden tree's shape, bark, leaf and flowers
