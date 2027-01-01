# Bone mineral density

**File:** `bmd.csv`
**Dimensions:** 169 rows × 9 columns

## Description

Bone mineral density (BMD) of the hip, measured by densitometry, in 169 men and
women aged 35 to 89, with their age, weight, height, medication and whether they
had a hip fracture. Used for linear regression, K nearest neighbours, the
bootstrap and cross-validation.

## Data dictionary

| Variable | Description | Type / values |
|---|---|---|
| id | Subject ID | numeric |
| age | Age (years) | numeric, 35.8–88.8 |
| sex | Sex | F, M |
| fracture | Hip fracture | fracture, no fracture |
| weight_kg | Weight (kg) | numeric |
| height_cm | Height (cm) | numeric |
| medication | Medication that can affect bone | Anticonvulsant, Glucocorticoids, No medication |
| waiting_time | Waiting time for the densitometry (minutes) | numeric |
| bmd | Bone mineral density of the hip (g/cm²) | numeric |
