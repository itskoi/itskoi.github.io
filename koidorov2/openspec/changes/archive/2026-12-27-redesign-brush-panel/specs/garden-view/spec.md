# Spec Delta

## MODIFIED Requirements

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
