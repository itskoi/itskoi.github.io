# Design

## Approaches

1. **Tiling detail textures read in the materials (chosen).** Five 2.56 m tiles (soil, path, gravel, stone, wood) hold slope, brightness and warmth. Sharp close up, and mipmaps fade them from afar, so nothing shimmers. Costs a few texture reads a pixel.
2. **A finer ground texture.** Pebbles need about 3 mm a pixel; over 32 m that is over 10,000 pixels a side, redrawn on each stroke. Too big.
3. **Real geometry for pebbles and crumbs.** Best up close, but far too many instances for 60 fps. Kept only for a few loose pebbles.

## Decisions

- **Tiles are made in a worker.** They take most of a second, which would freeze the page. Until they arrive a one-pixel neutral tile stands in, so the garden shows at once in plain colours.
- **`groundPixels` returns a mask** (red soil, green path and stepping-stone grit, blue gravel) from the same weights that round the borders.
- **Two turned copies of a tile swap over a few metres**, so no repeat lines up.
- **Decorations are textured from three sides by position**, so they need no texture coordinates. A `grain` value on each vertex says stone, lit stone, wood along x, wood along y, or plain.
- **The lantern uses no real light.** A disc multiplies the ground under it, so pebbles stay visible, and a halo faces the camera. One draw call each, however many lanterns. It must leave the canvas's alpha alone, because cut-out leaves leave it partly see-through.
- **A `plain` material** replaces borrowing the Rocks material for lily pads and pebbles.
