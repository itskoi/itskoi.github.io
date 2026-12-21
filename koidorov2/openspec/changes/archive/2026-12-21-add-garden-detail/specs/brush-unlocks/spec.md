## MODIFIED Requirements

### Requirement: Milestones
Each brush SHALL unlock at a fixed count. The starter table SHALL be: 0 Soil, Grass, Feather grass, Phượng, Eraser, Select, Move; 1 Path; 2 Allium; 3 Mai; 5 Rocks; 7 Corgi; 9 Water; 12 Blue fescue; 15 Đào; 18 Lantern; 21 Coneflower; 25 Bench; 27 Fountain grass; 30 Tre.

#### Scenario: Unlocked at a count
- **WHEN** the count is 23
- **THEN** every brush up to Coneflower is unlocked and Bench, Fountain grass and Tre are locked

#### Scenario: New install
- **WHEN** the count is 0
- **THEN** only Soil, Grass, Feather grass, Phượng, Eraser, Select and Move are unlocked
