# Spec Delta

## MODIFIED Requirements

### Requirement: Paper page style
The v2 page SHALL use Instrument Sans for text and IBM Plex Mono for the clock and other numbers. It SHALL use ink `#25231e` text on paper `#f5f1e7`, leaf green `#4d6a48` as the accent, clay `#a6634a` for delete, and hairlines `#d9d1bf`. The Koidoro logo keeps Pixelify Sans.

#### Scenario: Fonts
- **WHEN** the v2 page is open in the light theme
- **THEN** body text is set in Instrument Sans and the clock in IBM Plex Mono

#### Scenario: Colours
- **WHEN** the v2 page is open in the light theme
- **THEN** the side panel is paper `#f5f1e7`, text is ink `#25231e`, the primary button and the sliders use leaf green `#4d6a48`, and nothing uses tomato red `#bf3b2b`

#### Scenario: Delete in clay
- **WHEN** an item is selected
- **THEN** its delete button is clay `#a6634a`

### Requirement: Active choice is a dark pill
The pressed Edit or View mode and the open brush tab SHALL be drawn as a dark ink pill with paper-coloured text. The picked brush SHALL be drawn with an ink ring around it, so its avatar stays visible.

#### Scenario: Pressed mode
- **WHEN** the user switches to View mode
- **THEN** the View button has an ink background and paper text, and the Edit button does not

#### Scenario: Open tab and picked brush
- **GIVEN** the page is in Edit with Phượng picked
- **WHEN** the Trees tab is open
- **THEN** the Trees tab has an ink background and paper text, and Phượng has an ink ring with its avatar unfilled

### Requirement: v1 keeps its look
The paper style SHALL apply only to the v2 page. `/pomo/` SHALL keep its fonts and colours.

#### Scenario: v1 unchanged
- **WHEN** `/pomo/` is opened
- **THEN** its accent is still tomato red `#bf3b2b` and its text is still set in Alegreya Sans
