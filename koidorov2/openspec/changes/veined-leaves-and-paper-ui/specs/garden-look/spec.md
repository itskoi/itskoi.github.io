## ADDED Requirements

### Requirement: Each timer tree has its own greens
From level 2, each of the five timer broadleaf trees SHALL draw its leaves from its own set of greens, with no two trees sharing a set: Phượng fresh yellow-green, Mai bright mid-green, Đào soft grey-green, Bằng lăng deep green, and Đa the darkest green. The greens stay exempt from the botanical band, as before.

#### Scenario: Different greens
- **WHEN** Phượng, Mai, Đào, Bằng lăng and Đa are built at Detail 3
- **THEN** no two share a leaf colour, and every leaf colour is green (hue 60° to 150°)

#### Scenario: Character
- **WHEN** the mean HSL of each tree's leaf colours is taken
- **THEN** Phượng has the yellowest hue of the five, Đào the lowest saturation, and Đa the lowest lightness, while Phượng still has some leaf colour darker than 45% lightness

## MODIFIED Requirements

### Requirement: Paper backdrop
Behind the garden, the scene SHALL show warm paper (`#f5f1e7`) in place of a sky, and distant parts of the scene SHALL fade into that same paper. The growing tree beside the timer SHALL stand on the same paper. When the system prefers a dark theme, the paper SHALL be dark (`#1a1f26`) instead, and it SHALL follow the theme when it changes. The garden's own lighting is the same in both themes.

#### Scenario: Background
- **WHEN** the garden is drawn with nothing in front of the camera's upper edge
- **THEN** the background pixels are paper `#f5f1e7`

#### Scenario: Timer tree
- **WHEN** a Work session is running
- **THEN** the growing tree's background is paper `#f5f1e7`

#### Scenario: Dark background
- **GIVEN** the system prefers a dark theme
- **WHEN** the garden is drawn with nothing in front of the camera's upper edge, and a Work session is running
- **THEN** the garden's background pixels and the growing tree's background are dark paper `#1a1f26`

#### Scenario: Theme changes
- **GIVEN** the v2 page is open in the light theme
- **WHEN** the system switches to dark
- **THEN** the garden's background turns dark paper without a reload

### Requirement: Grid on the paper
A faint grid of lines SHALL lie on the paper around the garden and fade into the paper with distance. On light paper the lines SHALL be a little darker than the paper; on dark paper they SHALL be a little lighter.

#### Scenario: Grid outside the garden
- **WHEN** the camera is zoomed out so that paper shows beside the garden
- **THEN** grid lines are visible on the paper there, darker than the paper by no more than 15% brightness

#### Scenario: Light grid on dark paper
- **GIVEN** the system prefers a dark theme
- **WHEN** the camera is zoomed out so that paper shows beside the garden
- **THEN** grid lines are visible there, lighter than the dark paper by no more than 20% brightness

#### Scenario: Grid fades
- **WHEN** a grid line runs away from the camera
- **THEN** it is fainter far from the garden than near it
