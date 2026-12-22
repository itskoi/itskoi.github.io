## MODIFIED Requirements

### Requirement: Trees branch and leaf out
From level 2, each broadleaf tree (Phượng, Mai, Đào, Bằng lăng, Đa) SHALL be a trunk that runs up its middle with branches spiralling off it and leaves along their outer parts; Thông a tapering trunk with tiers of needled branches; Dừa a curved, ringed trunk under a crown of fronds; Tre a clump of jointed canes. Each level SHALL have at least as many branches and more leaves than the level below. Trees of one species placed at different spots SHALL NOT all share one shape.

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

### Requirement: Broadleaf structure
From level 2, each broadleaf tree's trunk (Phượng, Mai, Đào, Bằng lăng, Đa) SHALL run from the ground to the top of the tree, thick at the base and tapering almost to a point. It SHALL be built of short pieces that change direction from one to the next, with a gentle overall bend, rather than rising as one straight pole. Branches SHALL leave the trunk from part way up, spiralling around it, and each SHALL arch outward and upward in more than one piece. Trees of one species at different spots SHALL NOT all bend the same way. Phượng and Đa SHALL spread wider, relative to their height, than Mai, Đào and Bằng lăng. Level 1 trees are unchanged.

#### Scenario: Taper
- **WHEN** a broadleaf tree is built at Detail 2 or higher
- **THEN** its trunk is at least 1.6 times as wide at the base as where its lowest branch leaves it, and less than a fifth as wide at its top piece as at the base

#### Scenario: Wobble and bend
- **WHEN** a broadleaf tree is built at Detail 2 or higher
- **THEN** its trunk has at least 7 pieces, and some point on it lies off the straight line from base to top by at least 2% and at most 15% of the trunk's height

#### Scenario: Spiral branches
- **WHEN** a broadleaf tree is built at Detail 2 or higher
- **THEN** at least 4 branches leave the trunk, none below 30% of its height, each consecutive pair points at least 90° apart around the trunk, and each branch has 3 pieces

#### Scenario: Bends vary
- **WHEN** the user plants a row of Phượng at Detail 3
- **THEN** neighbouring trunks do not all bend in the same direction

#### Scenario: Species keep their shape
- **WHEN** each broadleaf species is built at Detail 3
- **THEN** the crowns of Phượng and Đa are wider, relative to their height, than the crowns of Mai, Đào and Bằng lăng

#### Scenario: Still fits
- **WHEN** a broadleaf tree is built at any level from 2 to 5
- **THEN** its trunk, roots and crown stay inside its footprint

### Requirement: Calm breeze
At every level, everything that sways (grass sprays, plants, tree trunks and leaf cards) SHALL move gently. The breeze's rolling wave SHALL take at least 5 s per cycle and its tremor at least 2.5 s. A grass spray's tip SHALL move at most 4 cm from rest and a leaf card's tip at most 4 cm relative to its base. The top of a 1 m plant and of a 5 m tree SHALL move at most 7 cm. Reduced motion SHALL still stop all of it.

#### Scenario: Slow wave
- **WHEN** the breeze is sampled at one spot over time
- **THEN** its slow wave repeats no sooner than every 5 s, and its tremor no sooner than every 2.5 s

#### Scenario: Small movement
- **GIVEN** Detail is 3
- **WHEN** the breeze is at its strongest
- **THEN** no grass spray tip is more than 4 cm from rest, no leaf card tip is more than 4 cm from its base, and neither a 1 m plant's top nor a 5 m tree's top is more than 7 cm from rest

#### Scenario: Gusts still travel
- **GIVEN** two points 3 m apart at the same moment
- **WHEN** the breeze is computed for both
- **THEN** they are at different points of the sway

### Requirement: Trunks and breeze approved
A demo garden at level 3, with Phượng, Mai, Đào, Bằng lăng and Đa over a lawn, SHALL be approved by the user before this change is complete. The user checks that the trees read like jx3d's (thick wobbling trunks, spiralling branches, dark streaky bark) and that the breeze looks calm. This is checked by review, not by an automated test.

#### Scenario: Look approval
- **GIVEN** the demo garden shown at level 3
- **WHEN** the user watches it for a few seconds
- **THEN** the user approves the trees and the breeze
