## ADDED Requirements

### Requirement: Each timer tree has its own greens
From level 2, each of the five timer broadleaf trees SHALL draw its leaves from its own set of greens, with no two trees sharing a set: Phượng fresh yellow-green, Mai bright mid-green, Đào soft grey-green, Bằng lăng deep green, and Đa the darkest green. The greens stay exempt from the botanical band, as before.

#### Scenario: Different greens
- **WHEN** Phượng, Mai, Đào, Bằng lăng and Đa are built at Detail 3
- **THEN** no two share a leaf colour, and every leaf colour is green (hue 60° to 150°)

#### Scenario: Character
- **WHEN** the mean HSL of each tree's leaf colours is taken
- **THEN** Phượng has the yellowest hue of the five, Đào the lowest saturation, and Đa the lowest lightness, while Phượng still has some leaf colour darker than 45% lightness
