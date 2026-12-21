# model-gallery Specification

## Purpose

A page that shows every Koidoro v2 brush model and ground side by side in 3D, so the user can look at the whole collection and judge the garden's look without painting or unlocking anything.

## Requirements

### Requirement: Gallery page
The system SHALL serve a gallery page at `/koidorov2/gallery/`. It SHALL show one 3D scene holding one of every model brush (plants, trees, decorations, animals) and a patch of every ground, whether or not the user has unlocked them.

#### Scenario: Opening the gallery
- **WHEN** the user opens `/koidorov2/gallery/` on a fresh device with no sessions
- **THEN** the scene shows every model brush and every ground, including ones unlocked at 30 sessions

#### Scenario: A new brush is added
- **GIVEN** a model brush is added to the brush list
- **WHEN** the gallery opens
- **THEN** it shows the new brush without the gallery being edited

### Requirement: Grouped layout
Items SHALL be laid out on a grid grouped by kind (grounds, plants, trees, decorations, animals), in brush-list order within a group, and no two items SHALL overlap.

#### Scenario: No overlap
- **WHEN** the gallery lays out every brush
- **THEN** no two items' footprints overlap and every item lies inside the scene's ground

### Requirement: Labels
Each item SHALL carry a visible label with its brush name, kept next to its model as the camera moves. Labels SHALL be readable by assistive technology as a list of the shown brushes.

#### Scenario: Turning the camera
- **WHEN** the user orbits the camera
- **THEN** each label stays beside its model

#### Scenario: Screen reader
- **WHEN** a screen reader reads the page
- **THEN** it hears every brush name

### Requirement: Same drawing as the garden
The gallery SHALL draw every model, ground, light and motion exactly as the garden does at the same Detail level, and SHALL be viewable only (orbit, tilt, zoom); dragging SHALL NOT paint.

#### Scenario: Dragging
- **WHEN** the user left-drags across the gallery
- **THEN** the camera turns and nothing is painted

### Requirement: Gallery detail
The gallery SHALL offer a Detail slider with levels 1 to 5 that redraws every item at the chosen level. It SHALL start at the level saved by the garden and SHALL save a change the same way, so the two pages share one Detail preference.

#### Scenario: Raising detail
- **GIVEN** the garden's saved Detail is 2
- **WHEN** the user opens the gallery and moves Detail to 5
- **THEN** the gallery starts at 2, redraws at 5, and the garden opens at 5 next time

### Requirement: Gallery leaves saved data alone
Opening and using the gallery SHALL NOT read or change the saved garden, unlock count, New marks or timer state.

#### Scenario: Saved garden untouched
- **GIVEN** a saved garden and timer state
- **WHEN** the user opens the gallery, changes Detail and orbits
- **THEN** the saved garden, unlock count and timer state are byte-for-byte unchanged

### Requirement: Link from the garden
The v2 page SHALL show a link to the gallery, and the gallery SHALL show a link back to the v2 page.

#### Scenario: Going to the gallery
- **WHEN** the user follows the gallery link on the v2 page
- **THEN** the gallery page opens, and its back link returns to `/koidorov2/`
