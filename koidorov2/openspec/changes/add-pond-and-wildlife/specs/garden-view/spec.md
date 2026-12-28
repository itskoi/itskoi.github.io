# Spec Delta

## MODIFIED Requirements

### Requirement: Breeze and wandering
Plants and trees SHALL sway in a light breeze, and each animal SHALL move near where it was placed: the corgi wanders, and the songbird and butterfly move in their own ways, set out below. Under reduced motion both SHALL stop and everything SHALL be shown still, each animal at its placed spot in its resting pose.

#### Scenario: Reduced motion
- **WHEN** the user's system asks for reduced motion
- **THEN** nothing sways and animals stand still at their placed spot

## ADDED Requirements

### Requirement: Animals stay near their spot
Every animal SHALL stay within 1.6 m of where it was placed, measured along the ground, and SHALL face the way it is moving. Two animals placed with different seeds SHALL NOT move in step. An animal's movement SHALL depend only on its seed and the time, so it does not jump when items elsewhere change.

#### Scenario: A long watch
- **GIVEN** a Corgi, a Songbird and a Butterfly in the garden
- **WHEN** their positions are sampled every second for ten minutes
- **THEN** each sample is within 1.6 m of the animal's placed spot

#### Scenario: Painting nearby
- **GIVEN** a songbird hopping on the lawn
- **WHEN** the user paints grass next to it
- **THEN** the songbird carries on from where it was, without a jump

### Requirement: Songbird hops, pecks and flies
The songbird SHALL move on the ground in short hops, stopping to dip its head and peck. Now and then it SHALL fly up in an arc with its wings spread and flapping, no higher than 1.5 m, and land somewhere else near its spot. On the ground its wings SHALL be folded against its sides. Its resting pose SHALL be standing on the ground.

#### Scenario: On the ground
- **GIVEN** a songbird that is not flying
- **WHEN** its height is read
- **THEN** it is on the ground or in a hop no higher than 10 cm, with its wings folded

#### Scenario: A flight
- **WHEN** the songbird is watched for a minute
- **THEN** it flies at least once, its wings flap while it flies, and it lands on the ground again

### Requirement: Butterfly flits
The butterfly SHALL fly on a wavering path between 0.3 m and 1.2 m above the ground, flapping its wings several times a second, with short spells of slower beats. Its resting pose SHALL be wings half open, low over its placed spot.

#### Scenario: In the air
- **WHEN** a butterfly's height is sampled over a minute
- **THEN** every sample is between 0.3 m and 1.2 m and its wing angle changes between samples a quarter second apart
