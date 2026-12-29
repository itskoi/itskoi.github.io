# brush-unlocks Specification

## Purpose

Turns completed Work sessions into a count that unlocks brushes at milestones, and makes sure an unlock, once earned, stays.

## Requirements

### Requirement: Session count
The session count SHALL be the number of completed Work sessions, which is the number of fully grown trees in the saved timer state. Abandoned sessions SHALL NOT count. A completed session SHALL count whatever its length.

#### Scenario: History counts
- **GIVEN** a saved state with 40 fully grown trees and 3 young ones
- **WHEN** v2 opens for the first time
- **THEN** the count is 40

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
- **WHEN** the user starts Work
- **THEN** Thông can be the tree that grows, and Bằng lăng, Dừa and Đa cannot

### Requirement: Unlocks never re-lock
The system SHALL remember the highest count it has seen and SHALL use it whenever the live count is lower.

#### Scenario: Timer state reset
- **GIVEN** v2 has seen a count of 23
- **WHEN** the saved timer state is lost and the live count becomes 0
- **THEN** every brush unlocked at 23 stays unlocked

### Requirement: Progress shown
The sidebar SHALL show the count and how many more sessions unlock the next brush, naming it. When every brush is unlocked it SHALL say so.

#### Scenario: Between milestones
- **WHEN** the count is 23
- **THEN** the sidebar reads 23 and says 2 more unlock Bench

### Requirement: Unlock moment
When a finished session crosses one or more milestones, the system SHALL show a dialog naming what unlocked, with "Start break" and "Paint with it". "Paint with it" SHALL switch to Edit with the new brush picked. A newly unlocked brush SHALL be marked New until it is first used.

#### Scenario: Crossing 25
- **GIVEN** a count of 24 and a Work session running
- **WHEN** the session finishes
- **THEN** a dialog says Bench is unlocked, and Bench shows as New in the brush bar

#### Scenario: Paint with it
- **WHEN** the user chooses "Paint with it"
- **THEN** the dialog closes, the garden is in Edit, and Bench is the picked brush

#### Scenario: No milestone crossed
- **GIVEN** a count of 22
- **WHEN** a Work session finishes
- **THEN** no unlock dialog is shown

### Requirement: Dev unlock-all
On the development server only, opening the page with `?unlock=all` SHALL treat every brush as unlocked for that visit. It SHALL NOT raise or save the remembered count, SHALL NOT show an unlock dialog or New marks, and SHALL have no effect in a production build.

#### Scenario: Dev server
- **GIVEN** the dev server and a count of 0
- **WHEN** the user opens `/pomo/?unlock=all`
- **THEN** every brush can be picked, and after reloading without the parameter only the count-0 brushes are unlocked

#### Scenario: Production build
- **GIVEN** the production build and a count of 0
- **WHEN** the user opens `/pomo/?unlock=all`
- **THEN** only the count-0 brushes are unlocked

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

### Requirement: Pet milestones
After Butterfly, the two new pets SHALL unlock one every two sessions, in this order: 120 Golden retriever; 122 British shorthair. Like every other milestone, they SHALL never re-lock, SHALL show in progress, and SHALL announce themselves when their count is reached.

#### Scenario: Retriever after the butterfly
- **GIVEN** a count of 118
- **WHEN** the sidebar shows progress
- **THEN** it says 2 more unlock Golden retriever

#### Scenario: Cat last
- **GIVEN** a count of 120
- **WHEN** the brush bar is shown
- **THEN** Golden retriever is unlocked, British shorthair is locked, and the sidebar says 2 more unlock British shorthair
