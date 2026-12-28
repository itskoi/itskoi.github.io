# Spec Delta

## MODIFIED Requirements

### Requirement: Breeze and wandering
Plants and trees SHALL sway in a light breeze, and each animal SHALL move near where it was placed: the corgi, golden retriever and British shorthair wander, and the songbird and butterfly move in their own ways, set out below. Under reduced motion both SHALL stop and everything SHALL be shown still, each animal at its placed spot in its resting pose.

#### Scenario: Reduced motion
- **WHEN** the user's system asks for reduced motion
- **THEN** nothing sways and animals stand still at their placed spot

#### Scenario: Pets wander
- **GIVEN** a Corgi, a Golden retriever and a British shorthair in the garden
- **WHEN** their positions are sampled every second for ten minutes
- **THEN** each sample is within 1.6 m of the pet's placed spot, each pet faces the way it moves, and the three do not move in step
