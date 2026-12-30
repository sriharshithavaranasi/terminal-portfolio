# Sri Harshitha Varanasi

A personal portfolio adapted from Pavan Joshi’s MIT-licensed dev-portfolio-template.

## Open the portfolio

Extract the ZIP, then open **dist/index.html** in your browser. All artwork, fonts, code, and the résumé are included. The site does not require an API key, package installation, or an internet connection for local viewing.

For a local web server, run `python3 serve.py` from this folder. On Windows, use `py serve.py`. Open [the local preview](http://localhost:8767/).

## Try it

- Filter the projects, then select any card to read its story. Left and right arrow keys move through the current selection.
- Open Lumi and enter a letter to see its six-dot Braille pattern.
- Click the computer or the terminal icon. The backtick key also opens the terminal. Try `ls`, `cd bomma`, `work`, `stack`, `:theme`, `help`, and `:q`. On a desktop, focus the wheel and use J or K to move between entries.
- Tap the cat.

## Update it

1. Edit **portfolio.config.json** to change your work, personal details, skills, or links. Project art indexes refer to the six scenes in **dist/assets/work.png**, read across each row from the top left.
2. Edit **index.template.html** for the page structure and introduction, **icons.svg** for icons, or **dist/glimpse.css** for the design. Interactive features live in **dist/glimpse.js** and **dist/site/**.
3. After changing the config, HTML template or icons, run `node scripts/build-data.mjs` with Node.js 18 or newer. This recreates **dist/index.html** and **dist/site/content.js**. Run `node scripts/check.mjs` to check the output.
4. Replace **dist/Sri-Harshitha-Varanasi-Resume.pdf** with your latest résumé as needed. The included original has your phone number. Review it before any public release.
5. To host a static version, upload the contents of **dist** with its folder structure intact. The header wordmark is a design element. It does not connect a custom domain.

## Credits

- The project keeps the original template’s config workflow, project wheel, theme palettes, terminal renderer, typography, and local server. The adapted interface makes the editor optional and removes the template’s sample GitHub activity. See **LICENSE** for the original MIT notice.
- The pixel illustrations depict the projects imaginatively and do not document their exact appearance.
- Archivo and IBM Plex Mono were bundled with the template. Font notices are in **dist/assets/fonts/OFL.txt**.
- Lumi’s web demonstration uses individual lowercase letters from the [Braille Authority of North America alphabet chart](https://brailleauthority.org/sites/default/files/2024-01/BANA%20Guidelines%20for%20the%20Creation%20of%20Braille%20Signage%20Approved%2010-2023_0.pdf#page=2). It does not translate complete words or simulate the physical device.
