# Raw inputs

Place these two original downloads directly in this folder:

| File | Download | Role |
|---|---|---|
| `130587_00_1.zip` | [GA IOCG assessment archive](https://d28rz98at9flks.cloudfront.net/130587/130587_00_1.zip) | Input geological rasters, metadata, and separate GA expert maps. |
| `149917_01_1.xlsx` | [GA deposit workbook, Appendix A](https://d28rz98at9flks.cloudfront.net/149917/149917_01_1.xlsx) | Deposit locations and classes for labels and post-score distance filters. |

Alternatively, from the repository root:

```bash
python geomine.py pipeline --download
```

`--download` obtains missing originals. Without it, the pipeline expects local inputs and
reports missing files. The historical archive location `data/raw/zip/130587_00_1.zip` is
also accepted. Do not download another copy when that file is already present. The pipeline
preserves the originals and creates or reuses the extracted `TISA_IOCG_Prospectivity/` tree.

The brief advertises approximately 98 MB for the ZIP and 1 MB for the workbook. The official
outer archive expands to about 5.0 GB and includes two nested ZIPs containing TIFF and
Shapefile counterparts. The pipeline prepares those too, preserving all originals; the
observed raw tree including archives is about 5.3 GB. Allow additional room for the
environment, containers, processed outputs, and versioned bundles. Download size does not
describe peak RAM use. [Current execution evidence](../../docs/engineering/VERIFICATION.md).

## Input rules

- Keep filenames intact, including the workbook suffix. A browser download such as
  `149917_01_1(1).xlsx` must be intentionally identified and copied to the expected filename.
- Keep complete `.gdb` directories and raster/shapefile sidecars together. Never rename their
  internal files, flatten the archive, or use a partial geodatabase as a source.
- Preserve genuine raster zeros and NoData. GA component/final maps are comparison-only.
- Raw inputs are not checked into Git or baked into the application image. The pipeline
  writes checksums and derived artifacts in separate locations.

[Dataset lineage](../../docs/data/DATA_LINEAGE.md) ·
[Historical detailed raw-data guide](../../docs/data/archive/RAW_README_BEFORE_ORGANIZATION.md) ·
[Setup prompt](../../.agents/prompts/setup/00-complete-setup.md)

Contains data from Geoscience Australia, licensed under CC BY 4.0.
