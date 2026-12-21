# Spec Delta

## MODIFIED Requirements

### Requirement: Milestones
Each brush SHALL unlock at a fixed count. The table SHALL be: 0 Soil, Grass, Feather grass, Phượng, Eraser, Select, Move; 1 Path; 2 Allium; 3 Mai; 5 Rocks; 7 Corgi; 9 Water; 12 Blue fescue; 15 Đào; 18 Lantern; 21 Coneflower; 25 Bench; 27 Fountain grass; 30 Tre; 32 Gravel; 34 Fern; 36 Thông; 38 Boulder; 40 Lavender; 42 Bằng lăng; 44 Stepping stones; 46 Hydrangea; 48 Dừa; 50 Cairn; 52 Đa.

#### Scenario: Unlocked at a count
- **WHEN** the count is 23
- **THEN** every brush up to Coneflower is unlocked and Bench, Fountain grass, Tre and every brush after Tre are locked

#### Scenario: New install
- **WHEN** the count is 0
- **THEN** only Soil, Grass, Feather grass, Phượng, Eraser, Select and Move are unlocked

#### Scenario: Past the old end
- **GIVEN** a count of 30
- **WHEN** the sidebar shows progress
- **THEN** it says 2 more unlock Gravel

#### Scenario: New trees in the timer
- **GIVEN** a count of 36
- **WHEN** the user chooses a tree before Work
- **THEN** Thông is offered, and Bằng lăng, Dừa and Đa are not

## ADDED Requirements

### Requirement: Dev unlock-all
On the development server only, opening the page with `?unlock=all` SHALL treat every brush as unlocked for that visit. It SHALL NOT raise or save the remembered count, SHALL NOT show an unlock dialog or New marks, and SHALL have no effect in a production build.

#### Scenario: Dev server
- **GIVEN** the dev server and a count of 0
- **WHEN** the user opens `/koidorov2/?unlock=all`
- **THEN** every brush can be picked, and after reloading without the parameter only the count-0 brushes are unlocked

#### Scenario: Production build
- **GIVEN** the production build and a count of 0
- **WHEN** the user opens `/koidorov2/?unlock=all`
- **THEN** only the count-0 brushes are unlocked
