# Plate Check

A phone-first food diary. Take a photo of a meal or drink and get estimated calories and macros, a good / okay / not-great rating, what it does for your body, and healthier swaps. Meals are saved to a daily log with a 7-day chart, and the Meals tab builds three alternative weekly meal plans around your work, your workouts and the food you like.

Two more tabs cover training:

- **Train**: photograph your weights and machines (or tick what you own), choose a goal, level, session length and training days, then pick one of three workout plans. Every session can be edited, swapped for an alternative, or have exercises added or removed, and you can record the weight you use. Mark sessions done, and send your training days to the meal planner.
- **Weight**: log your body weight in pounds or kilograms, set an optional goal and watch the trend.

Everything runs in the browser. There is no server and no account.

## How it works

- Your meals and settings are saved in this browser's storage on your device.
- Photos (meals and equipment) and descriptions are sent to the Anthropic API for analysis, using an API key you paste into **Setup**. The key is stored only on your device. It is never in this repository.
- Calorie counts from photos are estimates. This is general nutrition information, not medical advice.

## Put it online (GitHub Pages)

1. Create a **public** repository and upload every file in this folder to its top level.
2. Repository **Settings > Pages > Build and deployment**: source **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
3. After a minute the app is live at `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`.

## Install on your phone

- iPhone (Safari): Share > **Add to Home Screen**.
- Android (Chrome): menu > **Install app** or **Add to Home screen**.

Then open it, go to **Setup**, and paste your API key from console.anthropic.com.

## Notes

- API usage is billed by Anthropic per use and is separate from a Claude subscription. Set a monthly spend limit in the Anthropic Console.
- Data lives only in the browser it was entered in. Clearing site data removes it.
- Model names are set at the top of `ai.js`.
