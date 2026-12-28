# LevelUp

A calorie and habit tracker that plays like a game. It is a web app made to be added to an iPhone home screen.

Status: phase 1, the app shell. The four tabs are empty for now.

## Run it

```sh
npm install
npm run dev
```

Other commands: `npm run typecheck`, `npm test`, `npm run build`.

Every push to `main` that passes the checks is deployed to GitHub Pages.

## Layout

- `src/config` colors, fonts and, later, the game numbers
- `src/logic` rules as plain TypeScript, with no screens or storage
- `src/data` saving and loading
- `src/ui` screens
