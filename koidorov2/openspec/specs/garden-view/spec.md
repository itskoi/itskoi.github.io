# garden-view Specification

## Purpose

Shows the v2 garden as a 3D scene the user can move around, separates looking from painting, and keeps the garden alive with gentle motion.

## Requirements

### Requirement: 3D garden
The system SHALL show the garden as a 3D scene, with every starter brush drawn as its own 3D model.

#### Scenario: Painted garden
- **WHEN** the garden holds grass, a drift, trees, a lantern and a corgi
- **THEN** each is shown as a 3D model on the ground

### Requirement: Camera
The user SHALL be able to orbit, tilt and zoom around the garden: with the mouse by right-drag and wheel, and on touch with two fingers. In View, a left-drag or one-finger drag SHALL also move the camera. In Edit, the brush panel's Tools tab SHALL offer a Move tool; while it is picked, a left-drag or one-finger drag SHALL move the camera and SHALL NOT paint, erase or select. With any other brush picked, a left-drag in Edit SHALL paint as before.

#### Scenario: Zoom
- **WHEN** the user scrolls the wheel over the garden
- **THEN** the camera moves closer or further and the garden does not change

#### Scenario: Move tool in Edit
- **GIVEN** the page is in Edit with the Move tool picked
- **WHEN** the user left-drags across the garden
- **THEN** the camera turns, no brush cursor is shown, and the saved garden and Undo are unchanged

#### Scenario: Back to a brush
- **GIVEN** the user moved the camera with the Move tool
- **WHEN** they pick Grass and left-drag across soil
- **THEN** the cells under the stroke become grass

### Requirement: Edit and View modes
A button SHALL switch between Edit and View, and the page SHALL open in View. In Edit the brush bar SHALL show and strokes SHALL paint. In View the brush bar SHALL be hidden and nothing in the garden SHALL change. Both modes SHALL be available during Work and breaks.

#### Scenario: Opening
- **WHEN** the page opens
- **THEN** it is in View and the brush bar is hidden

#### Scenario: Drag in View
- **WHEN** the user drags across the garden in View
- **THEN** the camera moves and the saved garden is unchanged

#### Scenario: Paint during Work
- **GIVEN** a Work session is running
- **WHEN** the user switches to Edit and paints
- **THEN** the stroke is painted and the timer keeps running

### Requirement: Breeze and wandering
Plants and trees SHALL sway in a light breeze, and each animal SHALL move near where it was placed: the corgi, golden retriever and British shorthair wander, and the songbird and butterfly move in their own ways, set out below. Under reduced motion both SHALL stop and everything SHALL be shown still, each animal at its placed spot in its resting pose.

#### Scenario: Reduced motion
- **WHEN** the user's system asks for reduced motion
- **THEN** nothing sways and animals stand still at their placed spot

#### Scenario: Pets wander
- **GIVEN** a Corgi, a Golden retriever and a British shorthair in the garden
- **WHEN** their positions are sampled every second for ten minutes
- **THEN** each sample is within 1.6 m of the pet's placed spot, each pet faces the way it moves, and the three do not move in step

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
