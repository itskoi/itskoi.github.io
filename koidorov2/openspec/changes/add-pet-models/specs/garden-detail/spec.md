# Spec Delta

## ADDED Requirements

### Requirement: Pets drawn from source models
From Detail 2, the Corgi, Golden retriever and British shorthair SHALL each be drawn from its source model with its painted coat: the corgi orange and white, the retriever golden, the cat as set out below. Each SHALL be one mesh, the same at every level from 2 to 5, and SHALL face +x at rest like the other animals.

#### Scenario: Corgi from level 2
- **GIVEN** a Corgi in the garden
- **WHEN** Detail moves from 1 to 2
- **THEN** the corgi is drawn from its source model, with more triangles than its level-1 draft

#### Scenario: Same model above level 2
- **WHEN** a pet is built at Detail 2 and at Detail 5
- **THEN** both have the same triangle count

### Requirement: Pets keep a level-1 draft
Each pet SHALL have a level-1 draft built from simple solids. The corgi's draft SHALL be the corgi model as it was before this change. The retriever's draft SHALL be golden and larger than the corgi's, and the cat's draft SHALL be dark and smaller than the corgi's.

#### Scenario: Corgi draft unchanged
- **WHEN** the corgi is built at Detail 1
- **THEN** it has the same shape and triangle count as before this change

### Requirement: Pet sizes
The pets SHALL be drawn at real sizes, measured nose to tail tip along the ground: the corgi 0.65 to 0.85 m, the golden retriever 1.0 to 1.25 m, the British shorthair 0.45 to 0.65 m. Each SHALL stand on the ground, inside its footprint radius and height.

#### Scenario: Retriever is the largest pet
- **WHEN** the three pets are built at Detail 3
- **THEN** each length is within its range, and the retriever is longer than the corgi, which is longer than the cat

### Requirement: The British shorthair has black fur
The British shorthair's coat SHALL be black: its fur SHALL be near-grey (HSL saturation at most 0.15) with lightness between the palette's floor (0.2) and 0.32. The shading in the fur texture SHALL still show. Its eyes SHALL stay copper (hue 15° to 45°).

#### Scenario: A black cat
- **WHEN** the cat's coat is sampled across its body at Detail 3
- **THEN** every fur sample is near-grey with lightness from 0.2 to 0.32, and the samples are not all the same lightness

#### Scenario: Copper eyes
- **WHEN** the cat's eye texels are sampled
- **THEN** their hue is between 15° and 45°

### Requirement: Pet models load when needed
A pet's source model SHALL be fetched only when it is needed: when that pet is in the garden at Detail 2 or above, or when its avatar is drawn. Until the model has arrived, and for good if it fails to load, the pet SHALL be drawn as its draft (the level-1 solids, bevelled from Detail 3). A garden with no pets SHALL fetch no pet model.

#### Scenario: No pets, no fetch
- **GIVEN** a garden with no pets at Detail 3
- **WHEN** the page loads
- **THEN** no pet model is requested

#### Scenario: Model fails to load
- **GIVEN** a Golden retriever in the garden at Detail 3
- **WHEN** its model cannot be fetched
- **THEN** the retriever is still drawn, as its draft, and still wanders

## MODIFIED Requirements

### Requirement: Songbirds and butterflies leave no ground shade
Songbirds and butterflies SHALL NOT darken the ground under the spot they were placed, since they move away from it. The corgi's ground shade SHALL stay as it is, and the golden retriever and British shorthair SHALL shade the ground the way the corgi does.

#### Scenario: A placed songbird
- **GIVEN** Detail is 3
- **WHEN** the user places a songbird on grass
- **THEN** the ground texture is the same as before it was placed

#### Scenario: A placed cat
- **GIVEN** Detail is 3
- **WHEN** the user places a British shorthair on grass
- **THEN** the ground under its placed spot is darker than before it was placed
