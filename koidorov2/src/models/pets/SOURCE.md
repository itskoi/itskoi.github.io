# Pet models

Downloaded 2026-12-28 from Mint.gg's free library. Each model is dedicated to the public domain under
[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/), so no attribution is needed.
This note records where the files came from.

| File | Source | Original | Slim |
|---|---|---|---|
| `corgi.glb` | https://mint.gg/free-3d-models/corgi-dog | 1.96 MB, 19,926 tris | 723 KB |
| `retriever.glb` | https://mint.gg/free-3d-models/golden-retriever-dog | 2.07 MB, 19,448 tris | 689 KB |
| `shorthair.glb` | https://mint.gg/free-3d-models/british-shorthair-cat | 2.49 MB, 19,608 tris | 675 KB |

Each original is a single unrigged mesh: Y up, about 1.9 m long along z, nose toward +z. It has
2048 px baseColor, metallicRoughness and normal JPEGs. The garden's Lambert material draws only the
base colour, so the slim file keeps position, normal, uv, indices and that one texture, resized
to 1024 px:

```sh
curl -sSLO https://mint.gg/free-3d-models/download/corgi-dog.glb
bunx @gltf-transform/cli resize corgi-dog.glb corgi.r.glb --width 1024 --height 1024
python3 -I slim.py corgi.r.glb corgi.glb
```

The same steps apply to `golden-retriever-dog` → `retriever` and `british-shorthair-cat` → `shorthair`.
