# brush-panel Specification

## Purpose

Sets how the Koidoro v2 brush panel looks and behaves in Edit mode. Brushes sit under category tabs, and each one shows a picture of what it paints, so the user can find and recognise a brush without reading every label.

## Requirements

### Requirement: Category tabs
The brush panel SHALL show a row of tabs in this order: Ground, Plants, Mixes, Trees, Decorations, Animals, Tools. Only the open tab's brushes SHALL be shown, in brush-list order. Assistive technology SHALL read the row as tabs and the brushes as that tab's panel.

#### Scenario: Switching tabs
- **GIVEN** the page is in Edit with the Ground tab open
- **WHEN** the user picks the Trees tab
- **THEN** the panel shows the nineteen tree brushes in brush-list order and no ground brush

#### Scenario: Screen reader
- **WHEN** a screen reader reaches the brush panel
- **THEN** it hears a tab list with seven tabs, the open one marked selected, followed by that tab's panel

#### Scenario: Keyboard
- **GIVEN** focus is on the Plants tab
- **WHEN** the user presses the right arrow key
- **THEN** focus and the open tab move to Mixes

### Requirement: Opens on the picked brush
When Edit mode starts, the panel SHALL open the tab that holds the picked brush. Picking a brush SHALL NOT change the open tab.

#### Scenario: Picked tree
- **GIVEN** the picked brush is Mai
- **WHEN** the user switches to Edit
- **THEN** the Trees tab is open and Mai is shown as picked

### Requirement: Model avatars
Each plant, tree, decoration and animal brush SHALL show an avatar: a picture of its own 3D model as the garden draws it, on a see-through background, so it sits on the panel in light and dark themes. Two brushes with different models SHALL NOT share an avatar. A brush added later SHALL get its avatar without the panel being edited.

#### Scenario: Trees look different
- **WHEN** the Trees tab is open
- **THEN** each tree brush shows a picture of its own tree, and Phượng's picture differs from Mai's

#### Scenario: New brush
- **GIVEN** a model brush is added to the brush list
- **WHEN** its tab is opened
- **THEN** it shows an avatar of its model

### Requirement: Mix avatars
Each mix brush SHALL show an avatar of one plant from each of its layers (low, mid and tall) standing together.

#### Scenario: Dry meadow
- **WHEN** the Mixes tab is open
- **THEN** Dry meadow's avatar shows Blue fescue, Feather grass and Coneflower together

### Requirement: Ground tiles and tool icons
Ground brushes SHALL show a square colour tile. Eraser, Select and Move SHALL each show a line icon in the ink colour that says what the tool does.

#### Scenario: Tools tab
- **WHEN** the Tools tab is open
- **THEN** Eraser, Select and Move each show a different icon, with no coloured dot

### Requirement: Avatar fallback
If the device cannot draw 3D, or while an avatar is still being drawn, the brush SHALL show its colour dot instead. The panel SHALL stay usable either way.

#### Scenario: No 3D
- **GIVEN** the browser has no WebGL
- **WHEN** the Plants tab is open
- **THEN** each plant shows its colour dot and can still be picked

### Requirement: Avatars do not slow the page
Avatars SHALL be drawn only for the tab being shown, and each SHALL be drawn at most once per visit. While avatars are being drawn, the timer and the garden SHALL keep running, and the page SHALL keep responding to input.

#### Scenario: Opening Trees twice
- **GIVEN** the Trees tab was opened once and its avatars were drawn
- **WHEN** the user opens Ground and then Trees again
- **THEN** no tree avatar is drawn again

### Requirement: Locked and new brushes
A locked brush SHALL show its avatar faded, with the session count that unlocks it as its label, and SHALL NOT be pickable. A New brush SHALL carry a New mark, and its tab SHALL carry a mark too, so a new brush on a closed tab is still found.

#### Scenario: Locked bench
- **GIVEN** a count of 23
- **WHEN** the Decorations tab is open
- **THEN** Bench shows a faded avatar labelled "at 25" and cannot be picked

#### Scenario: New on a closed tab
- **GIVEN** Coneflower is New and the Ground tab is open
- **WHEN** the panel is shown
- **THEN** the Plants tab carries a New mark

### Requirement: Shorter panel
With any tab open, the brush panel SHALL take less height than the old grouped bar, so the garden stays in view while painting.

#### Scenario: Plants tab at 1280×800
- **GIVEN** every brush is unlocked and the window is 1280×800
- **WHEN** the page is in Edit with the Plants tab open
- **THEN** the brush panel is no taller than 460 px
