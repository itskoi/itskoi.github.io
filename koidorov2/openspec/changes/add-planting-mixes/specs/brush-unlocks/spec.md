## ADDED Requirements

### Requirement: Border plant and mix milestones
After Screw pine, the nine border plants and then the three mix brushes SHALL unlock one every two sessions, in this order: 76 Hardy geranium; 78 Black-eyed Susan; 80 Heuchera; 82 Salvia; 84 Yarrow; 86 Sedum; 88 Red hot poker; 90 Verbena; 92 Daisy; 94 Dry meadow; 96 Grass bank; 98 Cottage border. Every plant in a mix unlocks before the mix does. They follow the same rules as every other milestone: they never re-lock, show in progress and announce themselves when crossed.

#### Scenario: Border plants after the garden trees
- **GIVEN** a count of 74
- **WHEN** the sidebar shows progress
- **THEN** it says 2 more unlock Hardy geranium

#### Scenario: Mixes after the plants
- **GIVEN** a count of 96
- **WHEN** the brush bar is shown
- **THEN** every border plant, Dry meadow and Grass bank are unlocked, Cottage border is locked, and the sidebar says 2 more unlock Cottage border

#### Scenario: Plants first
- **WHEN** any mix is unlocked
- **THEN** every plant it names is unlocked too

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
- **WHEN** the count is 98 or more
- **THEN** every brush is unlocked and the sidebar says so
