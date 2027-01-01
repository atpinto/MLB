# Prostate cancer and PSA

**File:** `prostate.csv`
**Dimensions:** 97 rows × 9 columns

## Description

Clinical measurements in 97 men about to have a radical prostatectomy, from
Stamey et al. (1989), *Journal of Urology*. The aim is to predict the log of
prostate specific antigen (`lpsa`) from the other measurements. The file is the
version in the R package `faraway`.

## Data dictionary

| Variable | Description | Type / values |
|---|---|---|
| lcavol | log(cancer volume) | numeric |
| lweight | log(prostate weight) | numeric |
| age | Age (years) | numeric, 41–79 |
| lbph | log(amount of benign prostatic hyperplasia) | numeric |
| svi | Seminal vesicle invasion | 0 = no, 1 = yes |
| lcp | log(capsular penetration) | numeric |
| gleason | Gleason score | numeric, 6–9 |
| pgg45 | Percentage of Gleason scores 4 or 5 | numeric, 0–100 |
| lpsa | log(prostate specific antigen) | numeric |
