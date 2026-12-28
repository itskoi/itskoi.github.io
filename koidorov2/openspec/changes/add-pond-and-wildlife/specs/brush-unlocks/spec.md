# Spec Delta

## ADDED Requirements

### Requirement: Wildlife milestones
After Tropical bed, the two new animals SHALL unlock one every two sessions, in this order: 116 Songbird; 118 Butterfly. They follow the same rules as every other milestone: they never re-lock, show in progress and announce themselves when crossed.

#### Scenario: Songbird after the tropical bed
- **GIVEN** a count of 114
- **WHEN** the sidebar shows progress
- **THEN** it says 2 more unlock Songbird

#### Scenario: Butterfly last
- **GIVEN** a count of 116
- **WHEN** the brush bar is shown
- **THEN** Songbird is unlocked, Butterfly is locked, and the sidebar says 2 more unlock Butterfly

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
- **WHEN** the count is 118 or more
- **THEN** every brush is unlocked and the sidebar says so
