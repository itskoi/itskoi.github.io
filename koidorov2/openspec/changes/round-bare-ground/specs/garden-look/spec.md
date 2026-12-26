# Spec Delta

## ADDED Requirements

### Requirement: Bare cells show the garden grid
A bare cell SHALL draw no ground: the paper shows through it, crossed by the garden's cell grid, one line every 0.5 m along cell borders, and the circle's rim. These lines SHALL be clipped to the circle, use the paper grid's colours for the current theme, and be hidden under painted ground.

#### Scenario: New garden
- **WHEN** a new garden is viewed from above
- **THEN** the circle shows only paper and grid lines 0.5 m apart, with a rim line round its edge and no lines of the 0.5 m grid outside it

#### Scenario: Painted patch
- **GIVEN** a new garden
- **WHEN** the user paints a patch of grass in the middle
- **THEN** the patch shows grass with no grid lines on it, and the cells round it still show grid lines

#### Scenario: Dark theme
- **GIVEN** the system prefers a dark theme
- **WHEN** a new garden is shown
- **THEN** the garden grid lines are lighter than the dark paper, as the paper grid is

## REMOVED Requirements

### Requirement: Thin soil slab
**Reason**: A new garden is just grid lines on the paper; a soil slab under it reads as dirt the user never painted.
**Migration**: None. Ground shows only where it is painted; the circle's rim line marks the garden's edge.
