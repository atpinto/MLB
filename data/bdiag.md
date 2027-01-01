# Breast cancer diagnosis (Wisconsin)

**File:** `bdiag.csv`
**Dimensions:** 569 rows × 32 columns

## Description

Features computed from a digitised image of a fine needle aspirate of a breast
mass, for 569 women, with the diagnosis (benign or malignant). Ten features were
measured on the cell nuclei in each image. For each one the file has the mean
over the nuclei (`_mean`), its standard error (`_se`) and the mean of the three
largest values (`_worst`), which gives 30 predictors. From Wolberg, Street and
Mangasarian, UCI Machine Learning Repository.

## Data dictionary

Each feature below appears three times, ending in `_mean`, `_se` and `_worst`.

| Variable | Description | Type / values |
|---|---|---|
| id | Subject ID | numeric |
| diagnosis | Diagnosis | B = benign, M = malignant |
| radius | Mean distance from the centre to the edge | numeric |
| texture | Standard deviation of the grey-scale values | numeric |
| perimeter | Perimeter | numeric |
| area | Area | numeric |
| smoothness | Local variation in the radius | numeric |
| compactness | perimeter² / area − 1 | numeric |
| concavity | Severity of the concave parts of the contour | numeric |
| concave_points | Number of concave parts of the contour (scaled) | numeric |
| symmetry | Symmetry | numeric |
| fractal_dimension | "Coastline approximation" − 1 | numeric |
