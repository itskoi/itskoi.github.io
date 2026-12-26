## ADDED Requirements

### Requirement: Leaves show veins
From level 2, each leaf blade in the leaf texture at least 10 px wide SHALL show a midrib and two halves of different shade. Blades at least 18 px wide and less than four times as long as wide SHALL also show side veins. Smaller blades stay plain. The veins SHALL be drawn into the leaf texture, adding no per-frame cost.

#### Scenario: Broad leaves
- **WHEN** the oval, oblong, ficus, heart, toothed and three-leaflet sprigs are laid out
- **THEN** every blade has a midrib from base to tip, at least 3 side veins per half that stay inside its outline, and two halves whose shades differ by at least 6 grey levels

#### Scenario: Narrow leaves
- **WHEN** the lance, bamboo and palm-leaflet sprigs are laid out
- **THEN** every blade has a midrib and two halves of different shade, and no side veins

#### Scenario: Tiny leaflets stay plain
- **WHEN** the feather, row-of-leaflets and needle sprigs are laid out
- **THEN** no blade narrower than 10 px has a midrib or side veins

### Requirement: Fern and grass leaves
The fern's frond SHALL be a stalk carrying leaflets that taper toward its tip, each leaflet lobed along its edges. Each lawn grass blade SHALL have a lighter line down its centre.

#### Scenario: Fern frond
- **WHEN** the frond is laid out
- **THEN** it has at least 12 leaflet pairs, each pair no longer than the pair below it, and each leaflet has at least 3 lobes per side

#### Scenario: Grass blade
- **WHEN** the lawn tuft is laid out
- **THEN** every blade has a centre line lighter than the blade
