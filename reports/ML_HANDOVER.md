# PoseLift ML Handover

## Dataset
- Train segments: 11268
- Test segments: 2942
- Input shape: (N, 3, 24, 18)
- Test clips: 47
- Evaluated frames: 4846

## STG-NF
- Training epochs: 8
- Original ROC-AUC: 0.665784
- Original PR-AUC: 0.840014
- Exported ROC-AUC: 0.703593
- AP Normal: 0.848892
- AP Abnormal: 0.469578
- Training time: 1321.2 seconds

## Statistical evaluation
- Bootstrap iterations: 2000
- 95% CI: 0.5042 - 0.8101

## Deliverables
- Preprocessing scripts
- Training checkpoints
- Evaluation CSV files
- 15 visualization graphs
- Research documentation

## Limitations
- Offline academic evaluation only
- Independent threshold validation incomplete
- Second model on PoseLift trained and evaluated
- Not validated for operational deployment

## Final two-model results

| Model | ROC-AUC | PR-AUC Normal |
|---|---:|---:|
| STG-NF | 0.665784 | 0.840014 |
| Isolation Forest | 0.654435 | 0.829356 |

Both models trained and evaluated on PoseLift.
Evaluation: 4846 frames across 47 clips.

## Final deliverables
- Two trained model experiments
- Model comparison CSV
- Classification metrics
- 17 visualization graphs
- Mongolian Word report

## Remaining limitations
- Independent validation threshold incomplete.
- Preprocessing differs between models.
- Statistical significance of model difference unknown.
- Offline research only.

