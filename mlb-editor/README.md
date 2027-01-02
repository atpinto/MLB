# Lecturer editor

Change the text of the notes in the browser, without R or Quarto. It is the editor of [RM1](https://github.com/atpinto/RM1), adapted to this site.

## Use it

1. Open the page on the [website](https://atpinto.github.io/MLB/) and choose **Lecturer editor** at the bottom.
2. Click an outlined passage, or use **Find text**. Change it, **Preview**, describe the change and **Save draft**. Repeat for other passages of the same page. Drafts stay in this browser tab and are lost when it closes.
3. Choose **Publish changes**, then **1. Copy edits** and **2. Open GitHub to publish**.
4. On GitHub, choose **Run workflow** on `main`, paste the copied text and run it. Leave the test box unchecked. You need a GitHub account with write access to this repository.
5. A green tick, after two or three minutes, confirms that the page and the PDF of the module are published. Refresh the page.

The repository, the log of each run and the published changes are public. Publish one page at a time. If the page changed since you started, the draft is refused: copy your text somewhere, refresh and do it again.

You can edit paragraphs, lists, tables, headings, call-outs, captions, equations, and the questions, answers and explanations of the quick checks. You can't edit the code and its output, the correct answer of a numeric question, the practice exercises, or the titles of pages (they are also in the menus, in `_quarto.yml`). Edit those in the `.qmd` files. An edit that changes what a number or figure says needs the code to change too, so make it in the `.qmd` file.

After someone publishes with the editor, run `git pull` before you work on your computer.

## How it works

- When the site is built, `_design/redesign.js` calls `mlb.mjs`, which finds each passage of the `.qmd` files on the page Quarto made, tags it, and puts its position and a fingerprint of the files on the page. Without the `mlb-editor` folder the site is built without the editor.
- `editor/` is the page side: it makes the draft.
- `.github/workflows/publish-edits.yml` (*Publish MLB edits*) runs `mlb.mjs` with the draft. **It runs no R code.** It makes the edit in the `.qmd` file and in the text saved with the results in `_freeze/`, and Quarto builds the site from there. It then publishes the page, the PDF of its module and the search index, and checks them on the website. If any code or output on the page would change, nothing is published.
- The notes, `_freeze/` and `docs/` must match. After editing a `.qmd` file by hand, render its module and then the whole site, and commit everything together.

The workflow installs Quarto 1.10.19. If you build the site with another version, change it there too.

Tests, after a render: `node --test mlb-editor/mlb.test.mjs` (about a minute). To list passages that could not be matched: `MLB_EDITOR_LIST=1 quarto render`.
