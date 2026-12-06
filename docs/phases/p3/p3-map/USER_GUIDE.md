# GeoMine Explorer user guide

GeoMine Explorer places your existing IOCG evidence table back on a map. Each square represents one 5 km analysis cell. Selecting a cell reveals its stored E2 score and the geological criteria that produced it. Moving the map does not train a model or run new ML predictions.

## Open the prebuilt website

Unzip `geomine-phase3-map.zip` and open a terminal in its `geomine-phase3-map` folder. With Python 3 already installed, run:

```bash
python3 -m http.server 5173 --bind 127.0.0.1 --directory frontend/dist
```

Open <http://127.0.0.1:5173>. Keep the terminal running; use Ctrl+C when finished. On Windows, `py -m http.server 5173 --bind 127.0.0.1 --directory frontend/dist` is equivalent if the Python launcher is installed. Double-clicking `index.html` is not supported because the app loads local data through HTTP.

The included build opens in **Snapshot** mode and can be used without internet access after extraction. There is no map-provider account or API key to configure. See [LOCAL_RUN.md](LOCAL_RUN.md) for source editing and API mode.

## Grounded Analyst in API mode

When the Vite app is running in API mode, the same ten examples and the free-text composer send
their question, frozen selected-cell context and provider choice to `POST /ask`. The response
shows the actual provider, grounding status, tool evidence and map-focus actions. Select
**Automatic** to prefer Groq only when a backend key exists and otherwise try Ollama, **Local
Ollama** for explicit local mode, or **Verified API** for deterministic answers without model
inference. If a model is unavailable or its selection fails validation, the service returns a
labelled verified deterministic fallback. Snapshot mode never silently calls the live route.

For local mode, run `ollama serve` in another terminal and install `qwen3:1.7b` if absent. The
current verification found the model installed and reachable; strict grounding rejected its
answer-selection output, so the observed local responses used the verified fallback. Groq was
not tested because no key was configured. See the [Phase 4 verification report](../p3-analyst/PHASE4_TEST_REPORT.md).

## A four-minute walkthrough

1. **Orient yourself.** Open Explore. The extent shows the complete supplied model grid, with a generalized coastline, state boundaries and real town labels. The initial layer is Prospectivity. Read the legend: exact zero has its own colour; an area without a model cell is outside the model's support.
2. **Inspect the Cloncurry example.** Use its named bookmark, or enter latitude `-20.70` and longitude `140.50`. The expected cell is `r-451_c175`. Its score is `0.0 / 100` because the deposition component is zero. Read the explanation before interpreting the other component bars. A valid zero is criterion nonresponse; it does not establish that minerals are absent.
3. **Compare the evidence.** Switch to Source, Energy, Pathway or Deposition. These are separate 0–1 views of the same cells. The map position and cell selection stay in place. Inspect the two criteria for a component, including their values and winning criterion or tied winners.
4. **Open a saved target.** Select an entry in the target list. The map moves to that real cell and loads its current explanation. Read both the supporting evidence and the limiting component. The saved target distance is a post-score exclusion measurement; it did not contribute to the E2 score.
5. **Check what the model establishes.** Open Model and data, then How to read this map. Look at the zero/nonzero distribution and the east/west validation results. The evaluation compares positives with background cells and was inspected during model development. It is not an untouched final test or a discovery success rate.

For the second acceptance example, enter latitude `-19.65` and longitude `134.19`, or use the Tennant Creek bookmark. It selects `r-422_c45`; deposition also limits this cell to zero. The exact bookmarks are test coordinates near the towns, while the cartographic town labels use Natural Earth's source coordinates.

## Explore controls

| Control or view | What it does | How to interpret it |
| --- | --- | --- |
| Prospectivity | Shows stored E2 values from 0 to 100 | Relative geological evidence, not a probability |
| Source | Shows the source component from 0 to 1 | Mantle-conductivity and solid-geology proxy response |
| Energy | Shows the energy component from 0 to 1 | Crustal-tomography and solid-geology proxy response |
| Pathway | Shows the pathway component from 0 to 1 | Mantle-gradient and crustal-conductivity proxy response |
| Deposition | Shows the deposition component from 0 to 1 | Magnetite/hematite inversion proxy response |
| Known IOCG deposits | Toggles actual selected workbook deposit locations | Records, which may share a model cell |
| Positive cell centres | Toggles the centres of cells containing known IOCG labels | Cell labels, distinct from exact deposit positions |
| Latitude and longitude | Looks up the containing analysis cell | WGS84 decimal degrees; southern latitude is negative |
| Saved target row | Moves to the target cell and opens its explanation | A saved filtered candidate, not a drilling recommendation |
| Reset extent | Returns to the complete model region | Does not change scores or filters |

You can use the coordinate fields, bookmarks and target buttons without precise map clicking. All interface controls use visible keyboard focus. On narrow screens the detail area stacks below the map; scroll to read the full explanation.

## Read a selected cell

The four component bars use a 0–1 scale. Each component takes the maximum available value of its two normalized criteria and divides it by 1,000. E2 then takes their geometric mean:

```text
E2 = 100 × (source × energy × pathway × deposition)^(1/4)
```

This multiplicative rule means that a zero component makes E2 zero even when other components are strong. Supporting and limiting evidence are both taken from the project's canonical explanation function. The website displays the stored, validated result; it does not substitute a new scoring rule.

| Detail | Meaning |
| --- | --- |
| Score, for example `84.9 / 100` | Strength of relative evidence under the selected E2 rule |
| Percentile | Position within this dataset's score ranking, with equal scores sharing an average rank |
| Zero-score tie | A zero score has no positive ranking evidence; its roughly 46.15 percentile is a tie convention |
| Criterion available | A valid aggregate criterion value exists for the cell; this is not fractional pixel coverage |
| Missing criterion | The criterion is unavailable, separately from a measured zero |
| Thin coverage: Not assessed | No validated all-feature fractional coverage measurement was supplied |
| GA expert reference | A separate comparison value on its own documented scale; it is not a model input or calibrated E2 equivalent |

The grid contains 30,380 cells. Its 28,040 zero-score cells account for about 92.3% of the map, so a mostly neutral Prospectivity layer is expected. There are 28 selected IOCG workbook records and 25 unique positive serving cells. Multiple records can share one cell, and one audited cell lacks serving support. The remaining cells are **unlabelled**, rather than confirmed deposit-free locations.

## Saved targets and their limits

Snapshot mode contains the verified list **Saved targets — 10 km exclusion, 20 km spacing**, with 20 entries and their original saved ranks. The list was produced using distance from each cell centre to the full set of 1,069 coordinate-valid workbook deposits across commodities. The visible IOCG markers are a different, much smaller subset.

The complete distance table was not included in the input package. Consequently, snapshot mode does not change exclusion distance, change target spacing or run a new regional target search. Where a view filter is provided, it filters only the already saved list and preserves saved rank numbers. A short or empty result is legitimate.

Local API mode supports dynamic target filtering when the original FastAPI service has all its required validated inputs. The saved list and the newer API may choose different members among tied scores because their tie-order rules differ. Neither mode uses distance to modify the geological score.

## Model and data

The selected product is **E2 — expanded geological baseline**, version `phase-b3-v1`. Logistic and bagged-logistic models are development comparisons. GA expert results are a separate expert reference. The east/west folds are spatial evaluations against background cells; AUC is not accuracy, and capture at a given area threshold is a different statistic.

The broader input-raster footprint is the approved study support. It was not clipped back to the historical TISA polygon. Analysis uses the fixed EPSG:3577 equal-area grid with origin `(0, 0)` and 5,000 metre resolution. Cell corners are transformed for browser display. A browser Mercator display does not change the underlying analysis grid.

Workbook coordinates retain the documented **assumed GDA94** interpretation. The datum was not independently confirmed. The map also preserves the uncertainties about criterion provenance, sparse positive labels, geographic subtype differences and unmeasured fractional raster coverage. Snapshot generation time is a build timestamp, not a live observation time.

## Common questions

**Why does the map contain a deposit beside a zero-score cell?** The model uses limited geological proxies and a zero-veto geometric mean. Known mineralization and proxy nonresponse can coexist. The zero score is a model result to investigate, not evidence that the deposit is wrong.

**Why is an actual deposit outside the coloured grid?** The deposit overlay and serving support are distinct. One of the audited deposit cell IDs is outside valid serving support; selecting outside support should show that no model cell is available.

**Why are coastlines simple when zoomed in?** The bundled Natural Earth map is generalized regional context. It is not a street, terrain or detailed geological basemap.

**Why does a coordinate fail?** Invalid values are rejected. A valid coordinate can also be outside model support. Check the latitude/longitude order and the negative sign for Australian latitudes. The application clears old cell details when a new lookup fails.

**Why does Local API show an error?** It requires the original service and its complete input artifacts. Check the backend terminal, <http://127.0.0.1:8000/health> and the browser's Network panel. The interface does not silently substitute the snapshot while claiming to be connected.

**Does this need WebGL?** The delivered map uses OpenLayers with Canvas 2D, so it does not require WebGL2. The initial MapLibre renderer failed in the actual test browser because WebGL2 was disabled, which motivated this documented compatibility choice. If Canvas graphics cannot start, the app reports the problem and leaves coordinate lookup, target selection and textual data available. Use a supported modern browser for interactive graphics.

Further reading: [implementation](PHASE3_IMPLEMENTATION.md), [validation](PHASE3_VALIDATION.md), [repository integration](INTEGRATION.md), and [sources and licences](sources-and-licenses.md).
