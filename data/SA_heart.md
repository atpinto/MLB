# South African heart disease

**File:** `SA_heart.csv`
**Dimensions:** 462 rows × 11 columns

## Description

A sample of men from a region of the Western Cape, South Africa, with a high risk
of coronary heart disease (CHD). There are roughly two controls for each case, so
the proportion with CHD in the file is not the prevalence in the population.
Some of the men with CHD had treatment for blood pressure or other risk factors
before these measurements were made. From Rousseauw et al. (1983), *South
African Medical Journal*; distributed with Hastie, Tibshirani and Friedman, *The
Elements of Statistical Learning*.

## Data dictionary

| Variable | Description | Type / values |
|---|---|---|
| id | Subject ID | numeric |
| sbp | Systolic blood pressure (mmHg) | numeric, 101–218 |
| tobacco | Cumulative tobacco (kg) | numeric, 0–31.2 |
| ldl | Low density lipoprotein cholesterol (mmol/L) | numeric, 0.98–15.33 |
| adiposity | Adiposity index | numeric, 6.7–42.5 |
| famhist | Family history of heart disease | Absent, Present |
| typea | Type-A behaviour score | numeric, 13–78 |
| obesity | Body mass index (kg/m²) | numeric, 14.7–46.6 |
| alcohol | Current alcohol consumption | numeric, 0–147 |
| age | Age (years) | numeric, 15–64 |
| chd | Coronary heart disease | 0 = no, 1 = yes |
