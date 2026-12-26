## ADDED Requirements

### Requirement: Baked shade
From level 2, every tree and plant SHALL carry shade in its own colours where light can't reach: near the ground, under broadleaf leaf clumps, deep inside other crowns, and on bark inside the crown. The shade SHALL be built into the model, adding no per-frame cost and leaving shape untouched. Band parts SHALL darken toward the 20% floor, never past it. Level 1, rocks, water, features and grounds stay unshaded. "Without shade" means the same model built with the shade turned off.

#### Scenario: Dark at the ground
- **WHEN** any tree or plant that touches the ground is built at Detail 3
- **THEN** every vertex in its lowest 5 cm sits at most 70% as far above 20% HSL lightness as it does without shade (a vertex already at or below 20% may stay or darken)

#### Scenario: Clump undersides
- **WHEN** each broadleaf tree (the five timer trees and the seven broadleaf garden trees) is built at Detail 3
- **THEN** among its leaf cards above 0.6 m, those facing down are darkened more than those facing up: their mean lightness, as a share of their lightness without shade, is at least 0.05 lower

#### Scenario: Deep inside other crowns
- **WHEN** Thông, Scots pine, Tre, Dừa, Canary Island date palm, Cabbage tree and Screw pine are each built at Detail 3
- **THEN** among their leaves above 0.6 m, the half nearest the middle of all leaves is darkened more than the outer half: their mean lightness, as a share of their lightness without shade, is at least 0.05 lower

#### Scenario: Bark inside the crown
- **WHEN** any tree is built at Detail 3
- **THEN** its bark that is above both 0.6 m and its lowest leaf, and within 30% of the crown's reach of its middle, is on average at most 80% as light as without shade

#### Scenario: Floor kept
- **WHEN** any tree or plant is built at Detail 2 to 5
- **THEN** every part held to the botanical band still has HSL lightness of at least 20%

#### Scenario: Shape unchanged
- **WHEN** any tree or plant is built at Detail 2 to 5
- **THEN** its vertex positions and triangle count are exactly those without shade

#### Scenario: Level 1 untouched
- **WHEN** any model is built at Detail 1
- **THEN** its colours are exactly as before this change

### Requirement: Baked shade approval
The baked shade SHALL be approved by the user on the gallery at the default level and at level 5, compared with the approved mockup (https://claude.ai/artifact/LcFDPQd61MUkePJWMoZzn8, strong), before this change is complete. This is checked by review, not by an automated test.

#### Scenario: Review
- **GIVEN** before and after screenshots of the gallery at the default level and at level 5, and of a plant bed
- **WHEN** the user compares them with the mockup's strong setting
- **THEN** the user approves the shade
