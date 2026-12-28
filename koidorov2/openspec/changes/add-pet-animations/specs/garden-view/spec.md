# Spec Delta

## MODIFIED Requirements

### Requirement: Breeze and wandering
Plants and trees SHALL sway in a light breeze, and each animal SHALL move near where it was placed: the corgi, golden retriever and British shorthair walk and pause, and the songbird and butterfly move in their own ways, set out below. Under reduced motion both SHALL stop and everything SHALL be shown still, each animal at its placed spot in its resting pose.

#### Scenario: Reduced motion
- **WHEN** the user's system asks for reduced motion
- **THEN** nothing sways and animals stand still at their placed spot

#### Scenario: Pets wander
- **GIVEN** a Corgi, a Golden retriever and a British shorthair in the garden
- **WHEN** their positions are sampled every second for ten minutes
- **THEN** each sample is within 1.6 m of the pet's placed spot, each pet faces the way it moves, and the three do not move in step

### Requirement: Animals stay near their spot
Every animal SHALL stay within 1.6 m of where it was placed, measured along the ground, and SHALL face the way it is moving, or while it is paused, the way it last moved. Two animals placed with different seeds SHALL NOT move in step. An animal's movement SHALL depend only on its seed and the time, so it does not jump when items elsewhere change.

#### Scenario: A long watch
- **GIVEN** a Corgi, a Songbird and a Butterfly in the garden
- **WHEN** their positions are sampled every second for ten minutes
- **THEN** each sample is within 1.6 m of the animal's placed spot

#### Scenario: Painting nearby
- **GIVEN** a songbird hopping on the lawn
- **WHEN** the user paints grass next to it
- **THEN** the songbird carries on from where it was, without a jump

## ADDED Requirements

### Requirement: Pets walk and pause
Each pet SHALL walk for 6 to 12 seconds, then stop for 3 to 6 seconds, then walk on from where it stopped, without a jump. While stopped it SHALL stay in place and keep its heading. The lengths of its walks and stops SHALL come from its seed, so two pets do not stop together. While walking with its full room to roam it SHALL average 0.2 to 0.45 m/s.

#### Scenario: A pause
- **GIVEN** a Corgi in the garden
- **WHEN** its position is sampled every tenth of a second for a minute
- **THEN** there is at least one spell of 3 seconds or more where it does not move and its heading does not change

#### Scenario: Walks on without a jump
- **WHEN** a pet starts walking again after a pause
- **THEN** its first position is within 1 cm of where it stopped

#### Scenario: Walking pace
- **GIVEN** a pet in the garden
- **WHEN** the distance it covers while walking is measured over ten minutes
- **THEN** it averages between 0.2 and 0.45 m/s

### Requirement: Pets keep out of water
A pet SHALL never walk into water, and SHALL keep its body clear of every water cell. A pet whose loop would reach water SHALL roam from the nearest spot where at least three quarters of its loop is dry, walking there if it has to, and SHALL shrink its loop just enough to stay dry. With no dry ground within 8 m it SHALL stand still. Painting water that is not in a pet's way SHALL NOT change how it moves.

#### Scenario: A pond beside a pet
- **GIVEN** a Golden retriever placed 1 m from the edge of a pond
- **WHEN** its position is sampled every second for ten minutes
- **THEN** its body is never over a water cell, and it still moves

#### Scenario: Placed at the water's edge
- **GIVEN** a Corgi placed 0.3 m from a pond
- **WHEN** it is watched for a minute
- **THEN** it walks at least three quarters of its full loop, on dry ground

#### Scenario: Placed in the pond
- **GIVEN** a pond in the garden
- **WHEN** the user places a Corgi on a water cell
- **THEN** it walks out of the water without a jump, and then roams on dry ground

#### Scenario: Water painted under a pet
- **GIVEN** a Golden retriever roaming on grass
- **WHEN** the user paints water under it
- **THEN** it walks out to the nearest dry ground without a jump

#### Scenario: Water far away
- **GIVEN** a pet with no water within 3 m of its spot
- **WHEN** the user paints water 3 m away
- **THEN** the pet walks exactly as before

### Requirement: Pets walk with a gait
From Detail 2, while a pet walks its legs SHALL swing fore and aft in diagonal pairs, its body SHALL bob by no more than 3 % of its length per step, and its head SHALL nod with its steps. Its steps SHALL follow the distance it walks, so its feet do not visibly slide. Smaller pets SHALL step more often: the corgi most, then the British shorthair, then the golden retriever. While it stops, its legs SHALL come to rest standing straight.

#### Scenario: Legs move while walking
- **GIVEN** a pet at Detail 3 that is walking
- **WHEN** a front foot and the diagonal back foot are sampled a quarter stride apart
- **THEN** both have moved along the pet's length, in the same direction

#### Scenario: Legs still while paused
- **GIVEN** a pet at Detail 3 that has stopped for a second
- **WHEN** its feet are sampled a quarter second apart
- **THEN** they have not moved and stand where they do at rest

#### Scenario: Pace follows size
- **WHEN** the three pets walk for ten seconds
- **THEN** the corgi takes more steps than the cat, and the cat more than the retriever

#### Scenario: Feet keep up
- **GIVEN** a pet that walks for ten seconds
- **WHEN** its strides are multiplied by the ground one stride of its feet covers
- **THEN** the result is within 10 % of the distance the pet walked

### Requirement: Pets idle while paused
From Detail 2, while a pet is stopped it SHALL idle. A dog SHALL wag its tail side to side at least twice a second (the corgi's short tail with a smaller swing) and turn its head to look around, no more than 35° either way. The cat SHALL flick its tail slowly, at most once a second, and turn its head now and then. Its body SHALL stay where it stopped.

#### Scenario: A dog wags
- **GIVEN** a Golden retriever at Detail 3 that has stopped
- **WHEN** its tail angle is sampled every tenth of a second for a second
- **THEN** the tail swings to each side at least twice

#### Scenario: A cat flicks
- **GIVEN** a British shorthair at Detail 3 that has stopped
- **WHEN** its tail angle is sampled every tenth of a second for two seconds
- **THEN** the tail moves, and changes direction no more than four times

#### Scenario: Looking around
- **WHEN** a stopped pet's head is sampled over its pause
- **THEN** its head turns, never more than 35° from straight ahead

### Requirement: Pet drafts are not bent
At Detail 1, and at any level while a pet's source model has not loaded, the pet's draft SHALL keep its shape: no gait and no idle bending. It SHALL still walk and pause on the same schedule as its model, so a pet is in the same place at every level.

#### Scenario: Same place at every level
- **GIVEN** a Corgi in the garden
- **WHEN** Detail changes from 3 to 1
- **THEN** the corgi stays where it was, drawn as its unbent draft, and goes on walking and pausing

#### Scenario: Resting avatars
- **WHEN** a pet's avatar is drawn
- **THEN** it shows the pet in its resting pose, legs straight and tail and head at rest
