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
At level 1 every model SHALL keep the same shape and triangle count as before the garden-detail change, coloured with the garden-look palette, Grass ground SHALL be flat colour with no blades, ground borders SHALL follow the square cells, including borders between painted ground and bare cells, and there SHALL be no shadows or ground shade.

#### Scenario: Lowest detail
- **WHEN** Detail is 1
- **THEN** each model has the same shape and triangle count as the pre-change model, and no grass blades, curved borders, shade or shadows are drawn

#### Scenario: Back to level 1
- **GIVEN** Detail is 1
- **WHEN** the user moves Detail to 5 and back to 1
- **THEN** the garden is drawn exactly as it was before the move

#### Scenario: Painted patch at level 1
- **GIVEN** Detail is 1 and a new garden
- **WHEN** the user paints a diagonal Path stroke
- **THEN** the path's edge against bare cells steps along the square cells

### Requirement: Models gain detail with the level
Every model (plants, trees, decorations, animals, and the growing tree beside the timer) SHALL have at least as many triangles at each level as at the level below, and more at level 5 than at level 1. At every level a model SHALL stay coloured, upright and inside its footprint.

#### Scenario: Feather grass at level 5
- **WHEN** Detail goes from 1 to 5
- **THEN** a Feather grass tuft has more blades, and each blade bends in more than one segment

#### Scenario: Every model fits
- **WHEN** any model is built at any level from 1 to 5
- **THEN** it stands on the ground, within its footprint radius and height

### Requirement: Trees branch and leaf out
From level 2, each broadleaf tree (Phượng, Mai, Đào, Bằng lăng, Đa) SHALL be a trunk that runs up its middle with branches spiralling off it and leaves along their outer parts; Thông a straight trunk with whorls of flat needle shelves; Dừa a curved, ringed trunk under a crown of fronds; Tre a clump of jointed canes. Each level SHALL have at least as many branches and more leaves than the level below. Trees of one species placed at different spots SHALL NOT all share one shape.

#### Scenario: Species at level 5
- **WHEN** Detail is 5
- **THEN** a Phượng shows feathery leaves and orange flower clusters, a Mai shows yellow blossoms, a Đào shows pink blossoms, a Bằng lăng shows purple blossoms, an Đa shows a wide dark crown with roots hanging from its branches, a Thông shows a cone of layered needle shelves, a Dừa shows a curved trunk under a crown of fronds, and a Tre shows jointed canes with narrow leaves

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
From level 2 up, every Grass ground cell SHALL grow grass sprays spread across the cell around one or more clump centres, each spray a cut-out showing a fan of blades that leans out from its own clump's centre, and each level SHALL grow more sprays than the level below. Other grounds SHALL grow none. Spray tips SHALL sway with a breeze that rolls across the garden while their roots stay still, and SHALL stand still under reduced motion.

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
- **THEN** each spray belongs to one of the cell's clump centres and is turned to face away from it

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
From level 3, the border between two different grounds SHALL be drawn as a smooth curve rather than square cell steps, and so SHALL the border between painted ground and bare cells. Painting and erasing SHALL still change whole cells as the garden-painting capability says.

#### Scenario: Diagonal path
- **GIVEN** Detail is 3
- **WHEN** the user paints a diagonal Path stroke across grass
- **THEN** the path shows as a curved band, not a staircase

#### Scenario: Diagonal path on bare cells
- **GIVEN** Detail is 3 and a new garden
- **WHEN** the user paints a diagonal Path stroke
- **THEN** the path shows as a curved band against the grid, not a staircase

### Requirement: Ground shade under plants
From level 3, painted ground SHALL be a little darker under each plant and tree, and the shade SHALL follow the garden as items are added, moved and removed. Bare cells SHALL show no shade.

#### Scenario: Moving a tree
- **GIVEN** Detail is 3
- **WHEN** the user moves a tree
- **THEN** the dark patch moves with it and none is left at the old spot

#### Scenario: Tree on bare cells
- **GIVEN** Detail is 3 and a new garden
- **WHEN** the user places a tree
- **THEN** the cells round it still show plain paper and grid lines

### Requirement: Shadows
From level 4, the sun SHALL cast soft shadows from every item onto painted ground, and tree shadows SHALL show gaps between leaves. Bare cells SHALL show no shadows. Levels 1 to 3 SHALL cast no shadows.

#### Scenario: Raising to level 4
- **GIVEN** a tree in an open spot of grass at Detail 3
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

### Requirement: Garden trees at every level
Each of the eleven garden trees (Snowy mespilus, West Himalayan birch, Paperbark maple, Crab apple, Katsura tree, Persian ironwood, Rowan, Scots pine, Cabbage tree, Canary Island date palm, Screw pine) SHALL have a model at every Detail level: a simple low-poly draft at level 1, and from level 2 four different shapes that gain leaves as the level rises. Each SHALL stand upright inside its footprint, between 2.5 m and 5 m tall, with Scots pine the tallest and Snowy mespilus the shortest.

#### Scenario: Every level
- **WHEN** each garden tree is built at Detail 1 to 5
- **THEN** it has coloured geometry, stands on the ground and lies inside its footprint, and from Detail 2 its four shapes differ and each level has more leaf cards than the one below

#### Scenario: Sizes in order
- **WHEN** the eleven garden trees are built at Detail 3
- **THEN** every one is 2.5 to 5 m tall, Scots pine is the tallest and Snowy mespilus the shortest

### Requirement: Garden broadleaf trees grow clump crowns
From level 2, the seven broadleaf garden trees (Snowy mespilus, West Himalayan birch, Paperbark maple, Crab apple, Katsura tree, Persian ironwood, Rowan) SHALL carry one rounded clump of leaf cards per branch, as the timer's broadleaf trees do, with leaves hanging from twigs from level 3. Each SHALL have its own trunk form: several stems, a low fork, or one near-straight trunk.

#### Scenario: Clumps
- **WHEN** a broadleaf garden tree is built at Detail 3
- **THEN** every card's base lies within 1.2 radii of its clump's centre, at least 70% of its leaf cards lie in the outer half of their clump, and at least 90% face away from their clump's centre

#### Scenario: On twigs
- **WHEN** a broadleaf garden tree is built at Detail 3 to 5
- **THEN** every leaf card's base sits on a twig or branch

#### Scenario: Trunk forms
- **WHEN** each broadleaf garden tree is built at Detail 2 to 5
- **THEN** Snowy mespilus and Persian ironwood have at least three separate stems leaving the ground; Paperbark maple and Crab apple have one trunk that forks into at least two limbs below 1 m; West Himalayan birch, Katsura tree and Rowan have one trunk whose top lies within 0.35 m of straight above its foot

#### Scenario: Trunk forms vary
- **WHEN** a Snowy mespilus, a Persian ironwood, a Paperbark maple or a Crab apple is built in its four shapes at Detail 3
- **THEN** its stem count or fork height is not the same in all four

### Requirement: Garden tree leaves, bark and flowers
From level 2, the broadleaf garden trees SHALL show their own leaf and bark: Katsura tree a round, heart-shaped leaf; Paperbark maple a leaf of three leaflets and cinnamon-red bark; West Himalayan birch a small toothed leaf and white bark; Rowan a leaf of leaflets in a row. Snowy mespilus SHALL flower white, Crab apple pink, and Rowan in white flower heads.

#### Scenario: Leaf outlines
- **WHEN** the new leaves are drawn
- **THEN** the heart leaf is 0.85 to 1.2 times as long as wide with a notch at its base; the three-part leaf has three leaflets from one point; the toothed leaf is 1.3 to 1.9 times as long as wide with at least 8 teeth on each side; the row leaf has at least 11 leaflets, in pairs along a stalk with one at its tip; the needle twig has at least 20 needles along a stalk

#### Scenario: Bark
- **WHEN** a West Himalayan birch and a Paperbark maple are built at Detail 3 without baked shade
- **THEN** most of the birch's bark has lightness at least 0.75, and most of the maple's bark has a hue of 5° to 25° and saturation at least 0.4

#### Scenario: Flowers
- **WHEN** a Snowy mespilus, a Crab apple and a Rowan are built at Detail 5
- **THEN** each shows flower cards: white (lightness at least 0.85) on the Snowy mespilus and the Rowan, pink (hue 330° to 360° or 0° to 10°) on the Crab apple

### Requirement: Pines grow layered needle shelves
From level 2, Thông and Scots pine SHALL each be a straight trunk with whorls of limbs, each limb carrying flat shelves of needle twigs, with the lower trunk bare. Thông SHALL be a layered cone. Scots pine SHALL have a rounded, uneven crown, and its trunk SHALL turn orange in its upper part.

#### Scenario: Straight trunk
- **WHEN** a Thông or a Scots pine is built at Detail 2 to 5
- **THEN** the top of its trunk lies within 0.2 m of straight above its foot

#### Scenario: Bare lower trunk
- **WHEN** a Thông or a Scots pine is built at Detail 2 to 5
- **THEN** no needle card lies below 20% of a Thông's height or below 40% of a Scots pine's

#### Scenario: Flat shelves
- **WHEN** a pine's needle shelf is built
- **THEN** its needle cards' bases rise less than 0.4 times as far as they spread across

#### Scenario: Thông cone
- **WHEN** a Thông is built at Detail 2 to 5
- **THEN** its needles reach furthest from the trunk in the lower half of its height, and those in the top 25% reach at most 0.85 times as far

#### Scenario: Scots pine crown
- **WHEN** a Scots pine is built at Detail 2 to 5
- **THEN** its needles in the top 25% of its height reach at least 0.8 times as far from the trunk as its furthest needles

#### Scenario: Orange upper bark
- **WHEN** a Scots pine is built at Detail 3
- **THEN** most of its bark above 60% of its height has a hue of 15° to 35°, and most below 30% is darker

### Requirement: Canary Island date palm
From level 2, Canary Island date palm SHALL have a thick, straight trunk with a swollen knob of leaf bases at its top, under a round crown of long, arching fronds.

#### Scenario: Thick, straight trunk
- **WHEN** a Canary Island date palm and a Dừa are built at Detail 3
- **THEN** the date palm's trunk is at least 1.5 times as thick as Dừa's at the foot, and its top lies within 0.15 m of straight above its foot

#### Scenario: Round crown
- **WHEN** a Canary Island date palm is built at Detail 3
- **THEN** it has at least 24 green fronds, and every green leaflet card lies within 1.5 m above or below the top of the trunk

### Requirement: Rosette trees
From level 2, Cabbage tree and Screw pine SHALL each have a trunk that forks like a candelabra, each branch tip carrying a tuft of long, arching strap leaves. Cabbage tree SHALL have dead leaves hanging below each tuft. Screw pine SHALL stand on bowed stilt roots.

#### Scenario: Leaf tufts
- **WHEN** a Cabbage tree or a Screw pine is built at Detail 3
- **THEN** its trunk forks into at least three branch tips, and each tip carries a tuft of leaves at least 0.5 m long, each leaf starting within 0.1 m of the tip

#### Scenario: Dead leaves
- **WHEN** a Cabbage tree is built at Detail 3 to 5
- **THEN** brown leaves hang below each green tuft

#### Scenario: Stilt roots
- **WHEN** a Screw pine is built at Detail 2 to 5
- **THEN** at least four roots run from its trunk down to the ground, each reaching the ground at least 0.3 m from the trunk's foot

### Requirement: Garden trees approved
The eleven garden trees and the redrawn Thông SHALL be approved by the user on the gallery, at the default level and at level 5, before this change is complete. This is checked by review, not by an automated test.

#### Scenario: Review
- **GIVEN** screenshots of the gallery with all nineteen trees at the default level and at level 5, wide and close up
- **WHEN** the user compares them with the approved mockup
- **THEN** the user approves each garden tree's shape, bark, leaf and flowers, and Thông's shape

### Requirement: Leaves show veins
From level 2, each leaf blade in the leaf texture at least 10 px wide SHALL show a midrib and two halves of different shade. Blades at least 18 px wide and less than four times as long as wide SHALL also show side veins. Smaller blades stay plain. The veins SHALL be drawn into the leaf texture, adding no per-frame cost.

#### Scenario: Broad leaves
- **WHEN** the oval, oblong, ficus, heart, toothed and three-leaflet sprigs are laid out
- **THEN** every blade has a midrib from base to tip, at least 3 side veins per half that stay inside its outline, and two halves whose shades differ by at least 6 grey levels

#### Scenario: Narrow leaves
- **WHEN** the lance, bamboo and palm-leaflet sprigs are laid out
- **THEN** every blade has a midrib and two halves of different shade, and no side veins

#### Scenario: Tiny leaflets stay plain
- **WHEN** the feather, row-of-leaflets and needle sprigs are laid out
- **THEN** no blade narrower than 10 px has a midrib or side veins

### Requirement: Fern and grass leaves
The fern's frond SHALL be a stalk carrying leaflets that taper toward its tip, each leaflet lobed along its edges. Each lawn grass blade SHALL have a lighter line down its centre.

#### Scenario: Fern frond
- **WHEN** the frond is laid out
- **THEN** it has at least 12 leaflet pairs, each pair no longer than the pair below it, and each leaflet has at least 3 lobes per side

#### Scenario: Grass blade
- **WHEN** the lawn tuft is laid out
- **THEN** every blade has a centre line lighter than the blade

### Requirement: Colourful border plants
At every level, each of the nine border plants (Hardy geranium, Heuchera, Black-eyed Susan, Salvia, Yarrow, Sedum, Red hot poker, Verbena, Daisy) SHALL show its own flower colour over its own form. From level 2 they SHALL be built from the leaf texture's shapes, with baked shade, like the other plants.

#### Scenario: Flower colours
- **WHEN** each border plant is built at Detail 3
- **THEN** it holds its flower colour: blue-violet for Hardy geranium and Salvia, pink for Heuchera and Sedum, golden yellow for Black-eyed Susan, cream for Yarrow, red and yellow for Red hot poker, purple for Verbena, and white with a yellow eye for Daisy

#### Scenario: Heuchera's leaves
- **WHEN** Heuchera is built at Detail 3
- **THEN** its leaves are plum-purple (hue 300° to 350°), not green

#### Scenario: Forms
- **WHEN** Detail is 3
- **THEN** Hardy geranium is a low leafy mound, Black-eyed Susan shows daisies with dark centres, Salvia upright spikes, Yarrow flat plates, Sedum a fleshy clump under flat heads, Red hot poker torches on tall stems, Verbena small heads on tall, airy stems, and Daisy flat white daisies

#### Scenario: Low, mid and tall
- **WHEN** the border plants' footprints are compared
- **THEN** Hardy geranium and Heuchera are no taller than 0.5 m, and Red hot poker and Verbena are taller than 1 m

#### Scenario: Like the other plants
- **WHEN** each border plant is built at every level from 1 to 5
- **THEN** it is coloured, upright and inside its footprint, as the existing plants are

### Requirement: Finer bed grasses
From level 2, Blue fescue, Feather grass and Fountain grass SHALL be built from fine, arching blades, more of them than before at each level. Feather grass SHALL carry upright plumes on thin stems standing above its blades, and Fountain grass SHALL carry plumes that lean out on arching stems.

#### Scenario: Finer and fuller
- **WHEN** the three grasses are built at Detail 3
- **THEN** each has at least 50 blades, and no blade is wider than 0.024 m at its base (the old blades were 0.036 m)

#### Scenario: Plumes
- **WHEN** Feather grass and Fountain grass are built at Detail 3
- **THEN** Feather grass's plumes start, on average, above the tips of its blades, and Fountain grass's plumes lean further from upright than Feather grass's

### Requirement: A denser, lower lawn
From level 2, each Grass cell SHALL grow twice as many sprays as before, each no taller than 0.2 m, spread over the whole cell and kept inside it. Each spray SHALL show at least 14 fine blades. From level 3, the Grass ground between sprays SHALL carry a fine grain and soft patches of lighter and darker olive, not one flat tone. The demo garden SHALL still meet "Smooth at the default level".

#### Scenario: Twice as dense
- **WHEN** the lawn is laid out at each level from 2 to 5
- **THEN** each Grass cell grows twice the sprays it grew before (10, 18, 26 and 34), and each level still grows more than the level below

#### Scenario: Inside the cell
- **WHEN** a Grass cell's sprays are laid out at Detail 5
- **THEN** every spray stands inside that cell, and the sprays reach into all four quarters of it

#### Scenario: Low sprays
- **WHEN** a lawn spray is built
- **THEN** it stands no taller than 0.2 m

#### Scenario: Fine blades
- **WHEN** the lawn tuft is laid out
- **THEN** it has at least 14 blades, each narrower than the old tuft's blades

#### Scenario: Grain on the grass ground
- **GIVEN** a large Grass patch at Detail 3
- **WHEN** the ground texture is built
- **THEN** neighbouring pixels of grass vary in brightness, and the patch holds both lighter and darker areas than its average

### Requirement: Tropical plants
At every level, each of the seven tropical plants (Monstera, Anthurium, Alocasia, Caladium, Calathea, Bird of paradise, Banana) SHALL show its own leaf colour and form. From level 2 its leaves SHALL be cut-out leaf cards in its own leaf shape, with baked shade, like the other plants.

#### Scenario: Colours
- **WHEN** each tropical plant is built at Detail 3
- **THEN** Anthurium shows red spathes (hue 345° to 10°) with yellow spikes, Caladium shows pink leaf middles (hue 320° to 360°) over green edges, Bird of paradise shows orange (hue 20° to 40°) and blue (hue 200° to 250°) flower cards, and every other leaf is green

#### Scenario: Dark and light greens
- **WHEN** the leaves of Alocasia, Monstera and Banana are compared at Detail 3
- **THEN** Alocasia's are the darkest and Banana's the lightest

#### Scenario: Forms
- **WHEN** Detail is 3
- **THEN** Monstera's leaves stand out from its centre on stalks, Alocasia's and Bird of paradise's leaves are held upright on tall stalks, and Banana's leaves all start above a bare trunk at least 1 m tall

#### Scenario: Low, mid and tall
- **WHEN** the tropical plants' footprints are compared
- **THEN** Caladium, Anthurium and Calathea are no taller than 0.6 m, Monstera, Alocasia and Bird of paradise stand between 0.9 m and 1.4 m, and Banana is taller than 2 m

#### Scenario: Like the other plants
- **WHEN** each tropical plant is built at every level from 1 to 5
- **THEN** it is coloured, upright and inside its footprint, as the existing plants are

### Requirement: Tropical leaf shapes
The leaf texture SHALL hold four tropical leaf shapes, drawn like the other leaves: a Monstera leaf split from its edge and holed near its midrib; an arrow leaf with lobes reaching back past its stalk and pale veins that stand out strongly; an oval leaf banded light and dark along its midrib; and a long paddle leaf with fine side veins.

#### Scenario: Monstera holes and splits
- **WHEN** the Monstera leaf is drawn
- **THEN** it has see-through holes enclosed by leaf, and see-through slits that run in from its edge toward the midrib

#### Scenario: Arrow lobes and veins
- **WHEN** the arrow leaf is drawn
- **THEN** its lobes reach below the point where the stalk meets the leaf, and its veins are at least twice as far above the blade's grey as the existing leaves' veins

#### Scenario: Bands
- **WHEN** the banded leaf is sampled along a line beside its midrib, from base to tip
- **THEN** its grey turns from lighter to darker and back at least three times

#### Scenario: Paddle
- **WHEN** a Banana or Bird of paradise leaf is built at Detail 3
- **THEN** it shows the paddle leaf at least 2.5 times as long as it is wide, and the paddle carries side veins

#### Scenario: Existing shapes unchanged
- **WHEN** the texture is drawn with the new shapes
- **THEN** every existing shape is drawn exactly as before

### Requirement: Pond surface
From level 3, Water SHALL read as a pond sitting a little below the ground: a soft band of dark wet earth SHALL run along its edge, and the water SHALL shade from muddy olive shallows by the bank to deep teal toward its middle. Water against bare cells SHALL end at the cut-out with no bank. Levels 1 and 2 SHALL keep Water flat blue. Water grows no grass blades.

#### Scenario: Bank and depth
- **GIVEN** a pond four cells across, surrounded by grass, at Detail 3
- **WHEN** the ground texture is read from the bank to the pond's middle
- **THEN** it passes from dark earth to an olive shallow to a teal middle that is darker than the shallow

#### Scenario: Level 2
- **WHEN** Detail is 2
- **THEN** Water cells are flat blue with no bank

### Requirement: Pond light and ripples
From level 3, the pond SHALL catch a pale sheen of the sky, stronger the lower the camera looks across it, and SHALL carry faint wavelets and a few small twinkles that drift slowly across it, the slowest taking at least 4 s to repeat. The sheen, wavelets and twinkles SHALL fade out over the bank band. Under reduced motion the surface SHALL be still.

#### Scenario: Moving water
- **GIVEN** a pond at Detail 3
- **WHEN** the same patch of water is read twice, 1 s apart
- **THEN** its brightness has changed

#### Scenario: Reduced motion
- **GIVEN** the system asks for reduced motion
- **WHEN** the same patch of water is read twice, 1 s apart
- **THEN** its brightness is the same

### Requirement: Lily pads
From level 3, some Water cells whose eight neighbours are all Water SHALL hold a cluster of two to five floating lily pads of different sizes, each a notched round leaf. About a third of the pads SHALL carry a cupped water lily, white or pink, with a yellow centre. A cell's pads SHALL depend only on that cell, so painting elsewhere does not move them. Below level 3 there SHALL be none.

#### Scenario: Open water
- **GIVEN** a pond five cells across at Detail 4
- **WHEN** the garden is drawn
- **THEN** pads float only on cells away from the bank, and some carry a flower

#### Scenario: Stable pads
- **GIVEN** a pond at Detail 3
- **WHEN** the user paints Water on cells away from it
- **THEN** the pads already shown keep their place

### Requirement: Bank planting and pebbles
From level 3, Water cells that touch painted non-water ground SHALL be edged by a loose scatter of pebbles on some of those sides, and SHALL grow clumps of sedge, yellow flag iris or bulrush in patches about three cells long, with open bank between patches. Bank plants SHALL sway with the breeze and stand still under reduced motion. A cell's pebbles and plants SHALL depend only on that cell and which of its neighbours are painted ground. Below level 3 there SHALL be none.

#### Scenario: A pond's edge
- **GIVEN** a pond in grass at Detail 3
- **WHEN** the garden is drawn
- **THEN** pebbles and bank plants appear only on cells along its edge, and some stretches of edge have no plants

### Requirement: Songbird model
The songbird SHALL be a robin about 14 cm long: a rounded body with an olive-brown back, an orange face and breast, a cream belly, a short dark beak, two wings and a tail. It SHALL have a level-1 draft, gain detail with the level, and have its head, wings and legs separate from its body so they can move.

#### Scenario: Robin size and colours
- **WHEN** the songbird is built at Detail 3
- **THEN** it is 12 to 16 cm long, its breast is orange and its back brown

### Requirement: Butterfly model
The butterfly SHALL be about 11 cm across, with a slender body, antennae and two pairs of wings painted with veins and markings in one of four kinds chosen by its seed: monarch, swallowtail, cabbage white or blue. It SHALL have a level-1 draft, gain detail with the level, and have its wings separate from its body so they can move.

#### Scenario: Wingspan
- **WHEN** the butterfly is built at any level
- **THEN** its wingspan is 9 to 12 cm

#### Scenario: Four kinds
- **WHEN** butterflies are placed with many different seeds
- **THEN** all four kinds appear

### Requirement: Songbirds and butterflies leave no ground shade
Songbirds and butterflies SHALL NOT darken the ground under the spot they were placed, since they move away from it. The corgi's ground shade SHALL stay as it is, and the golden retriever and British shorthair SHALL shade the ground the way the corgi does.

#### Scenario: A placed songbird
- **GIVEN** Detail is 3
- **WHEN** the user places a songbird on grass
- **THEN** the ground texture is the same as before it was placed

#### Scenario: A placed cat
- **GIVEN** Detail is 3
- **WHEN** the user places a British shorthair on grass
- **THEN** the ground under its placed spot is darker than before it was placed

### Requirement: Pets drawn from source models
From Detail 2, the Corgi, Golden retriever and British shorthair SHALL each be drawn from its source model with its painted coat: the corgi orange and white, the retriever golden, the cat as set out below. Each SHALL be one mesh, the same at every level from 2 to 5, and SHALL face +x at rest like the other animals.

#### Scenario: Corgi from level 2
- **GIVEN** a Corgi in the garden
- **WHEN** Detail moves from 1 to 2
- **THEN** the corgi is drawn from its source model, with more triangles than its level-1 draft

#### Scenario: Same model above level 2
- **WHEN** a pet is built at Detail 2 and at Detail 5
- **THEN** both have the same triangle count

### Requirement: Pets keep a level-1 draft
Each pet SHALL have a level-1 draft built from simple solids. The corgi's draft SHALL be the corgi model as it was before this change. The retriever's draft SHALL be golden and larger than the corgi's, and the cat's draft SHALL be dark and smaller than the corgi's.

#### Scenario: Corgi draft unchanged
- **WHEN** the corgi is built at Detail 1
- **THEN** it has the same shape and triangle count as before this change

### Requirement: Pet sizes
The pets SHALL be drawn at real sizes, measured nose to tail tip along the ground: the corgi 0.65 to 0.85 m, the golden retriever 1.0 to 1.25 m, the British shorthair 0.45 to 0.65 m. Each SHALL stand on the ground, inside its footprint radius and height.

#### Scenario: Retriever is the largest pet
- **WHEN** the three pets are built at Detail 3
- **THEN** each length is within its range, and the retriever is longer than the corgi, which is longer than the cat

### Requirement: The British shorthair has black fur
The British shorthair's coat SHALL be black: its fur SHALL be near-grey (HSL saturation at most 0.15) with lightness between the palette's floor (0.2) and 0.32. The shading in the fur texture SHALL still show. Its eyes SHALL stay copper (hue 15° to 45°).

#### Scenario: A black cat
- **WHEN** the cat's coat is sampled across its body at Detail 3
- **THEN** every fur sample is near-grey with lightness from 0.2 to 0.32, and the samples are not all the same lightness

#### Scenario: Copper eyes
- **WHEN** the cat's eye texels are sampled
- **THEN** their hue is between 15° and 45°

### Requirement: Pet models load when needed
A pet's source model SHALL be fetched only when it is needed: when that pet is in the garden at Detail 2 or above, or when its avatar is drawn. Until the model has arrived, and for good if it fails to load, the pet SHALL be drawn as its draft (the level-1 solids, bevelled from Detail 3). A garden with no pets SHALL fetch no pet model.

#### Scenario: No pets, no fetch
- **GIVEN** a garden with no pets at Detail 3
- **WHEN** the page loads
- **THEN** no pet model is requested

#### Scenario: Model fails to load
- **GIVEN** a Golden retriever in the garden at Detail 3
- **WHEN** its model cannot be fetched
- **THEN** the retriever is still drawn, as its draft, and still wanders
