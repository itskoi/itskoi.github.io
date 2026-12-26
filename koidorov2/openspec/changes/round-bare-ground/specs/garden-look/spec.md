# Spec Delta

## ADDED Requirements

### Requirement: Bare cells show the paper
A bare cell SHALL draw no ground: the paper and its own grid show through it. The garden SHALL draw only the circle's rim on the paper, in the paper grid's colours for the current theme, and no grid of its own.

#### Scenario: New garden
- **WHEN** a new garden is viewed from above
- **THEN** the circle shows only the paper and the paper's grid, with a rim line round its edge and no 0.5 m cell grid inside it

#### Scenario: Painted patch
- **GIVEN** a new garden
- **WHEN** the user paints a patch of grass in the middle
- **THEN** the patch shows grass with no grid lines on it, and the cells round it still show the paper

#### Scenario: Dark theme
- **GIVEN** the system prefers a dark theme
- **WHEN** a new garden is shown
- **THEN** the rim line is lighter than the dark paper, as the paper grid is

## REMOVED Requirements

### Requirement: Thin soil slab
**Reason**: A new garden is just grid lines on the paper; a soil slab under it reads as dirt the user never painted.
**Migration**: None. Ground shows only where it is painted; the circle's rim line marks the garden's edge.
