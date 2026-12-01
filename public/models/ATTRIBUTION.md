# BMW M4 Red Eyes — 3D model attribution

The 3D model was created by [VTDAT23](https://sketchfab.com/VTDAT23).

- Original: [BMW M4 Red Eyes](https://sketchfab.com/3d-models/bmw-m4-red-eyes-d736f41b4123453bae4df68b7b349087)
- License: [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/)
- Changes: The supplied GLB was optimized for the web using glTF Transform (scene flattening and mesh joining, Meshopt compression, texture conversion to WebP). It is shipped in three builds so a phone is never asked to hold the desktop scene in memory:

| file | geometry | textures | GPU texture memory | download |
| --- | --- | --- | --- | --- |
| `m4.glb` | 873k triangles | up to 1024 px | ~113 MB | 6.9 MB |
| `m4-mobile.glb` | 223k triangles | up to 512 px | ~43 MB | 3.0 MB |
| `m4-mini.glb` | 129k triangles | up to 256 px | ~13 MB | 1.8 MB |

  The loading poster and the edge-based outline were derived from the same model. The 41.5 MB source GLB is not part of the working tree; it is kept in the repository history so the builds can be regenerated with `gltf-transform`.
