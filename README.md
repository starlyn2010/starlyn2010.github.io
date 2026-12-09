# starlyn2010.github.io

Personal research page, served by GitHub Pages from `main`.

Three topic pages plus a home page, one shared stylesheet and one shared script —
no build step, no dependencies, no trackers, no cookies.

| Page | Content |
|---|---|
| `index.html` | Home: hero, the Collatz orbit, the two topics, dated record |
| `collatz.html` | Prefix laws for 3n + c — two Zenodo records |
| `certificates.html` | Certificates for game-playing policies — paper, v1 deposit, code |
| `journal.html` | The Archives: journal entries - MIT path, the Collatz ghost, work and identity |
| `about.html` | Bio, current work, colophon |

`assets/style.css` holds the light/dark tokens and every component;
`assets/site.js` holds the theme toggle, scroll reveals, and the canvas figures
(orbit of 27, the v₂ staircase, the 41-certificate repair trajectory). Figures
are drawn in CSS pixels and scaled by the device pixel ratio, so labels keep
their size at any column width.

To preview locally:

```bash
python -m http.server 8777
# then open http://127.0.0.1:8777/
```
