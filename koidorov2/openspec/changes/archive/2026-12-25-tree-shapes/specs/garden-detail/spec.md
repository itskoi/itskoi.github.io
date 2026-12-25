## ADDED Requirements

### Requirement: Leaves gather in clumps
From level 2, each branch of a broadleaf tree (Phượng, Mai, Đào, Bằng lăng, Đa) SHALL carry one rounded clump of leaf cards. Cards SHALL crowd toward the clump's surface, so it reads as a mass with a leafy edge, and SHALL face out from their clump's centre, so each clump is lit like a ball.

#### Scenario: Cards stay in their clump
- **WHEN** any broadleaf tree is built at Detail 2 to 5
- **THEN** every leaf and blossom card's centre lies within 1.2 clump radii of its own clump's centre

#### Scenario: Leafy edge
- **WHEN** any broadleaf tree is built at Detail 3
- **THEN** at least 70% of its leaf cards lie in the outer half of their clump's radius

#### Scenario: Lit like a ball
- **WHEN** any broadleaf tree is built at Detail 3
- **THEN** at least 90% of its leaf cards have normals pointing away from their own clump's centre

### Requirement: Each species has its own crown shape
From level 2, the leaf cards of each broadleaf species SHALL fill a crown of that species' shape: Phượng a wide, flat-topped umbrella; Đa a broad dome; Bằng lăng an upright oval; Mai a small, open crown; Đào a spreading vase.

#### Scenario: Width over height
- **WHEN** each broadleaf species is built at Detail 3, variants 0 to 3, and the width and height of its leaf cards' extent are averaged
- **THEN** width over height is at least 2.0 for Phượng, at least 1.5 for Đa, at most 1.0 for Bằng lăng, and between 1.0 and 1.6 for Mai and Đào

#### Scenario: Flat top
- **WHEN** a Phượng is built at Detail 3
- **THEN** the leaf cards in the top 20% of its crown's height span at least 60% of its crown's width

#### Scenario: Vase
- **WHEN** a Đào is built at Detail 3
- **THEN** its crown is wider in the upper half of its height than in the lower half

#### Scenario: Open Mai
- **WHEN** the five broadleaf species are built at Detail 3
- **THEN** Mai's clumps are the smallest of the five

### Requirement: Each species has its own leaf
From level 2, each broadleaf species' leaf cards SHALL show a sprig of that species' own leaf, and no two species SHALL share a leaf shape. Phượng's leaf is twice divided into tiny leaflets; Mai's is oval with a finely toothed edge; Đào's is long, narrow and pointed; Bằng lăng's is large and oblong; Đa's is a thick oval ending in a short point.

#### Scenario: Shapes differ
- **WHEN** the five broadleaf species are built at Detail 2 and at Detail 5
- **THEN** each species' leaf cards all use one shape, and no two species use the same one

#### Scenario: Leaf outlines
- **WHEN** the five species' leaves are drawn
- **THEN** Phượng's sprig has at least 80 leaflets; Mai's leaf is 1.8 to 2.6 times as long as wide, with at least 12 teeth on each side; Đào's is at least 4 times as long as wide; Bằng lăng's is 2 to 2.8 times as long as wide and the largest of the five relative to its card; Đa's is 1.4 to 2 times as long as wide and narrows to a point over its last tenth

### Requirement: Tre grows as an arching clump
From level 2, Tre's canes SHALL rise from a tight base and arch outward toward their tips, and its leaves SHALL droop in sprays of long, narrow leaves from branchlets along the canes' upper two thirds up to their tips, so the clump reads as a fountain.

#### Scenario: Arching canes
- **WHEN** a Tre is built at Detail 2 to 5
- **THEN** every cane's foot lies within 0.35 m of the clump's centre, and its tip lies at least 0.8 m further from the centre than its foot

#### Scenario: Leaves up high
- **WHEN** a Tre is built at Detail 3
- **THEN** at least 90% of its leaf cards have their base above a third of its height, each within 0.05 m of a branchlet or cane

#### Scenario: Bamboo leaf
- **WHEN** a Tre is built at Detail 2 and at Detail 5
- **THEN** its leaf cards all use the `bamboo` shape, a twig of at least 5 leaves, each at least 7 times as long as wide and within 0.7 rad of the twig's direction

### Requirement: Dừa has full, tiered fronds
From level 2, each Dừa frond SHALL be lined along both sides with leaflets hanging in an upturned V. Young fronds SHALL stand up from the crown's middle and old ones droop below it. From level 3, a few dead brown fronds SHALL hang against the trunk.

#### Scenario: Leaflets on both sides
- **WHEN** a Dừa is built at Detail 3
- **THEN** it has at least 190 `palmlet` cards, and each frond has as many on its left as on its right

#### Scenario: Tiers
- **WHEN** a Dừa is built at Detail 3
- **THEN** some green leaflet card reaches at least 0.3 m above the top of the trunk, and some lies at least 1 m below it

#### Scenario: Dead fronds
- **WHEN** a Dừa is built at Detail 3
- **THEN** at least two fronds are brown (hue 25° to 45°) and all of their cards hang below the top of the trunk

#### Scenario: Palm leaflets
- **WHEN** the `palmlet` shape is drawn
- **THEN** it has at least 9 leaflets, each at least 8 times as long as wide, all leaning the same way

### Requirement: Tree shapes approved
The new crowns and leaves SHALL be approved by the user on the gallery and on a garden of the five broadleaf species, Tre and Dừa, at the default level and at level 5, before this change is complete. This is checked by review, not by an automated test.

#### Scenario: Review
- **GIVEN** screenshots of the gallery and of a garden with each broadleaf species, Tre and Dừa, at the default level and at level 5, wide and close up
- **WHEN** the user compares them with the approved mockup
- **THEN** the user approves each tree's shape and leaf
