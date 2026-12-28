# Spec Delta

## ADDED Requirements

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
