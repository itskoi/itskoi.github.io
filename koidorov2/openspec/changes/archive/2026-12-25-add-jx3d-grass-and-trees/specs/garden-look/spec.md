## MODIFIED Requirements

### Requirement: Pastel palette
Every colour the garden draws with (models, grounds, per-item tints, sky and fog) SHALL have an HSL lightness between 45% and 90%. This is measured on the colours before lighting, so dark barks and soils read as soft tones rather than near-black. From level 2, the grass sprays, the Grass ground under them, and tree leaf and blossom cards are exempt: they follow the jx3d colours requirement instead.

#### Scenario: Dark bark
- **WHEN** a tree trunk authored as a dark brown is drawn
- **THEN** its colour has at least 45% HSL lightness and is still brown

#### Scenario: Every model
- **WHEN** any model is built at any level from 1 to 5
- **THEN** every vertex colour has HSL lightness between 45% and 90%, except tree leaf and blossom cards from level 2

#### Scenario: Level 1 stays pastel
- **WHEN** Detail is 1
- **THEN** every tree, including its leaves, and the Grass ground are coloured inside the band

## ADDED Requirements

### Requirement: jx3d colours for grass and leaves
From level 2, grass sprays SHALL use olive, yellow-green and ochre tones with wide brightness variety from spray to spray, dark at the root and bright at the tip, over a deep olive Grass ground. Broadleaf tree leaves SHALL use deep olive greens. Blossoms SHALL keep their species hue: Phượng red-orange, Mai gold, Đào pink, Bằng lăng purple. These colours SHALL NOT be lifted into the pastel band.

#### Scenario: Olive lawn
- **GIVEN** a Grass patch at Detail 3
- **WHEN** its spray colours are read
- **THEN** their hues lie between olive and yellow-green, no two neighbouring sprays share one brightness, and each spray's root is darker than its tip

#### Scenario: Deep leaves
- **WHEN** a Phượng is built at Detail 4
- **THEN** some of its leaf colours are darker than 45% HSL lightness and all are green

#### Scenario: Blossoms keep their hue
- **WHEN** Phượng, Mai, Đào and Bằng lăng are built at Detail 5
- **THEN** their blossom colours are red-orange, gold, pink and purple respectively
