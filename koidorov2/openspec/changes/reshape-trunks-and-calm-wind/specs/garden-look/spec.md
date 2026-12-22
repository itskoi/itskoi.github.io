## MODIFIED Requirements

### Requirement: Pastel palette
Every colour the garden draws with (models, grounds, per-item tints, sky and fog) SHALL have an HSL lightness between 45% and 90%. This is measured on the colours before lighting, so dark barks and soils read as soft tones rather than near-black. From level 2, the grass sprays, the Grass ground under them, and tree leaf and blossom cards are exempt: they follow the jx3d colours requirement instead. From level 2, broadleaf bark is also exempt: it is drawn in its authored dark brown, streaked lighter and darker.

#### Scenario: Dark bark
- **WHEN** a Thông, Dừa or Tre trunk, or any trunk at level 1, is drawn
- **THEN** its colour has at least 45% HSL lightness and is still brown or green as authored

#### Scenario: Dark broadleaf bark
- **WHEN** a Phượng, Mai, Đào, Bằng lăng or Đa is built at Detail 2 or higher
- **THEN** most of its bark colours are darker than 45% HSL lightness and all are brown

#### Scenario: Every model
- **WHEN** any model is built at any level from 1 to 5
- **THEN** every vertex colour has HSL lightness between 45% and 90%, except tree leaf and blossom cards and broadleaf bark from level 2

#### Scenario: Level 1 stays pastel
- **WHEN** Detail is 1
- **THEN** every tree, including its leaves and bark, and the Grass ground are coloured inside the band
