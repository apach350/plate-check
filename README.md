# Work Hard Play Hard

Train hard, eat well, earn the fun. A phone-first training and food app. Take a photo of a meal or drink and get estimated calories and macros, a good / okay / not-great rating, what it does for your body, and healthier swaps. Meals are saved to a daily log with a 7-day chart, and the Meals tab builds three alternative weekly meal plans around your work, your workouts and the food you like.

**Home** is the start screen: this week's training, eating and weight at a glance, your personal records, a weekly workout chart, a 7-day eating summary and your weight trend.

Two more tabs cover training:

- **Train**: photograph your weights and machines (or tick what you own), choose a goal, level, session length and training days, then pick one of three workout plans. Every session can be edited, swapped for an alternative, or have exercises added or removed, and you can record the weight you use. Mark sessions done, and send your training days to the meal planner.
- **Weight**: log your body weight in pounds or kilograms, set an optional goal and watch the trend.

**Play rewards** turn the week into a deal. Finish every workout you planned in Train and Home unlocks one reward that you pick yourself, such as a treat meal, an extra rest day, a dessert night or a sleep-in. The default list is editable (up to 8 rewards). You get one reward per week. If you finish a week and forget to claim it, it stays claimable until the end of the following week. You can undo a claim. If you take back your last workout before claiming, the reward locks again. Rewards stay on your phone and are never shared with a group.

**Dark and light mode.** Setup > Appearance switches between Dark (the default), Light, and Match my phone, which follows your iPhone's own setting and changes with it. The choice is saved on the phone. When the app is installed on the home screen, light mode keeps a thin dark strip behind the iPhone clock and battery, because iOS always draws those in white.

**Monthly medals** reward consistency. A week is perfect when every workout in your plan is done, Monday to Sunday. A month earns a medal when three of its weeks are perfect (a week counts toward the month it starts in). Home shows this month's progress, a shelf of your medals, and a ghost medal for the month still in progress. If you undo workouts so that this month falls below three perfect weeks, that month's medal is taken back. Medals from earlier months stay. Your medal count and the months you earned them are shared with your group, and nothing else about your reward choices is.

**Set-by-set logging.** On a training day that has started (today, or an earlier day this week), every exercise in Train shows one row per planned set. Type the weight and reps and tap the circle to log the set. Faint numbers in an empty box come from the same set last time, or from the plan if there is no history, and the circle uses them when you leave the box empty. A plan range such as 8-10 reps is only a hint, so type the reps you did. Use **Add a set** for extra sets, and the × to drop a set you haven't logged. The line above the sets shows what you did last time, and **History** (after two earlier sessions) lists older sessions. A progress bar on the day shows how many sets are logged. Future days can't be logged. Set logs stay on your phone (the last 365 days) and are never shared with a group.

**Personal records (PRs)** live on Home. When you tap **Mark workout done**, the heaviest set you logged for each exercise is saved as that day's record, with its reps. If you didn't log sets, the weight typed on the exercise is used instead. You can also tap **Log a lift** on Home. Tap a lift to see its progress line and history.

Everything runs in the browser. There is no server and no account.

## How it works

- Your meals and settings are saved in this browser's storage on your device.
- Photos (meals and equipment) and descriptions are sent for analysis to the AI provider you pick in **Setup > AI connection** (Groq or Claude from Anthropic), using an API key you paste there. Keys are stored only on your device, one per provider. They are never in this repository.
- Calorie counts from photos are estimates. This is general nutrition information, not medical advice.

## Put it online (GitHub Pages)

1. Create a **public** repository and upload every file in this folder to its top level.
2. Repository **Settings > Pages > Build and deployment**: source **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
3. After a minute the app is live at `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`.

## Install on your phone

- iPhone (Safari): Share > **Add to Home Screen**.
- Android (Chrome): menu > **Install app** or **Add to Home screen**.

Then open it, go to **Setup > AI connection**, pick a provider and paste its key:

- **Groq (free):** make a key at console.groq.com/keys. The free plan needs no card and has daily and per-minute limits. Text (plans, meal swaps) uses `openai/gpt-oss-20b` and photos use `qwen/qwen3.8-27b`.
- **Claude (paid):** make a key at platform.claude.com/settings/keys. Anthropic's API has no free tier, and the minimum credit purchase is $5.

The model names are at the top of `ai.js`, in case a provider renames or retires one.

## Group challenge setup

The group leaderboard needs somewhere to keep everyone's scores. Each group uses its own free Supabase project, so there is no shared server and the data stays yours. One person does this once (about 5 minutes). Everyone else just taps an invite link.

1. Sign up at supabase.com (free) and create a **New project**. Any name and region will do. Save the database password it asks for. The app never needs it.
2. When the project is ready, open **SQL Editor > New query**, paste the whole of [`supabase.sql`](supabase.sql) from this repository, and press **Run**. It should say it ran without errors.
3. Open **Project Settings > API Keys** and copy two things: the **Project URL** (looks like `https://abcdxyz.supabase.co`) and the **Publishable key** (starts with `sb_publishable_`). On older projects the **anon public** key works too.
4. In Work Hard Play Hard, open **Home > Set up a group > Start a group**. Enter your name, a group name, the URL and the key, then **Create group**.
5. Tap **Share invite link** and send it to your friends. When they open it they type a name and join. If a friend uses the app from their home screen, they should copy the link, open the app, and choose **Join with a link**.

What the leaderboard shows: workouts finished this week, weekly workout streak, monthly consistency medals, PRs set in the last 30 days, strength gain (how far your best lifts have risen since you started logging them, which stands in for muscle gain because the app cannot measure muscle) and, only if you switch it on, weight change over 30 days as a percent. Meals, photos and your actual weight are never uploaded.

How it is locked down: the two tables have no public access at all. The app can only call four small functions, a group can only be found by its long random code, and each member has a secret stored on their own phone, so nobody can overwrite another person's scores. Anyone who has an invite link can join that group, so share it only with people you want in. The publishable key inside the link is designed to be public. A free Supabase project may be paused after a long stretch without use. If the leaderboard stops loading, restore the project from the Supabase dashboard.

## Notes

- Claude usage is billed by Anthropic per use and is separate from a Claude subscription. Set a monthly spend limit in the Anthropic Console. Groq's free plan is never billed: past its limits the API simply refuses requests until they reset.
- Data lives only in the browser it was entered in. Clearing site data removes it.
- Model names are set at the top of `ai.js`.
