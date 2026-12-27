# Spec Delta

## MODIFIED Requirements

### Requirement: Mix brushes
The brush panel SHALL offer mix brushes in a Mixes tab after Plants. Each mix SHALL name its plants in three layers: low, mid and tall. The mixes SHALL include:

| Mix | Low | Mid | Tall |
|---|---|---|---|
| Dry meadow | Blue fescue | Feather grass, Yarrow, Daisy | Coneflower, Verbena |
| Grass bank | Blue fescue | Fountain grass, Black-eyed Susan | Red hot poker |
| Cottage border | Hardy geranium, Heuchera | Lavender, Salvia, Sedum | Allium |

#### Scenario: Mixes group
- **WHEN** every brush is unlocked
- **THEN** the brush panel shows a Mixes tab after Plants that holds Dry meadow, Grass bank, Cottage border and Tropical bed, in that order

#### Scenario: Only its own plants
- **WHEN** the user paints a long Dry meadow stroke
- **THEN** it leaves only blue fescue, feather grass, yarrow, daisy, coneflower and verbena

#### Scenario: Not in the gallery
- **WHEN** the Mixes tab is open
- **THEN** each mix's avatar is drawn from its plants' models, because a mix adds no model of its own; the gallery it was once left out of no longer exists
