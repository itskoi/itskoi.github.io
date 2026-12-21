# Spec Delta

## MODIFIED Requirements

### Requirement: Gallery page
The system SHALL serve a gallery page at `/koidorov2/gallery/`. It SHALL show one 3D scene holding one of every model brush (plants, trees, decorations, animals) and a patch of every ground, whether or not the user has unlocked them.

#### Scenario: Opening the gallery
- **WHEN** the user opens `/koidorov2/gallery/` on a fresh device with no sessions
- **THEN** the scene shows every model brush and every ground, including ones unlocked at 52 sessions

#### Scenario: A new brush is added
- **GIVEN** a model brush is added to the brush list
- **WHEN** the gallery opens
- **THEN** it shows the new brush without the gallery being edited

#### Scenario: This change's brushes
- **WHEN** the user opens `/koidorov2/gallery/` on a fresh device
- **THEN** the scene shows and labels Thông, Bằng lăng, Dừa, Đa, Fern, Lavender, Hydrangea, Boulder, Cairn, a Gravel patch and a Stepping stones patch

#### Scenario: Stepping stones in the gallery
- **GIVEN** the gallery is open
- **WHEN** Detail is 3, and then 1
- **THEN** the Stepping stones patch shows 3D stones at Detail 3 and flat colour at Detail 1

### Requirement: Grouped layout
Items SHALL be laid out on a grid grouped by kind (grounds, plants, trees, decorations, animals), in brush-list order within a group, and no two items SHALL overlap. A group too wide for the scene's ground SHALL continue on a further row of the same group.

#### Scenario: No overlap
- **WHEN** the gallery lays out every brush
- **THEN** no two items' footprints overlap and every item lies inside the scene's ground

#### Scenario: Eight trees
- **WHEN** the gallery lays out all eight trees
- **THEN** they fill as many tree rows as they need, every tree lies inside the ground, and the trees stay in brush-list order reading row by row

## ADDED Requirements

### Requirement: Gallery light
The gallery SHALL offer the same Light slider as the garden. It SHALL start at the Light saved by the garden and SHALL save a change the same way, so the two pages share one Light preference.

#### Scenario: Dimming
- **GIVEN** the garden's saved Light is 120%
- **WHEN** the user opens the gallery and moves Light to 80%
- **THEN** the gallery starts at 120%, dims to 80%, and the garden opens at 80% next time
