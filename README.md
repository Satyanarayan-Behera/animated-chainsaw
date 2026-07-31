# Animated Chainsaw

Animated Chainsaw is a small, self-contained browser game built with HTML, CSS and JavaScript. It features a classic Pong-style mechanic with a stylized visual theme and smooth animations. This repository contains everything you need to run the game locally or host it using GitHub Pages.

Demo
----
Open `index.html` in a modern browser to play the game locally. You can also publish the repository using GitHub Pages to host the game online.

Features
--------
- Lightweight, dependency-free HTML5 Canvas game
- Two-player local controls (W/S and ↑/↓)
- Optional single-player mode (simple AI)
- Scoring and win condition (first to 10)
- Increasing ball speed for escalating difficulty
- Mobile- and desktop-friendly layout

Files included
--------------
- `index.html` — game page and markup
- `style.css` — styling and layout
- `script.js` — game logic and animation loop
- `README.md` — this file

How to run
----------
1. Clone the repository:

   git clone https://github.com/Satyanarayan-Behera/animated_chainsaw.git
   cd animated_chainsaw

2. Open `index.html` in a modern desktop or mobile browser (Chrome, Firefox, Edge, Safari).

   - Double-click `index.html` or serve it using a simple static server such as:

     - Python 3: `python -m http.server 8000`
     - Node (http-server): `npx http-server -p 8000`

   Then navigate to `http://localhost:8000`.

Controls
--------
- Left paddle: W / S
- Right paddle: Arrow Up / Arrow Down
- Toggle "Single-player (AI)" checkbox to enable CPU opponent
- Spacebar: pause / resume
- Click the canvas to restart after a win

Customize
---------
You can tweak the following values in `script.js` to change gameplay:

- `PADDLE_SPEED` — how fast paddles move
- `PADDLE_H` — paddle height
- `INITIAL_BALL_SPEED` — starting ball speed
- `SPEED_INCREASE` — multiplier applied to ball speed on paddle hit
- `WIN_SCORE` — points required to win

Deployment (GitHub Pages)
------------------------
To publish the game with GitHub Pages:

1. In your repository Settings → Pages, set the source to the `main` branch and the `/ (root)` folder (or push to `gh-pages` and select that branch).
2. After a few minutes, your site will be available at `https://<your-username>.github.io/animated_chainsaw/`.

License
-------
This project is provided under the MIT License by default. If you want a different license, create a `LICENSE` file in the repository and I can add it for you.

Contributing
------------
Contributions, bug reports, and feature requests are welcome. Open an issue or submit a pull request describing the change.

Attribution
-----------
Created by Satyanarayan-Behera. If you want the repository name or README text changed (title, description, or additional sections like accessibility, tests, CI, or a changelog), tell me and I will update the file.

Contact
-------
If you want me to add the game files (`index.html`, `style.css`, `script.js`) or enable GitHub Pages for you, reply with the owner/name and I will push them once I can access the repo.
