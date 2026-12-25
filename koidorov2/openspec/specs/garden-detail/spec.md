# garden-detail Specification

## Purpose
Lets the user choose how detailed the v2 garden is drawn, from today's low-poly draft up to a lush look with leafy branching trees, card-built flowers, smooth ground and soft shadows, so the garden looks rich on a strong machine and stays smooth on a weak one.

## Requirements

### Requirement: Detail slider
A Detail slider with levels 1 to 5 SHALL be shown next to the Edit/View switch, in both modes and during Work and breaks. Moving it SHALL redraw the garden at the new level right away and SHALL NOT change the saved garden or the undo history.

#### Scenario: Raising detail in View
- **GIVEN** the page is in View
- **WHEN** the user moves Detail from 3 to 5
- **THEN** the garden is redrawn at level 5, and the saved garden and Undo are unchanged

#### Scenario: During a session
- **GIVEN** a Work session is running
- **WHEN** the user changes Detail
- **THEN** the timer keeps running

### Requirement: Detail is remembered
The chosen detail level SHALL be saved on the device and restored on the next visit. A first visit, or a saved value that is missing or not a whole number from 1 to 5, SHALL use the default level, which is set by the performance check.

#### Scenario: Reload
- **WHEN** the user sets Detail to 4 and reloads the page
- **THEN** Detail is 4

#### Scenario: Bad saved value
- **GIVEN** the saved detail is "banana"
- **WHEN** the page opens
- **THEN** Detail shows the default level

### Requirement: Level 1 is the low-poly draft
At level 1 every model SHALL keep the same shape and triangle count as before the garden-detail change, coloured with the garden-look palette, Grass ground SHALL be flat colour with no blades, ground borders SHALL follow the square cells, and there SHALL be no shadows or ground shade.

#### Scenario: Lowest detail
- **WHEN** Detail is 1
- **THEN** each model has the same shape and triangle count as the pre-change model, and no grass blades, curved borders, shade or shadows are drawn

#### Scenario: Back to level 1
- **GIVEN** Detail is 1
- **WHEN** the user moves Detail to 5 and back to 1
- **THEN** the garden is drawn exactly as it was before the move

### Requirement: Models gain detail with the level
Every model (plants, trees, decorations, animals, and the growing tree beside the timer) SHALL have at least as many triangles at each level as at the level below, and more at level 5 than at level 1. At every level a model SHALL stay coloured, upright and inside its footprint.

#### Scenario: Feather grass at level 5
- **WHEN** Detail goes from 1 to 5
- **THEN** a Feather grass tuft has more blades, and each blade bends in more than one segment

#### Scenario: Every model fits
- **WHEN** any model is built at any level from 1 to 5
- **THEN** it stands on the ground, within its footprint radius and height

### Requirement: Trees branch and leaf out
From level 2, each broadleaf tree (Phượng, Mai, Đào, Bằng lăng, Đa) SHALL be a trunk that runs up its middle with branches spiralling off it and leaves along their outer parts; Thông a tapering trunk with tiers of needled branches; Dừa a curved, ringed trunk under a crown of fronds; Tre a clump of jointed canes. Each level SHALL have at least as many branches and more leaves than the level below. Trees of one species placed at different spots SHALL NOT all share one shape.

#### Scenario: Species at level 5
- **WHEN** Detail is 5
- **THEN** a Phượng shows feathery leaves and orange flower clusters, a Mai shows yellow blossoms, a Đào shows pink blossoms, a Bằng lăng shows purple blossoms, an Đa shows a wide dark crown with roots hanging from its branches, a Thông shows a narrow cone of dark needles, a Dừa shows a curved trunk under a crown of fronds, and a Tre shows jointed canes with narrow leaves

#### Scenario: Variety
- **WHEN** the user plants a row of Phượng at level 3
- **THEN** neighbouring trees have visibly different branches

#### Scenario: New trees vary too
- **WHEN** the user plants a row of Thông, or a row of Dừa, at level 3
- **THEN** neighbouring trees are not all the same shape

### Requirement: Plants are built from leaves and petals
From level 2, plumes, florets, petals and broad leaves SHALL be drawn as cut-out leaf and petal shapes rather than solid blocks.

#### Scenario: Allium at level 4
- **WHEN** Detail is 4
- **THEN** an Allium head is a ball of separate florets

### Requirement: Grass field
From level 2 up, every Grass ground cell SHALL grow clumps of grass sprays, each spray a cut-out showing a fan of blades that leans out from its clump's centre, and each level SHALL grow more sprays than the level below. Other grounds SHALL grow none. Spray tips SHALL sway with a breeze that rolls across the garden while their roots stay still, and SHALL stand still under reduced motion.

#### Scenario: Painting grass
- **GIVEN** Detail is 3
- **WHEN** the user paints Grass on soil
- **THEN** sprays appear on the painted cells and nowhere else

#### Scenario: Paving over grass
- **WHEN** the user paints Path over Grass cells
- **THEN** their sprays are gone

#### Scenario: Clumps
- **GIVEN** a Grass cell at Detail 3
- **WHEN** its sprays are laid out
- **THEN** they gather around one or more clump centres, each spray turned to face away from its centre

#### Scenario: Breeze travels
- **GIVEN** two spray tips a few metres apart at the same moment
- **WHEN** the breeze is computed for both
- **THEN** they are at different points of the sway, and a spray's root does not move

#### Scenario: Reduced motion
- **WHEN** the system asks for reduced motion
- **THEN** the grass sprays and leaves do not move

### Requirement: Grass field is stable
A cell's blades SHALL depend only on that cell and the detail level, so painting elsewhere SHALL NOT move them and the same garden SHALL look the same on every visit.

#### Scenario: Painting nearby
- **GIVEN** a patch of grass at Detail 4
- **WHEN** the user paints Grass on the next cells
- **THEN** the blades already on the patch keep their place, height and turn

### Requirement: Smooth ground edges
From level 3, the border between two different grounds SHALL be drawn as a smooth curve rather than square cell steps. Painting and erasing SHALL still change whole cells as the garden-painting capability says.

#### Scenario: Diagonal path
- **GIVEN** Detail is 3
- **WHEN** the user paints a diagonal Path stroke across grass
- **THEN** the path shows as a curved band, not a staircase

### Requirement: Ground shade under plants
From level 3, the ground SHALL be a little darker under each plant and tree, and the shade SHALL follow the garden as items are added, moved and removed.

#### Scenario: Moving a tree
- **GIVEN** Detail is 3
- **WHEN** the user moves a tree
- **THEN** the dark patch moves with it and none is left at the old spot

### Requirement: Shadows
From level 4, the sun SHALL cast soft shadows from every item onto the ground, and tree shadows SHALL show gaps between leaves. Levels 1 to 3 SHALL cast no shadows.

#### Scenario: Raising to level 4
- **GIVEN** a tree in an open spot at Detail 3
- **WHEN** the user raises Detail to 4
- **THEN** a shadow appears on the ground beside the tree, away from the sun

### Requirement: Level 5 matches the reference
At level 5, a fixed demo garden SHALL be approved by the user against the pastel look (lush leafy trees, a phượng in bloom, layered beds, soft shadows, smooth paths, soft colourful low-contrast tones) before this change is complete. This is checked by review, not by an automated test.

#### Scenario: Look approval
- **GIVEN** the demo garden shown at level 5
- **WHEN** the user compares its screenshot with the pastel look
- **THEN** the user approves the look

### Requirement: Smooth at the default level
On the reference machine (Apple M4, 1400×900 page, 2× pixels), the demo garden (about 40 trees and 2,000 plants) SHALL render at 60 fps at the default level, in every repeated reading. The highest level that does so SHALL be the default. At level 5, the demo garden SHALL render at 30 fps or more. A full garden (the item cap, every cell Grass) SHALL render at 60 fps at level 1.

#### Scenario: Demo garden, default detail
- **GIVEN** the demo garden on the reference machine
- **WHEN** it is shown at the default level
- **THEN** the measured frame rate is 60 fps

#### Scenario: Full garden, low-poly draft
- **GIVEN** a full garden on the reference machine
- **WHEN** it is shown at level 1
- **THEN** the measured frame rate is 60 fps

#### Scenario: Demo garden at level 5
- **GIVEN** the demo garden on the reference machine
- **WHEN** it is shown at level 5
- **THEN** the measured frame rate is at least 30 fps

### Requirement: Stepping stones
From level 2, every Stepping stones ground cell SHALL hold flat 3D stones raised just above the ground, with ground showing in the gaps between them. A cell's stones SHALL depend only on that cell, so painting elsewhere does not move them. At level 1 the cell SHALL be flat stone-grey colour with no 3D stones. Stepping stones grow no grass blades.

#### Scenario: Painting stones
- **GIVEN** Detail is 3
- **WHEN** the user paints Stepping stones across grass
- **THEN** stones appear on the painted cells, ground shows between them, and those cells lose their grass blades

#### Scenario: Stable stones
- **GIVEN** a stepping-stone path at Detail 4
- **WHEN** the user paints Stepping stones on the next cells
- **THEN** the stones already laid keep their place, size and turn

#### Scenario: Level 1
- **WHEN** Detail is 1
- **THEN** stepping-stone cells are flat colour and no 3D stones are drawn

### Requirement: Gravel ground
Gravel ground SHALL read as small grey stones: from level 3 its texture SHALL be speckled with light and dark grains, and below level 3 it SHALL be flat grey colour. Gravel grows no grass blades.

#### Scenario: Gravel at level 3
- **GIVEN** a patch of Gravel at Detail 3
- **WHEN** the ground texture under it is read
- **THEN** neighbouring pixels vary between lighter and darker greys, more than a patch of Path does

### Requirement: New plants and rocks
From level 2, a Fern SHALL be a rosette of arching fronds, a Lavender a clump of narrow leaves under upright purple flower spikes, a Hydrangea a mound of leaves holding round heads of small blue-pink florets, a Boulder one large rounded rock, and a Cairn a stack of flattened stones that shrink toward the top.

#### Scenario: Plants at level 4
- **WHEN** Detail is 4
- **THEN** a Fern shows separate fronds, a Lavender shows purple spikes above green leaves, and a Hydrangea shows heads made of separate florets

#### Scenario: Cairn
- **WHEN** a Cairn is built at any level
- **THEN** it is at least three stones stacked, each narrower than the one below

### Requirement: Broadleaf roots and twigs
From level 2, each broadleaf tree (Phượng, Mai, Đào, Bằng lăng, Đa) SHALL have flared roots spreading from its trunk's base. From level 3, its last branches SHALL grow twigs, and its leaves SHALL hang from twigs and branches as sprays that are darker at the base than at the tip.

#### Scenario: Root flare
- **WHEN** a broadleaf tree is built at Detail 2 or higher
- **THEN** at least four roots spread out from the trunk's base along the ground, inside the tree's footprint

#### Scenario: Leaves on twigs
- **WHEN** a broadleaf tree is built at Detail 3 or higher
- **THEN** every leaf spray's base sits on a twig or branch, and its base is darker than its tip

### Requirement: Leaves flutter
From level 2, the tip of each tree leaf card SHALL move with the breeze on its own while its base stays on the branch, so a crown shimmers rather than bending as one piece. Under reduced motion leaves SHALL NOT move.

#### Scenario: Shimmer
- **GIVEN** a Phượng at Detail 4
- **WHEN** the breeze blows
- **THEN** the tips of its leaf cards move by different amounts, and their bases do not move

#### Scenario: Reduced motion
- **GIVEN** the system asks for reduced motion
- **WHEN** a tree is shown at Detail 4
- **THEN** its leaves do not move

### Requirement: Grass and trees match jx3d
At level 5, a fixed demo garden (a lawn with Phượng, Mai, Đào and Đa) SHALL be approved by the user against the grass and trees of the jx3d reference (thick clumped lawn, olive and ochre colour, shimmering twig-hung leaf sprays, flared roots) before this change is complete. This is checked by review, not by an automated test.

#### Scenario: Look approval
- **GIVEN** the demo garden shown at level 5
- **WHEN** the user compares its screenshot with jx3d's grass and trees
- **THEN** the user approves the look

### Requirement: Broadleaf structure
From level 2, each broadleaf tree's trunk (Phượng, Mai, Đào, Bằng lăng, Đa) SHALL run from the ground to the top of the tree, thick at the base and tapering almost to a point. It SHALL be built of short pieces that change direction from one to the next, with a gentle overall bend, rather than rising as one straight pole. Branches SHALL leave the trunk from part way up, spiralling around it, and each SHALL arch outward and upward in more than one piece. Trees of one species at different spots SHALL NOT all bend the same way. Phượng and Đa SHALL spread wider, relative to their height, than Mai, Đào and Bằng lăng. Level 1 trees are unchanged.

#### Scenario: Taper
- **WHEN** a broadleaf tree is built at Detail 2 or higher
- **THEN** its trunk is at least 1.6 times as wide at the base as where its lowest branch leaves it, and less than a fifth as wide at its top piece as at the base

#### Scenario: Wobble and bend
- **WHEN** a broadleaf tree is built at Detail 2 or higher
- **THEN** its trunk has at least 7 pieces, and some point on it lies off the straight line from base to top by at least 2% and at most 15% of the trunk's height

#### Scenario: Spiral branches
- **WHEN** a broadleaf tree is built at Detail 2 or higher
- **THEN** at least 4 branches leave the trunk, none below 30% of its height, each consecutive pair points at least 90° apart around the trunk, and each branch has 3 pieces

#### Scenario: Bends vary
- **WHEN** the user plants a row of Phượng at Detail 3
- **THEN** neighbouring trunks do not all bend in the same direction

#### Scenario: Species keep their shape
- **WHEN** each broadleaf species is built at Detail 3
- **THEN** the crowns of Phượng and Đa are wider, relative to their height, than the crowns of Mai, Đào and Bằng lăng

#### Scenario: Still fits
- **WHEN** a broadleaf tree is built at any level from 2 to 5
- **THEN** its trunk, roots and crown stay inside its footprint

### Requirement: Calm breeze
At every level, everything that sways (grass sprays, plants, tree trunks and leaf cards) SHALL move gently. The breeze's rolling wave SHALL take at least 5 s per cycle and its tremor at least 2.5 s. A grass spray's tip SHALL move at most 4 cm from rest and a leaf card's tip at most 4 cm relative to its base. The top of a 1 m plant and of a 5 m tree SHALL move at most 7 cm. Reduced motion SHALL still stop all of it.

#### Scenario: Slow wave
- **WHEN** the breeze is sampled at one spot over time
- **THEN** its slow wave repeats no sooner than every 5 s, and its tremor no sooner than every 2.5 s

#### Scenario: Small movement
- **GIVEN** Detail is 3
- **WHEN** the breeze is at its strongest
- **THEN** no grass spray tip is more than 4 cm from rest, no leaf card tip is more than 4 cm from its base, and neither a 1 m plant's top nor a 5 m tree's top is more than 7 cm from rest

#### Scenario: Gusts still travel
- **GIVEN** two points 3 m apart at the same moment
- **WHEN** the breeze is computed for both
- **THEN** they are at different points of the sway

### Requirement: Trunks and breeze approved
A demo garden at level 3, with Phượng, Mai, Đào, Bằng lăng and Đa over a lawn, SHALL be approved by the user before this change is complete. The user checks that the trees read like jx3d's (thick wobbling trunks, spiralling branches, dark streaky bark) and that the breeze looks calm. This is checked by review, not by an automated test.

#### Scenario: Look approval
- **GIVEN** the demo garden shown at level 3
- **WHEN** the user watches it for a few seconds
- **THEN** the user approves the trees and the breeze

### Requirement: Leaves gather in clumps
From level 2, each branch of a broadleaf tree (Phượng, Mai, Đào, Bằng lăng, Đa) SHALL carry one rounded clump of leaf cards. Cards SHALL crowd toward the clump's surface, so it reads as a mass with a leafy edge, and SHALL face out from their clump's centre, so each clump is lit like a ball.

#### Scenario: Cards stay in their clump
- **WHEN** any broadleaf tree is built at Detail 2 to 5
- **THEN** every leaf and blossom card's centre lies within 1.2 clump radii of its own clump's centre

#### Scenario: Leafy edge
- **WHEN** any broadleaf tree is built at Detail 3
- **THEN** at least 70% of its leaf cards lie in the outer half of their clump's radius

#### Scenario: Lit like a ball
- **WHEN** any broadleaf tree is built at Detail 3
- **THEN** at least 90% of its leaf cards have normals pointing away from their own clump's centre

### Requirement: Each species has its own crown shape
From level 2, the leaf cards of each broadleaf species SHALL fill a crown of that species' shape: Phượng a wide, flat-topped umbrella; Đa a broad dome; Bằng lăng an upright oval; Mai a small, open crown; Đào a spreading vase.

#### Scenario: Width over height
- **WHEN** each broadleaf species is built at Detail 3, variants 0 to 3, and the width and height of its leaf cards' extent are averaged
- **THEN** width over height is at least 2.0 for Phượng, at least 1.5 for Đa, at most 1.0 for Bằng lăng, and between 1.0 and 1.6 for Mai and Đào

#### Scenario: Flat top
- **WHEN** a Phượng is built at Detail 3
- **THEN** the leaf cards in the top 20% of its crown's height span at least 60% of its crown's width

#### Scenario: Vase
- **WHEN** a Đào is built at Detail 3
- **THEN** its crown is wider in the upper half of its height than in the lower half

#### Scenario: Open Mai
- **WHEN** the five broadleaf species are built at Detail 3
- **THEN** Mai's clumps are the smallest of the five

### Requirement: Each species has its own leaf
From level 2, each broadleaf species' leaf cards SHALL show a sprig of that species' own leaf, and no two species SHALL share a leaf shape. Phượng's leaf is twice divided into tiny leaflets; Mai's is oval with a finely toothed edge; Đào's is long, narrow and pointed; Bằng lăng's is large and oblong; Đa's is a thick oval ending in a short point.

#### Scenario: Shapes differ
- **WHEN** the five broadleaf species are built at Detail 2 and at Detail 5
- **THEN** each species' leaf cards all use one shape, and no two species use the same one

#### Scenario: Leaf outlines
- **WHEN** the five species' leaves are drawn
- **THEN** Phượng's sprig has at least 80 leaflets; Mai's leaf is 1.8 to 2.6 times as long as wide, with at least 12 teeth on each side; Đào's is at least 4 times as long as wide; Bằng lăng's is 2 to 2.8 times as long as wide and the largest of the five relative to its card; Đa's is 1.4 to 2 times as long as wide and narrows to a point over its last tenth

### Requirement: Tre grows as an arching clump
From level 2, Tre's canes SHALL rise from a tight base and arch outward toward their tips, and its leaves SHALL droop in sprays of long, narrow leaves from branchlets along the canes' upper two thirds up to their tips, so the clump reads as a fountain.

#### Scenario: Arching canes
- **WHEN** a Tre is built at Detail 2 to 5
- **THEN** every cane's foot lies within 0.35 m of the clump's centre, and its tip lies at least 0.8 m further from the centre than its foot

#### Scenario: Leaves up high
- **WHEN** a Tre is built at Detail 3
- **THEN** at least 90% of its leaf cards have their base above a third of its height, each within 0.05 m of a branchlet or cane

#### Scenario: Bamboo leaf
- **WHEN** a Tre is built at Detail 2 and at Detail 5
- **THEN** its leaf cards all use the `bamboo` shape, a twig of at least 5 leaves, each at least 7 times as long as wide and within 0.7 rad of the twig's direction

### Requirement: Dừa has full, tiered fronds
From level 2, each Dừa frond SHALL be lined along both sides with leaflets hanging in an upturned V. Young fronds SHALL stand up from the crown's middle and old ones droop below it. From level 3, a few dead brown fronds SHALL hang against the trunk.

#### Scenario: Leaflets on both sides
- **WHEN** a Dừa is built at Detail 3
- **THEN** it has at least 190 `palmlet` cards, and each frond has as many on its left as on its right

#### Scenario: Tiers
- **WHEN** a Dừa is built at Detail 3
- **THEN** some green leaflet card reaches at least 0.3 m above the top of the trunk, and some lies at least 1 m below it

#### Scenario: Dead fronds
- **WHEN** a Dừa is built at Detail 3
- **THEN** at least two fronds are brown (hue 25° to 45°) and all of their cards hang below the top of the trunk

#### Scenario: Palm leaflets
- **WHEN** the `palmlet` shape is drawn
- **THEN** it has at least 9 leaflets, each at least 8 times as long as wide, all leaning the same way

### Requirement: Tree shapes approved
The new crowns and leaves SHALL be approved by the user on the gallery and on a garden of the five broadleaf species, Tre and Dừa, at the default level and at level 5, before this change is complete. This is checked by review, not by an automated test.

#### Scenario: Review
- **GIVEN** screenshots of the gallery and of a garden with each broadleaf species, Tre and Dừa, at the default level and at level 5, wide and close up
- **WHEN** the user compares them with the approved mockup
- **THEN** the user approves each tree's shape and leaf
