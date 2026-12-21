# garden-look Specification

## Purpose

Sets how the Koidoro v2 garden is coloured and lit: a soft, colourful, pastel look with low contrast, shared by every model, ground, the growing tree and the brush swatches.

## Requirements

### Requirement: Pastel palette
Every colour the garden draws with (models, grounds, grass blades, per-item tints, sky and fog) SHALL have an HSL lightness between 45% and 90%. This is measured on the colours before lighting, so dark barks and soils read as soft tones rather than near-black.

#### Scenario: Dark bark
- **WHEN** a tree trunk authored as a dark brown is drawn
- **THEN** its colour has at least 45% HSL lightness and is still brown

#### Scenario: Every model
- **WHEN** any model is built at any level from 1 to 5
- **THEN** every vertex colour has HSL lightness between 45% and 90%

### Requirement: Colourful, hue kept
The palette SHALL keep each colour's hue within 10 degrees and SHALL NOT lower its HSL saturation, except to keep a colour inside the lightness band. Greys SHALL stay near-grey.

#### Scenario: Species stay recognisable
- **WHEN** the garden is drawn
- **THEN** Phượng blooms are still orange-red, Mai yellow, Đào pink, Allium purple, Water blue and Grass green

### Requirement: Soft light
The garden SHALL be lit mostly by a bright, sky-tinted ambient light with a gentle sun, at every Detail level. Where shadows are drawn (level 4 and up), a shadowed ground spot SHALL be between 60% and 80% as bright as the same spot in sun.

#### Scenario: Shadow beside a tree
- **GIVEN** a Mai on soil at Detail 4
- **WHEN** the ground on its shadow side is compared with the same spot at Detail 3
- **THEN** it is darker, but at least 60% as bright

### Requirement: Swatches match the garden
Each brush swatch in the brush bar SHALL show its brush colour through the same palette the garden uses.

#### Scenario: Soil swatch
- **WHEN** the brush bar is shown
- **THEN** the Soil swatch has the palette's soil colour, not the raw authored one

### Requirement: Growing tree matches
The growing tree beside the timer SHALL use the same palette and soft light as the garden.

#### Scenario: Timer tree
- **WHEN** a Work session is running
- **THEN** the growing tree's colours lie in the pastel band

### Requirement: Look approval
The pastel look SHALL be approved by the user on the demo garden at the default level and at level 5, and on the gallery, before this change is complete. This is checked by review, not by an automated test.

#### Scenario: Review
- **GIVEN** screenshots of the demo garden at the default level and at level 5, and of the gallery
- **WHEN** the user reviews them
- **THEN** the user approves the look as colourful, pastel and low in contrast
