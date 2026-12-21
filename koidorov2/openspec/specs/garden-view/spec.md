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
The user SHALL be able to orbit, tilt and zoom around the garden: with the mouse by right-drag and wheel, and on touch with two fingers. In View, a left-drag or one-finger drag SHALL also move the camera. In Edit, the brush bar's Tools group SHALL offer a Move tool; while it is picked, a left-drag or one-finger drag SHALL move the camera and SHALL NOT paint, erase or select. With any other brush picked, a left-drag in Edit SHALL paint as before.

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
Plants and trees SHALL sway in a light breeze, and each animal SHALL wander near where it was placed. Under reduced motion both SHALL stop and everything SHALL be shown still.

#### Scenario: Reduced motion
- **WHEN** the user's system asks for reduced motion
- **THEN** nothing sways and animals stand still at their placed spot
