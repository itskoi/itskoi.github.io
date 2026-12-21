# Spec Delta

## MODIFIED Requirements

### Requirement: Ground brushes
A ground brush SHALL set every ground cell within the brush size of the stroke to its ground: soil, grass, path, water, gravel or stepping stones. Gardens saved before gravel and stepping stones existed SHALL load with their ground unchanged.

#### Scenario: Painting a path
- **WHEN** the user drags the Path brush across grass
- **THEN** the cells under the stroke become path and no other cell changes

#### Scenario: Painting gravel
- **WHEN** the user drags the Gravel brush across grass
- **THEN** the cells under the stroke become gravel and no other cell changes

#### Scenario: Older saved garden
- **GIVEN** a garden saved before this change with soil, grass, path and water cells
- **WHEN** v2 opens
- **THEN** every cell has the ground it was saved with
