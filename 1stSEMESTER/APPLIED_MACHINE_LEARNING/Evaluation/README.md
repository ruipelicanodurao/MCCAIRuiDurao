# Music Analysis with Supervised and Unsupervised Learning

## Description
Applied Machine Learning project. It tests whether Spotify audio features can
(1) classify 15 selected music genres (Logistic Regression, Decision Tree, Linear SVC) and
(2) reveal groups of similar tracks without genre labels (PCA + K-Means), using the genre
labels only afterwards to interpret the clusters.

## Dataset
* Spotify Tracks Dataset (Kaggle, `maharshipandya`):
  https://www.kaggle.com/datasets/maharshipandya/-spotify-tracks-dataset
* `spotify.csv` - modified course copy (`;` separated, 114,000 rows, no artist/title).
* `original.csv` - Kaggle original; used **only** to recover `artists`, `track_name`, `track_id`
  for the duplicate analysis (rows are aligned with `spotify.csv`; the notebook asserts it).
* `base/` - assignment brief (PDF/Markdown) and the original dataset copy.

## Requirements
* Python 3.10+ (tested with 3.13)
* pandas, NumPy, SciPy, scikit-learn, Matplotlib, Seaborn, Jupyter (see `requirements.txt`)

## Installation
```bash
pip install -r requirements.txt
```

## Dataset preparation
Keep `spotify.csv` and `original.csv` in the same folder as `main.ipynb`
(otherwise update the paths in the "Data loading" cell). No manual preparation is needed:
the notebook removes exact duplicates, then duplicate artist-title pairs
(114,000 -> 103,003 -> 80,962 rows), converts `explicit` to 0/1 and checks missing values.

## Running the notebook
```bash
jupyter nbconvert --to notebook --execute main.ipynb --inplace   # ~2 minutes
```
or open `main.ipynb` and choose *Restart Kernel and Run All*.

## Expected outputs
`Outputs/01_...png` to `Outputs/13_...png`: outlier box plots, genre distribution,
three confusion matrices, PCA (all tracks and by genre), elbow/silhouette, K-Means in PCA space,
cluster profile heatmaps, genre-by-cluster figures. The notebook also prints the metrics tables,
classification reports, cluster profiles and ARI/NMI. The report is `final-report.tex`
(compile with `pdflatex final-report.tex` twice, figures are read from `Outputs/`).

## Reproducibility
`random_state=42` for the pre-deduplication shuffle, train/test split, classifiers, PCA,
all K-Means runs (`n_init=10`) and the sampled silhouette (20,000 tracks).
Software versions are printed in the first code cell.
