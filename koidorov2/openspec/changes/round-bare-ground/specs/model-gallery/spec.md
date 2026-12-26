# Spec Delta

## MODIFIED Requirements

### Requirement: Grouped layout
Items SHALL be laid out on a grid grouped by kind (grounds, plants, trees, decorations, animals), in brush-list order within a group, and no two items SHALL overlap. A group too wide for the scene's ground SHALL continue on a further row of the same group. Every ground patch SHALL lie whole on the round floor; models that do not fit on it SHALL stand on the paper beyond the rim.

#### Scenario: No overlap
- **WHEN** the gallery lays out every brush
- **THEN** no two items' footprints overlap and every ground patch lies whole inside the round floor

#### Scenario: Eight trees
- **WHEN** the gallery lays out all eight trees
- **THEN** they fill as many tree rows as they need, no row is wider than the garden, and the trees stay in brush-list order reading row by row

#### Scenario: Nineteen trees
- **WHEN** the gallery lays out all nineteen trees, the eight timer trees and the eleven garden trees
- **THEN** they fill as many tree rows as they need, no row is wider than the garden, and the trees stay in brush-list order reading row by row
