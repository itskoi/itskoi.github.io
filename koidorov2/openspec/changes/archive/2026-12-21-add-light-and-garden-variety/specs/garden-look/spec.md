# Spec Delta

## MODIFIED Requirements

### Requirement: Soft light
The garden SHALL be lit by a sky-tinted ambient light and a sun, at every Detail level. At the default Light setting the garden SHALL be a little darker than before this change, with the ambient light no stronger than the sun so that rounded forms show their shape. Where shadows are drawn (level 4 and up), a shadowed ground spot SHALL be between 60% and 80% as bright as the same spot in sun, at every Light setting.

#### Scenario: Shadow beside a tree
- **GIVEN** a Mai on soil at Detail 4
- **WHEN** the ground on its shadow side is compared with the same spot at Detail 3
- **THEN** it is darker, but at least 60% as bright

#### Scenario: Default is softer
- **GIVEN** a fresh device
- **WHEN** a spot of open soil is drawn at the default Light
- **THEN** it is darker than the same spot drawn with the light used before this change

### Requirement: Growing tree matches
The growing tree beside the timer SHALL use the same palette, light and Light setting as the garden.

#### Scenario: Timer tree
- **WHEN** a Work session is running
- **THEN** the growing tree's colours lie in the pastel band

#### Scenario: Light follows
- **GIVEN** a Work session is running
- **WHEN** the user moves Light
- **THEN** the growing tree is relit at the new setting

## ADDED Requirements

### Requirement: Light slider
A Light slider from 50% to 150% SHALL be shown next to the Detail slider, in both modes and during Work and breaks. Moving it SHALL scale the garden's light right away, without rebuilding models, and SHALL NOT change the saved garden or the undo history. 100% is the default Light.

#### Scenario: Dimming in View
- **GIVEN** the page is in View with Light at 100%
- **WHEN** the user moves Light to 70%
- **THEN** the garden is darker at once, and the saved garden and Undo are unchanged

#### Scenario: During a session
- **GIVEN** a Work session is running
- **WHEN** the user changes Light
- **THEN** the timer keeps running

### Requirement: Light is remembered
The chosen Light SHALL be saved on the device, apart from the saved garden, and restored on the next visit. A first visit, or a saved value that is missing or not a whole number from 50 to 150, SHALL use 100%.

#### Scenario: Reload
- **WHEN** the user sets Light to 80% and reloads the page
- **THEN** Light is 80%

#### Scenario: Bad saved value
- **GIVEN** the saved Light is "banana"
- **WHEN** the page opens
- **THEN** Light shows 100%

### Requirement: Round bark
From level 2, every tree trunk and branch SHALL be shaded as round wood: smooth shading around its girth, darker toward its base and on the underside of each limb, and from level 3 visible lengthwise bark grooves. Bark colours SHALL stay inside the pastel band. Level 1 trunks are unchanged.

#### Scenario: Trunk at level 4
- **GIVEN** a Phượng at Detail 4
- **WHEN** its trunk's vertex colours are read
- **THEN** they are not all one colour, the darkest sit nearer the ground than the lightest, and every one has HSL lightness between 45% and 90%

#### Scenario: Smooth girth
- **GIVEN** a tree at Detail 2
- **WHEN** the normals of one limb ring are read
- **THEN** neighbouring vertices around the ring share a smoothly turning normal rather than one flat normal per face

#### Scenario: Level 1 unchanged
- **WHEN** a tree is built at Detail 1
- **THEN** its trunk is the same single-colour low-poly cylinder as before this change

### Requirement: Light and bark approval
The softer default light, the Light slider's range and the round bark SHALL be approved by the user on the demo garden at the default level and at level 5, and on the gallery with every new brush, before this change is complete. This is checked by review, not by an automated test.

#### Scenario: Review
- **GIVEN** screenshots of the demo garden at the default level and at level 5 at Light 100%, of level 5 at Light 50% and 150%, and of the gallery
- **WHEN** the user reviews them
- **THEN** the user approves the light as a little softer and the trunks and branches as round 3D wood
