# Keeps one mesh's position, normal, uv and indices and its base-colour image; drops every other
# texture, so the garden fetches only what its Lambert material draws. Run with python3 -I.
import json, struct, sys

src, dst = sys.argv[1], sys.argv[2]
b = open(src, 'rb').read()
n = struct.unpack_from('<I', b, 12)[0]
j = json.loads(b[20:20 + n])
binary = b[20 + n + 8:]
prim = j['meshes'][0]['primitives'][0]
base = j['textures'][j['materials'][prim['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']

out, views, accessors, seen = bytearray(), [], [], {}
def view(i):
    if i in seen: return seen[i]  # interleaved attributes share one view
    v = j['bufferViews'][i]
    while len(out) % 4: out.append(0)
    start = v.get('byteOffset', 0)
    nv = {k: v[k] for k in ('byteLength', 'byteStride', 'target') if k in v}
    nv.update(buffer=0, byteOffset=len(out))
    out.extend(binary[start:start + v['byteLength']])
    views.append(nv)
    seen[i] = len(views) - 1
    return seen[i]
def accessor(i):
    a = dict(j['accessors'][i])
    a['bufferView'] = view(a['bufferView'])
    accessors.append(a)
    return len(accessors) - 1

attrs = {k: accessor(prim['attributes'][k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0')}
indices = accessor(prim['indices'])
image = dict(j['images'][base]); image['bufferView'] = view(image['bufferView'])
while len(out) % 4: out.append(0)
g = {
    'asset': {'version': '2.0', 'generator': 'koidorov2 slim.py'},
    'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}],
    'meshes': [{'primitives': [{'attributes': attrs, 'indices': indices, 'material': 0}]}],
    'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0}}],
    'textures': [{'source': 0}], 'images': [image],
    'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(out)}],
}
text = json.dumps(g, separators=(',', ':')).encode()
text += b' ' * (-len(text) % 4)
total = 12 + 8 + len(text) + 8 + len(out)
open(dst, 'wb').write(struct.pack('<III', 0x46546C67, 2, total) + struct.pack('<II', len(text), 0x4E4F534A) + text + struct.pack('<II', len(out), 0x004E4942) + out)
