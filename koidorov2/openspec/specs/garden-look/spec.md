# garden-look Specification

## Purpose

Sets how the Koidoro v2 garden is coloured and lit: a soft, colourful, pastel look with low contrast, shared by every model, ground, the growing tree and the brush swatches.

## Requirements

### Requirement: Colourful, hue kept
The palette SHALL keep each colour's hue within 10 degrees and SHALL NOT change its HSL saturation. Greys SHALL stay near-grey.

#### Scenario: Species stay recognisable
- **WHEN** the garden is drawn
- **THEN** Phượng blooms are still orange-red, Mai yellow, Đào pink, Allium purple, Water blue and Grass green

#### Scenario: Saturation kept
- **WHEN** any authored colour is drawn
- **THEN** its HSL saturation is the same as authored

### Requirement: Soft light
The garden SHALL be lit by a white ambient light and a white sun, at every Detail level, with the ambient light no stronger than the sun so that rounded forms show their shape. Where shadows are drawn (level 4 and up), a shadowed ground spot SHALL be between 60% and 80% as bright as the same spot in sun, at every Light setting.

#### Scenario: Shadow beside a tree
- **GIVEN** a Mai on soil at Detail 4
- **WHEN** the ground on its shadow side is compared with the same spot at Detail 3
- **THEN** it is darker, but at least 60% as bright

#### Scenario: Default is softer
- **GIVEN** a fresh device
- **WHEN** the garden is lit at the default Light
- **THEN** the sun and the sky light are white, and the light bounced from below is paper-coloured

### Requirement: Swatches match the garden
Each ground tile in the brush panel SHALL show its ground colour through the same palette the garden uses. Model brushes show avatars drawn by the garden's own renderer, as set in the brush panel spec.

#### Scenario: Soil swatch
- **WHEN** the brush panel's Ground tab is open
- **THEN** the Soil tile has the palette's soil colour, which for a colour inside the band is the authored one

### Requirement: Growing tree matches
The growing tree beside the timer SHALL use the same palette, light and Light setting as the garden.

#### Scenario: Timer tree
- **WHEN** a Work session is running
- **THEN** the growing tree's colours lie in the botanical band, with the same exemptions as the garden's trees

#### Scenario: Light follows
- **GIVEN** a Work session is running
- **WHEN** the user moves Light
- **THEN** the growing tree is relit at the new setting

### Requirement: Look approval
The paper-and-neutral-light look SHALL be approved by the user on the gallery and on a garden at the default level and at level 5, before this change is complete. This is checked by review, not by an automated test.

#### Scenario: Review
- **GIVEN** screenshots of the gallery and of a garden at the default level and at level 5
- **WHEN** the user compares them with the approved mockup
- **THEN** the user approves the look as paper, neutral light and authored colour

### Requirement: Light slider
A Light slider from 50% to 150% SHALL be shown next to the Detail slider, in both modes and during Work and breaks. Moving it SHALL scale the garden's light right away, without rebuilding models, and SHALL NOT change the saved garden or the undo history. 100% is the default Light.

#### Scenario: Dimming in View
- **GIVEN** the page is in View with Light at 100%
- **WHEN** the user moves Light to 70%
- **THEN** the garden is darker at once, and the saved garden and Undo are unchanged

#### Scenario: During a session
- **GIVEN** a Work session is running
- **WHEN** the user changes Light
- **THEN** the timer keeps running

### Requirement: Light is remembered
The chosen Light SHALL be saved on the device, apart from the saved garden, and restored on the next visit. A first visit, or a saved value that is missing or not a whole number from 50 to 150, SHALL use 100%.

#### Scenario: Reload
- **WHEN** the user sets Light to 80% and reloads the page
- **THEN** Light is 80%

#### Scenario: Bad saved value
- **GIVEN** the saved Light is "banana"
- **WHEN** the page opens
- **THEN** Light shows 100%

### Requirement: Round bark
From level 2, every tree trunk and branch SHALL be shaded as round wood: smooth shading around its girth, darker toward its base and on the underside of each limb, and from level 3 visible lengthwise bark grooves. Bark colours SHALL stay inside the botanical band, except broadleaf bark from level 2, which follows the dark-bark requirement. Level 1 trunks are unchanged.

#### Scenario: Trunk at level 4
- **GIVEN** a Phượng at Detail 4
- **WHEN** its trunk's vertex colours are read
- **THEN** they are not all one colour, the darkest sit nearer the ground than the lightest, and every one is brown with HSL lightness at most 92%

#### Scenario: Smooth girth
- **GIVEN** a tree at Detail 2
- **WHEN** the normals of one limb ring are read
- **THEN** neighbouring vertices around the ring share a smoothly turning normal rather than one flat normal per face

#### Scenario: Level 1 unchanged
- **WHEN** a tree is built at Detail 1
- **THEN** its trunk is the same single-colour low-poly cylinder as before this change

### Requirement: Light and bark approval
The softer default light, the Light slider's range and the round bark SHALL be approved by the user on the demo garden at the default level and at level 5, and on the gallery with every new brush, before this change is complete. This is checked by review, not by an automated test.

#### Scenario: Review
- **GIVEN** screenshots of the demo garden at the default level and at level 5 at Light 100%, of level 5 at Light 50% and 150%, and of the gallery
- **WHEN** the user reviews them
- **THEN** the user approves the light as a little softer and the trunks and branches as round 3D wood

### Requirement: jx3d colours for grass and leaves
From level 2, grass sprays SHALL use olive, yellow-green and ochre tones with wide brightness variety from spray to spray, dark at the root and bright at the tip, over a deep olive Grass ground. Broadleaf tree leaves SHALL use deep olive greens. Blossoms SHALL keep their species hue: Phượng red-orange, Mai gold, Đào pink, Bằng lăng purple. These colours SHALL NOT be lifted into the pastel band.

#### Scenario: Olive lawn
- **GIVEN** a Grass patch at Detail 3
- **WHEN** its spray colours are read
- **THEN** their hues lie between olive and yellow-green, no two neighbouring sprays share one brightness, and each spray's root is darker than its tip

#### Scenario: Deep leaves
- **WHEN** a Phượng is built at Detail 4
- **THEN** some of its leaf colours are darker than 45% HSL lightness and all are green

#### Scenario: Blossoms keep their hue
- **WHEN** Phượng, Mai, Đào and Bằng lăng are built at Detail 5
- **THEN** their blossom colours are red-orange, gold, pink and purple respectively

### Requirement: Botanical palette
Every colour the garden draws with (models, grounds, per-item tints, swatches) SHALL keep the lightness it was authored with, clamped to between 20% and 92% HSL lightness, measured before lighting. From level 2, the grass sprays, the Grass ground under them, tree leaf and blossom cards, and broadleaf bark stay exempt as before: they follow the jx3d colours and dark-bark requirements.

#### Scenario: Authored colour kept
- **WHEN** a colour authored at 30% HSL lightness, such as a dark green, is drawn
- **THEN** it is drawn at 30% lightness, not lifted

#### Scenario: Extremes clamped
- **WHEN** a colour authored darker than 20% or lighter than 92% HSL lightness is drawn
- **THEN** it is drawn at 20% or 92% respectively, with its hue kept

#### Scenario: Every model
- **WHEN** any model is built at any level from 1 to 5
- **THEN** every vertex colour has HSL lightness between 20% and 92%, except the exempt parts from level 2

#### Scenario: Open soil reads light
- **WHEN** open Soil is drawn at Detail 3 or higher
- **THEN** its colour has at least 55% HSL lightness and is still brown

### Requirement: Paper backdrop
Behind the garden, the scene SHALL show warm paper (`#f5f1e7`) in place of a sky, and distant parts of the scene SHALL fade into that same paper. The growing tree beside the timer SHALL stand on the same paper. When the system prefers a dark theme, the paper SHALL be dark (`#1a1f26`) instead, and it SHALL follow the theme when it changes. The garden's own lighting is the same in both themes.

#### Scenario: Background
- **WHEN** the garden is drawn with nothing in front of the camera's upper edge
- **THEN** the background pixels are paper `#f5f1e7`

#### Scenario: Timer tree
- **WHEN** a Work session is running
- **THEN** the growing tree's background is paper `#f5f1e7`

#### Scenario: Dark background
- **GIVEN** the system prefers a dark theme
- **WHEN** the garden is drawn with nothing in front of the camera's upper edge, and a Work session is running
- **THEN** the garden's background pixels and the growing tree's background are dark paper `#1a1f26`

#### Scenario: Theme changes
- **GIVEN** the v2 page is open in the light theme
- **WHEN** the system switches to dark
- **THEN** the garden's background turns dark paper without a reload

### Requirement: Grid on the paper
A faint grid of lines SHALL lie on the paper around the garden and fade into the paper with distance. On light paper the lines SHALL be a little darker than the paper; on dark paper they SHALL be a little lighter.

#### Scenario: Grid outside the garden
- **WHEN** the camera is zoomed out so that paper shows beside the garden
- **THEN** grid lines are visible on the paper there, darker than the paper by no more than 15% brightness

#### Scenario: Light grid on dark paper
- **GIVEN** the system prefers a dark theme
- **WHEN** the camera is zoomed out so that paper shows beside the garden
- **THEN** grid lines are visible there, lighter than the dark paper by no more than 20% brightness

#### Scenario: Grid fades
- **WHEN** a grid line runs away from the camera
- **THEN** it is fainter far from the garden than near it

### Requirement: Baked shade
From level 2, every tree and plant SHALL carry shade in its own colours where light can't reach: near the ground, under broadleaf leaf clumps, deep inside other crowns, and on bark inside the crown. The shade SHALL be built into the model, adding no per-frame cost and leaving shape untouched. Band parts SHALL darken toward the 20% floor, never past it. Level 1, rocks, water, features and grounds stay unshaded. "Without shade" means the same model built with the shade turned off.

#### Scenario: Dark at the ground
- **WHEN** any tree or plant that touches the ground is built at Detail 3
- **THEN** every vertex in its lowest 5 cm sits at most 70% as far above 20% HSL lightness as it does without shade (a vertex already at or below 20% may stay or darken)

#### Scenario: Clump undersides
- **WHEN** each broadleaf tree (the five timer trees and the seven broadleaf garden trees) is built at Detail 3
- **THEN** among its leaf cards above 0.6 m, those facing down are darkened more than those facing up: their mean lightness, as a share of their lightness without shade, is at least 0.05 lower

#### Scenario: Deep inside other crowns
- **WHEN** Thông, Scots pine, Tre, Dừa, Canary Island date palm, Cabbage tree and Screw pine are each built at Detail 3
- **THEN** among their leaves above 0.6 m, the half nearest the middle of all leaves is darkened more than the outer half: their mean lightness, as a share of their lightness without shade, is at least 0.05 lower

#### Scenario: Bark inside the crown
- **WHEN** any tree is built at Detail 3
- **THEN** its bark that is above both 0.6 m and its lowest leaf, and within 30% of the crown's reach of its middle, is on average at most 80% as light as without shade

#### Scenario: Floor kept
- **WHEN** any tree or plant is built at Detail 2 to 5
- **THEN** every part held to the botanical band still has HSL lightness of at least 20%

#### Scenario: Shape unchanged
- **WHEN** any tree or plant is built at Detail 2 to 5
- **THEN** its vertex positions and triangle count are exactly those without shade

#### Scenario: Level 1 untouched
- **WHEN** any model is built at Detail 1
- **THEN** its colours are exactly as before this change

### Requirement: Baked shade approval
The baked shade SHALL be approved by the user on the gallery at the default level and at level 5, compared with the approved mockup (https://claude.ai/artifact/LcFDPQd61MUkePJWMoZzn8, strong), before this change is complete. This is checked by review, not by an automated test.

#### Scenario: Review
- **GIVEN** before and after screenshots of the gallery at the default level and at level 5, and of a plant bed
- **WHEN** the user compares them with the mockup's strong setting
- **THEN** the user approves the shade

### Requirement: Each timer tree has its own greens
From level 2, each of the five timer broadleaf trees SHALL draw its leaves from its own set of greens, with no two trees sharing a set: Phượng fresh yellow-green, Mai bright mid-green, Đào soft grey-green, Bằng lăng deep green, and Đa the darkest green. The greens stay exempt from the botanical band, as before.

#### Scenario: Different greens
- **WHEN** Phượng, Mai, Đào, Bằng lăng and Đa are built at Detail 3
- **THEN** no two share a leaf colour, and every leaf colour is green (hue 60° to 150°)

#### Scenario: Character
- **WHEN** the mean HSL of each tree's leaf colours is taken
- **THEN** Phượng has the yellowest hue of the five, Đào the lowest saturation, and Đa the lowest lightness, while Phượng still has some leaf colour darker than 45% lightness

### Requirement: Bare cells show the paper
A bare cell SHALL draw no ground: the paper and its own grid show through it. The garden SHALL draw only the circle's rim on the paper, in the paper grid's colours for the current theme, and no grid of its own.

#### Scenario: New garden
- **WHEN** a new garden is viewed from above
- **THEN** the circle shows only the paper and the paper's grid, with a rim line round its edge and no 0.5 m cell grid inside it

#### Scenario: Painted patch
- **GIVEN** a new garden
- **WHEN** the user paints a patch of grass in the middle
- **THEN** the patch shows grass with no grid lines on it, and the cells round it still show the paper

#### Scenario: Dark theme
- **GIVEN** the system prefers a dark theme
- **WHEN** a new garden is shown
- **THEN** the rim line is lighter than the dark paper, as the paper grid is
