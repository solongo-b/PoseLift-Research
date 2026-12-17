# Sentinel AI — Checkpoint 3: Data & ML Engineering

Team 10 | 2026-12-17 | Final offline evaluation and model handover

## Dataset and preprocessing
PoseLift: 104 training clips, 47 test clips; 11,268 training segments, 2,942 test segments; 4,846 evaluated frames (3,312 normal, 1,534 abnormal). Research included dataset comparison, cleaning, normalization, validation and 16 EDA/report figures.

## Final offline evaluation
Original scoring pipeline after Gaussian smoothing; positive class: Normal. Both models evaluated on 4,846 PoseLift frames.

| Model | ROC-AUC | PR-AUC (Normal) | EER |
|---|---:|---:|---:|
| STG-NF (8 epochs) | 66.58% | 84.00% | 37.81% |
| Isolation Forest | 65.44% | 82.94% | 41.20% |

STG-NF 1 epoch: ROC-AUC 65.60%, PR-AUC Normal 83.42%, EER 38.79%. The 8-epoch model improved ROC-AUC by 0.98 percentage points compared with 1 epoch. The difference between STG-NF and Isolation Forest is 1.14 percentage points; statistical significance is not established.

### Additional descriptive evaluation
| Model / scoring method | Precision (Normal) | Recall (Normal) | F1 (Normal) | Accuracy |
|---|---:|---:|---:|---:|
| STG-NF / exported scores | 79.11% | 63.68% | 70.56% | 63.68% |
| Isolation Forest / original scoring | 75.50% | 58.82% | 66.12% | 58.81% |

The exported STG-NF scores have ROC-AUC 70.36%, PR-AUC Normal 82.14%, AP Normal 84.89%, AP Abnormal 46.96%. Clip bootstrap (2,000 iterations) on these exported scores: ROC-AUC 95% CI 50.42–81.01%. These metrics use different score processing and test-derived thresholds, so they must not be presented as a controlled head-to-head comparison or prospective deployment performance. The synthetic Isolation Forest experiment is excluded from the final PoseLift comparison.

## Model artifacts — updated handover
Research repository: https://github.com/solongo-b/PoseLift-Research

The user-provided GitHub screenshot shows `Dec04_1858 (1).zip` uploaded. The supplied local ZIP contains:

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `Dec04_1858/Dec04_1858__checkpoint.pth.tar` | 186921 | `e7d30b8c8b74c15ffc49470cbc6def598dcba3ba7f91ff72aae7943b508ad821` |
| `Dec04_1432/Dec04_1432__checkpoint.pth.tar` | 186921 | `451e07975765d825131a8d1b962e95651348ee50fdeb2bb641eeb90f67a73444` |

Both folders also contain their respective `args.json`. ZIP CRC integrity check passed; configurations specify PoseLift, seed 42, batch size 16 and epochs 8 or 1 respectively. Hashes identify the supplied files; they have not been matched against an independent historical hash manifest. Model deserialization and inference have not been rerun. No serialized Isolation Forest estimator was supplied; its training code and evaluation results are retained.

## Scope and limitations
- Offline academic research; not validated for live or operational surveillance, or for predicting individual criminal intent.
- Normal is the positive class in the primary evaluation. ROC-AUC is not accuracy.
- Test EER thresholds are descriptive; independent validation is incomplete. False positives and missed anomalies are possible.
- Model preprocessing differs; the significance of the difference is unknown.
- Dataset redistribution rights require separate verification. Avoid publishing raw data or individual scores without appropriate authorization.
- Live backend/frontend integration and deployed runtime performance have not been verified. Demo or heuristic outputs must not be represented as outputs of the trained models.

## Evidence in the research repository
- `results/evaluation/poselift_two_model_comparison.csv`
- `results/evaluation/stg_nf_training_comparison.csv`
- `results/evaluation/stg_nf_classification_metrics.csv`
- `results/evaluation/iforest_classification_metrics.csv`
- `results/evaluation/stg_nf_extended_evaluation.csv`
- `results/evaluation/stg_nf_confidence_interval.csv`
- `reports/ML_HANDOVER.md` (Checkpoint 2 historical handover; this document updates the artifact status)
- `reports/PoseLift_Final_ML_Report_MN.docx`

AI assistance: ChatGPT was used to assemble this documentation from existing CSVs, handover text, supplied checkpoint ZIP and user-provided upload screenshot. No new training or evaluation was performed.
