# Indra Putra — Drive

A driving portfolio inspired by the feel of an open-world toy car. The car is original, and each checkpoint is taken from Indra Putra's 2026 CV.

## Scripts

```bash
npm install
npm run dev
npm test
npm run test:e2e
npm run build
npm run preview
```

The dev server is Vite on `http://127.0.0.1:4173/`.

## Controls

| Input | Action |
| --- | --- |
| WASD or arrows | Drive |
| Shift | Boost |
| Ctrl or B | Brake |
| Space | Jump |
| Enter or Escape | Close the checkpoint card |
| M | Map |
| H | Honk |
| L | Mute |
| R | Respawn |
| Drag | Move the camera |
| Wheel | Zoom |

On a phone, use the stick and the Boost, Brake, and Jump buttons.

## Checkpoints

Career stops, skills, projects, and contact come from `src/data/` and are placed on the island by `src/game/checkpoints.ts`.

The home address is omitted. GitHub stays hidden until a URL is added to `profile.ts`.

## Fallbacks

If WebGL is missing, the scene fails, or reduced motion is requested, the CV is shown as a readable page. **Read CV** is also available while driving.
