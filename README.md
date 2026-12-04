# PoseLift Research

## Project Overview
Academic research on pose-based movement anomaly detection.

## Dataset
- PoseLift (WACV 2025)
- Training clips: 104
- Testing clips: 47
- Training segments: 11,268
- Testing segments: 2,942

## Models
- STG-NF
- Isolation Forest (synthetic experiment)

## STG-NF Results
| Metric | 1 Epoch | 8 Epochs |
|---|---:|---:|
| ROC-AUC | 65.60% | 66.58% |
| PR-AUC (Normal) | 83.42% | 84.00% |
| EER | 38.79% | 37.81% |

## Project Structure
- scripts/ - Data analysis and preprocessing
- STG-NF/ - Model implementation
- experiments/ - Experiment configuration
- results/ - Evaluation results and visualizations
- reports/ - Research documentation

## References
https://github.com/TeCSAR-UNCC/PoseLift

## Limitations
- Missing pose frames and discontinuous tracks
- Synthetic Isolation Forest results are not directly comparable
- No individual criminal intent prediction
- Dataset and model checkpoints are stored locally

## AI Tools Used
- ChatGPT: Python coding assistance, debugging,
  data analysis, evaluation methodology and documentation.
- Generated code and experimental outputs are reviewed
  and validated locally by the project team.

