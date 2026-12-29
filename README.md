# LevelUp

A calorie and habit tracker that plays like a game. It is a web app made to be added to an iPhone home screen.

Status: phase 4. You can log meals from a built-in food list, your own foods, an online product search or a barcode. You can also log workouts and your weight. Meals, daily results, streaks and workouts earn XP and levels. There are 38 trophies to unlock, some of them hidden.

Everything you enter is saved in the browser on your own device. The Me tab can save a copy to a file and restore it. Online search and barcodes send only the words or barcode to [Open Food Facts](https://world.openfoodfacts.org/) (ODbL).

## Run it

```sh
npm install
npm run dev
```

Other commands: `npm run typecheck`, `npm test`, `npm run build`.

Every push to `main` that passes the checks is deployed to GitHub Pages.

## Layout

- `src/config` colors, fonts, the game numbers and the built-in food list
- `src/logic` rules as plain TypeScript, with no screens or storage
- `src/data` saving and loading
- `src/ui` screens
- `public/art` pictures: the backyard, `item-*` and their `shade-*` on the grass, character sheets with seven bodies side by side, hair, cups and small `icon-*` pictures. `src/config/backyardArt.json` says where each one goes in the backyard

## Food values

`src/config/foods.json` is built from USDA [FoodData Central](https://fdc.nal.usda.gov/) (public domain): the FNDDS survey foods and SR Legacy. Entries marked `usda` carry the `fdcId` they came from. Entries marked `estimate` are typical recipes worked out from USDA ingredients, and the app labels them as estimates.

`src/config/chains.json` holds restaurant chain menus, per item as sold: kcal, protein, carbs, fat. McDonald's numbers are the ones published for Egypt. The other chains use numbers from another country, named in `valuesFrom`, and the app labels them as estimates.
