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
From level 2, the seven broadleaf garden trees (Snowy mespilus, West Himalayan birch, Paperbark maple, Crab apple, Katsura tree, Persian ironwood, Rowan) SHALL carry one rounded clump of leaf cards per branch, as the timer's broadleaf trees do, with leaves hanging from twigs from level 3. Each SHALL have its own trunk form: several stems, a low fork, or one near-straight trunk.

#### Scenario: Clumps
- **WHEN** a broadleaf garden tree is built at Detail 3
- **THEN** every card's base lies within 1.2 radii of its clump's centre, at least 70% of its leaf cards lie in the outer half of their clump, and at least 90% face away from their clump's centre

#### Scenario: On twigs
- **WHEN** a broadleaf garden tree is built at Detail 3 to 5
- **THEN** every leaf card's base sits on a twig or branch

#### Scenario: Trunk forms
- **WHEN** each broadleaf garden tree is built at Detail 2 to 5
- **THEN** Snowy mespilus and Persian ironwood have at least three separate stems leaving the ground; Paperbark maple and Crab apple have one trunk that forks into at least two limbs below 1 m; West Himalayan birch, Katsura tree and Rowan have one trunk whose top lies within 0.35 m of straight above its foot

#### Scenario: Trunk forms vary
- **WHEN** a Snowy mespilus, a Persian ironwood, a Paperbark maple or a Crab apple is built in its four shapes at Detail 3
- **THEN** its stem count or fork height is not the same in all four

### Requirement: Garden tree leaves, bark and flowers
From level 2, the broadleaf garden trees SHALL show their own leaf and bark: Katsura tree a round, heart-shaped leaf; Paperbark maple a leaf of three leaflets and cinnamon-red bark; West Himalayan birch a small toothed leaf and white bark; Rowan a leaf of leaflets in a row. Snowy mespilus SHALL flower white, Crab apple pink, and Rowan in white flower heads.

#### Scenario: Leaf outlines
- **WHEN** the new leaves are drawn
- **THEN** the heart leaf is 0.85 to 1.2 times as long as wide with a notch at its base; the three-part leaf has three leaflets from one point; the toothed leaf is 1.3 to 1.9 times as long as wide with at least 8 teeth on each side; the row leaf has at least 11 leaflets, in pairs along a stalk with one at its tip; the needle twig has at least 20 needles along a stalk

#### Scenario: Bark
- **WHEN** a West Himalayan birch and a Paperbark maple are built at Detail 3
- **THEN** most of the birch's bark has lightness at least 0.75, and most of the maple's bark has a hue of 5° to 25° and saturation at least 0.4

#### Scenario: Flowers
- **WHEN** a Snowy mespilus, a Crab apple and a Rowan are built at Detail 5
- **THEN** each shows flower cards: white (lightness at least 0.85) on the Snowy mespilus and the Rowan, pink (hue 330° to 360° or 0° to 10°) on the Crab apple

### Requirement: Pines grow layered needle shelves
From level 2, Thông and Scots pine SHALL each be a straight trunk with whorls of limbs, each limb carrying flat shelves of needle twigs, with the lower trunk bare. Thông SHALL be a layered cone. Scots pine SHALL have a rounded, uneven crown, and its trunk SHALL turn orange in its upper part.

#### Scenario: Straight trunk
- **WHEN** a Thông or a Scots pine is built at Detail 2 to 5
- **THEN** the top of its trunk lies within 0.2 m of straight above its foot

#### Scenario: Bare lower trunk
- **WHEN** a Thông or a Scots pine is built at Detail 2 to 5
- **THEN** no needle card lies below 20% of a Thông's height or below 40% of a Scots pine's

#### Scenario: Flat shelves
- **WHEN** a pine's needle shelf is built
- **THEN** its needle cards' bases rise less than 0.4 times as far as they spread across

#### Scenario: Thông cone
- **WHEN** a Thông is built at Detail 2 to 5
- **THEN** its needles reach furthest from the trunk in the lower half of its height, and those in the top 25% reach at most 0.85 times as far

#### Scenario: Scots pine crown
- **WHEN** a Scots pine is built at Detail 2 to 5
- **THEN** its needles in the top 25% of its height reach at least 0.8 times as far from the trunk as its furthest needles

#### Scenario: Orange upper bark
- **WHEN** a Scots pine is built at Detail 3
- **THEN** most of its bark above 60% of its height has a hue of 15° to 35°, and most below 30% is darker

### Requirement: Canary Island date palm
From level 2, Canary Island date palm SHALL have a thick, straight trunk with a swollen knob of leaf bases at its top, under a round crown of long, arching fronds.

#### Scenario: Thick, straight trunk
- **WHEN** a Canary Island date palm and a Dừa are built at Detail 3
- **THEN** the date palm's trunk is at least 1.5 times as thick as Dừa's at the foot, and its top lies within 0.15 m of straight above its foot

#### Scenario: Round crown
- **WHEN** a Canary Island date palm is built at Detail 3
- **THEN** it has at least 24 green fronds, and every green leaflet card lies within 1.5 m above or below the top of the trunk

### Requirement: Rosette trees
From level 2, Cabbage tree and Screw pine SHALL each have a trunk that forks like a candelabra, each branch tip carrying a tuft of long, arching strap leaves. Cabbage tree SHALL have dead leaves hanging below each tuft. Screw pine SHALL stand on bowed stilt roots.

#### Scenario: Leaf tufts
- **WHEN** a Cabbage tree or a Screw pine is built at Detail 3
- **THEN** its trunk forks into at least three branch tips, and each tip carries a tuft of leaves at least 0.5 m long, each leaf starting within 0.1 m of the tip

#### Scenario: Dead leaves
- **WHEN** a Cabbage tree is built at Detail 3 to 5
- **THEN** brown leaves hang below each green tuft

#### Scenario: Stilt roots
- **WHEN** a Screw pine is built at Detail 2 to 5
- **THEN** at least four roots run from its trunk down to the ground, each reaching the ground at least 0.3 m from the trunk's foot

### Requirement: Garden trees approved
The eleven garden trees and the redrawn Thông SHALL be approved by the user on the gallery, at the default level and at level 5, before this change is complete. This is checked by review, not by an automated test.

#### Scenario: Review
- **GIVEN** screenshots of the gallery with all nineteen trees at the default level and at level 5, wide and close up
- **WHEN** the user compares them with the approved mockup
- **THEN** the user approves each garden tree's shape, bark, leaf and flowers, and Thông's shape

## MODIFIED Requirements

### Requirement: Trees branch and leaf out
From level 2, each broadleaf tree (Phượng, Mai, Đào, Bằng lăng, Đa) SHALL be a trunk that runs up its middle with branches spiralling off it and leaves along their outer parts; Thông a straight trunk with whorls of flat needle shelves; Dừa a curved, ringed trunk under a crown of fronds; Tre a clump of jointed canes. Each level SHALL have at least as many branches and more leaves than the level below. Trees of one species placed at different spots SHALL NOT all share one shape.

#### Scenario: Species at level 5
- **WHEN** Detail is 5
- **THEN** a Phượng shows feathery leaves and orange flower clusters, a Mai shows yellow blossoms, a Đào shows pink blossoms, a Bằng lăng shows purple blossoms, an Đa shows a wide dark crown with roots hanging from its branches, a Thông shows a cone of layered needle shelves, a Dừa shows a curved trunk under a crown of fronds, and a Tre shows jointed canes with narrow leaves

#### Scenario: Variety
- **WHEN** the user plants a row of Phượng at level 3
- **THEN** neighbouring trees have visibly different branches

#### Scenario: New trees vary too
- **WHEN** the user plants a row of Thông, or a row of Dừa, at level 3
- **THEN** neighbouring trees are not all the same shape
