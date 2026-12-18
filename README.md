# Norges dummeste

A Norwegian party quiz for one host and a shared screen. No account, database, or environment variables required.

## Run locally

Use Node.js 22.12+ and run `npm ci` followed by `npm run dev`.

## Deploy to Vercel

From this directory, run `npx vercel --prod` and follow the prompts. Alternatively, push the project to a Git repository and import it in Vercel. Use the Vite preset, `npm run build`, and output directory `dist`.

## Host a game

1. Check names under **Rediger**, then choose **Trekk lag**.
2. Draw the answering team. **Vis spørsmål** starts the 10-second timer.
3. Pause when someone answers. Select **Vis fasit**, then **Riktig** or **Feil**. Mark unanswered questions as **Feil**.
4. After round 4, press **Start minispill**. Teams name European countries without repeating any. Press Space or **Send videre** after each valid answer. After 8 seconds the turn passes automatically without counting a country. The active team loses one point when the screen gets splashed.
5. **Angre poeng** returns to the previous graded question. **Avslutt** clears the match after confirmation.

Progress is saved in local storage on the host's browser. Refreshing during a countdown keeps the original deadline. All questions and draw logic live in `quiz.js` and can be inspected in the browser.
