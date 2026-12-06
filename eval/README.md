# Analyst acceptance evaluation

`phase4_questions.json` contains the ten acceptance questions. The reusable evaluator is
`src/geomine_iocg_prospectivity/analyst/evaluation.py`; `run_phase4.py` remains a compatibility
entry point. With the real application running:

```bash
python geomine.py evaluate --help
```

Choose a supported provider and keep each new output in a separate directory. Inspect
question verdicts, actual provider identity, grounding checks, and blocked cases.
`phase4_results/` contains supplied historical transcripts; do not overwrite them.

The historical run reported 9 pass / 0 fail / 1 blocked, with no accepted live-model answer.
Its `model_used` JSON counter counted deterministic “used” responses and must not be read
as LLM success. New evaluation code distinguishes actual model providers.
[Historical report](../docs/phases/p3/p3-analyst/PHASE4_TEST_REPORT.md) ·
[current verification](../docs/engineering/VERIFICATION.md).
