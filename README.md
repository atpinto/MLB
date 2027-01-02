# Machine Learning for Biostatistics (MLB)

The website of the unit: notes, R code, lecture videos and exercises, in nine modules.

**Website:** https://atpinto.github.io/MLB/

**Developed by** [Armando Teixeira-Pinto](https://profiles.sydney.edu.au/armando.teixeira-pinto) and [Andrew Grant](https://profiles.sydney.edu.au/andrew.grant1), University of Sydney.

It uses the same design as [RM1](https://github.com/atpinto/RM1). Quarto runs the R code and makes plain pages in `_site/`. Then `_design/redesign.js` lays them out in `docs/`, which GitHub Pages serves.

## Where things are

| Folder or file | What it has |
|---|---|
| `modules/NN-name/_section.qmd` | **The notes. Edit these files.** One for each section |
| `modules/NN-name/section.qmd`, `index.qmd` | The page of each section, and the module overview with its PDF. They include the files above |
| `modules/NN-name/solutions.qmd` | Exercise solutions. Kept out of this public repository, see below |
| `data/` | The datasets and their dictionaries |
| `_setup.R` | Loaded by every page: dataset links, quick-check questions, figure style |
| `_run-me.R` | Turns chunks into live code |
| `_design/`, `design/` | The layout, and the interactive pictures (`design/widgets.js`) |
| `editor/`, `mlb-editor/` | The lecturer editor: change the text of the site in the browser. See [how to use it](mlb-editor/README.md) |
| `_pdf/` | The layout of the printable notes |
| `_freeze/` | Saved results of the R code, so that slow code is not run each time |

## Change the text in the browser

Choose **Lecturer editor** at the bottom of any page of the website. You need write access to this repository. See [the instructions](mlb-editor/README.md).

## Change something on your computer

Run `git pull` first, to get changes made with the lecturer editor.

1. Edit the `_section.qmd` file.
2. Render the module: `quarto render modules/03-resampling`. This runs all its R code again and saves the results in `_freeze/`. `quarto render`, for the whole site, uses the saved results and takes about a minute. It does not notice a change in a file whose name starts with `_`, so render the module first.
3. Look at `docs/index.html`, commit and push. The website updates in a minute or two.

## Writing code

- `#| run-me: true` makes a chunk live: readers can change it and run it in the browser. Use `#| run-me: slow` if it needs a large package (caret or tidymodels). Without either, readers see the code and its saved result. Use that for code that takes more than about half a minute.
- To show code in both frameworks, use a tabset with exactly these two names. The switch at the top of the site chooses one:

  ````
  ::: {.panel-tabset group="framework"}
  ## caret
  ## tidymodels
  :::
  ````
- `ask()` and `ask_num()`, in chunks with `#| quiz: true`, make the quick-check questions.
- `{rfresh}` chunks run in their own R session. Only the TabPFN section needs them.

## Release the solutions

The `solutions.qmd` files are not in this repository, because it is public. They are only in the original folder, and `.gitignore` keeps them out. To release the solutions of a module, for example Module 3:

1. Delete the line `draft: true` in `modules/03-resampling/solutions.qmd`.
2. Render the module. Its page now appears in `docs/`.
3. Commit `docs/` and push. The file with the source can stay out of the repository.

## Packages

caret, tidymodels, discrim, kknn, glmnet, leaps, mgcv, rpart, rpart.plot, randomForest, ranger, baguette, gbm, xgboost, kernlab, e1071, pROC, FNN, boot, tidyclust, nnet, torch, luz and tabpfn. TabPFN also needs `tabpfn::install_tabpfn()` and a licence token; `_tabpfn.R` has the path of its Python environment. Node.js is needed for the layout step.
