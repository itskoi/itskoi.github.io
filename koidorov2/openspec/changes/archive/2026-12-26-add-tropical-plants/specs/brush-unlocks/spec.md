## ADDED Requirements

### Requirement: Tropical plant milestones
After Cottage border, the seven tropical plants and then the Tropical bed mix SHALL unlock one every two sessions, in this order: 100 Monstera; 102 Anthurium; 104 Alocasia; 106 Caladium; 108 Calathea; 110 Bird of paradise; 112 Banana; 114 Tropical bed. They follow the same rules as every other milestone: they never re-lock, show in progress and announce themselves when crossed.

#### Scenario: Tropical plants after the border mixes
- **GIVEN** a count of 98
- **WHEN** the sidebar shows progress
- **THEN** it says 2 more unlock Monstera

#### Scenario: The mix comes last
- **GIVEN** a count of 112
- **WHEN** the brush bar is shown
- **THEN** every tropical plant is unlocked, Tropical bed is locked, and the sidebar says 2 more unlock Tropical bed

## MODIFIED Requirements

### Requirement: Garden tree milestones
After Đa, the eleven garden trees SHALL unlock one every two sessions, in this order: 54 Snowy mespilus; 56 West Himalayan birch; 58 Paperbark maple; 60 Crab apple; 62 Katsura tree; 64 Persian ironwood; 66 Rowan; 68 Scots pine; 70 Cabbage tree; 72 Canary Island date palm; 74 Screw pine. They follow the same rules as every other milestone: they never re-lock, show in progress and announce themselves when crossed.

#### Scenario: Garden trees after Đa
- **GIVEN** a count of 60
- **WHEN** the brush bar is shown
- **THEN** Snowy mespilus, West Himalayan birch, Paperbark maple and Crab apple are unlocked, Katsura tree and every brush after it are locked, and the sidebar says 2 more unlock Katsura tree

#### Scenario: Past Đa
- **GIVEN** a count of 52
- **WHEN** the sidebar shows progress
- **THEN** it says 2 more unlock Snowy mespilus

#### Scenario: Everything unlocked
- **WHEN** the count is 114 or more
- **THEN** every brush is unlocked and the sidebar says so
