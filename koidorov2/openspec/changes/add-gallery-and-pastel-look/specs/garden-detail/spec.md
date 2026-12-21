# Spec Delta

## MODIFIED Requirements

### Requirement: Level 1 is the low-poly draft
At level 1 every model SHALL keep the same shape and triangle count as before the garden-detail change, coloured with the garden-look palette, Grass ground SHALL be flat colour with no blades, ground borders SHALL follow the square cells, and there SHALL be no shadows or ground shade.

#### Scenario: Lowest detail
- **WHEN** Detail is 1
- **THEN** each model has the same shape and triangle count as the pre-change model, and no grass blades, curved borders, shade or shadows are drawn

#### Scenario: Back to level 1
- **GIVEN** Detail is 1
- **WHEN** the user moves Detail to 5 and back to 1
- **THEN** the garden is drawn exactly as it was before the move

### Requirement: Level 5 matches the reference
At level 5, a fixed demo garden SHALL be approved by the user against the pastel look (lush leafy trees, a phượng in bloom, layered beds, soft shadows, smooth paths, soft colourful low-contrast tones) before this change is complete. This is checked by review, not by an automated test.

#### Scenario: Look approval
- **GIVEN** the demo garden shown at level 5
- **WHEN** the user compares its screenshot with the pastel look
- **THEN** the user approves the look
