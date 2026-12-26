## ADDED Requirements

### Requirement: Tropical bed mix
The Mixes group SHALL offer a Tropical bed mix after Cottage border, with Caladium, Anthurium and Calathea low; Alocasia, Monstera and Bird of paradise mid; and Banana tall. It SHALL paint in layers and leave ordinary plants, as the other mixes do, and its wide-crowned bananas SHALL stand apart.

#### Scenario: A tropical bed
- **WHEN** the user paints a long Tropical bed stroke
- **THEN** it leaves only caladium, anthurium, calathea, alocasia, monstera, bird of paradise and banana, with every layer present

#### Scenario: Bananas stand apart
- **WHEN** the user paints a long Tropical bed stroke at the tightest spacing
- **THEN** no two bananas stand closer together than twice Banana's footprint radius

## MODIFIED Requirements

### Requirement: Mix brushes
The brush bar SHALL offer mix brushes in a Mixes group after Plants. Each mix SHALL name its plants in three layers: low, mid and tall. The mixes SHALL include:

| Mix | Low | Mid | Tall |
|---|---|---|---|
| Dry meadow | Blue fescue | Feather grass, Yarrow, Daisy | Coneflower, Verbena |
| Grass bank | Blue fescue | Fountain grass, Black-eyed Susan | Red hot poker |
| Cottage border | Hardy geranium, Heuchera | Lavender, Salvia, Sedum | Allium |

#### Scenario: Mixes group
- **WHEN** every brush is unlocked
- **THEN** the brush bar shows a Mixes group after Plants holding Dry meadow, Grass bank, Cottage border and Tropical bed, in that order

#### Scenario: Only its own plants
- **WHEN** the user paints a long Dry meadow stroke
- **THEN** it leaves only blue fescue, feather grass, yarrow, daisy, coneflower and verbena

#### Scenario: Not in the gallery
- **WHEN** the gallery is open
- **THEN** it shows no mix, because a mix adds no model of its own
