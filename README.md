# Dopamine Vocab

A loud, arcade-style vocabulary matching game for 10 lists of SAT words (96 unique words).
Study the picture cards, then match words to definitions. Missed words come back first in later lists,
and a "Run it back" round repeats until every missed word is matched cleanly. After list 10 the Final Boss opens.

Plain HTML, CSS and JavaScript. No internet connection, installs or accounts are needed.

## Play it from a link (best for sharing)
1. In the repo, open **Settings**, then **Pages**.
2. Under "Build and deployment", choose **Deploy from a branch**.
3. Choose `main` and `/ (root)`, then **Save**.
4. After a minute or two, the game is at `https://YOUR-USERNAME.github.io/Dopamine-vocab/`.

On a free GitHub account, the repo must be public for this.

## Play it from a download
1. Click **Code**, then **Download ZIP**.
2. Unzip the folder. Opening it without unzipping will not work.
3. Double-click `index.html`.

## Moving progress to another computer
Settings (gear icon), **Copy progress code**, then **Load progress code** on the other computer.

## For developers
- Run the rule tests: `node tests/logic.test.js`
- `index.html#gallery` shows every pixel picture on one page.
- Files: `js/words.js` (data), `js/pics.js` (pixel art), `js/logic.js` (rules, no DOM), `js/fx.js` (effects), `js/app.js` (screens).
- Progress is saved in `localStorage` under `dopamineVocab.v1`.
