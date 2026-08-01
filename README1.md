## Audio & Visual Effects

This update adds procedural BGM and SFX (no external audio assets), plus visual effects:
- Procedural ambient BGM (synth motifs) which plays after the first user interaction.
- SFX: hit sound, wall bounce, score chime, and a win fanfare — all synthesized in-browser.
- Visual effects:
  - Particle bursts on paddle hits and scoring.
  - Confetti/explosion effect on win.
  - Subtle screen shake on collisions and win to emphasize impact.
- Mute/unmute button persists preference (localStorage).

Notes:
- Modern browsers require a user gesture (key press / click) before audio can start. The game will initialize audio after the first interaction.
- If you prefer real music or sample files, they can be added to the repo and the code can be switched to play assets instead of synth.
