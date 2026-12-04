# PoseLift Evaluation Protocol

- Research type: Offline academic anomaly evaluation
- Dataset: PoseLift
- Training split: 104 JSON files
- Testing split: 47 JSON files
- Train segments: 11268
- Test segments: 2942
- Ground truth frames: 4846
- Random seed: 42
- Device: CPU

## Evaluation metrics

- ROC-AUC
- Average Precision
- Precision
- Recall
- F1-score

## Limitations

- Missing pose frames
- Discontinuous tracks
- Frame-level and segment-level differences
- No individual criminal intent prediction
- No test-set threshold optimization
## Label Convention
- Original dataset: 0 = normal, 1 = abnormal.
- STG-NF evaluation: 1 = normal, 0 = abnormal.
- Existing PR-AUC results use normality as the positive class.

## Fair Model Comparison Requirements
- Identical dataset splits.
- Identical evaluation units.
- Consistent positive class.
- Consistent metric definitions.
- Independent validation for threshold selection.
- No test-set threshold optimization.
- Report missing-pose coverage and fallback scores.

