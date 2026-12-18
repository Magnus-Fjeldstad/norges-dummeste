# Norges dummeste

A Norwegian party quiz for one host and a shared screen. No account, database, or environment variables required.

## Run locally

Use Node.js 22.12+ and run `npm ci` followed by `npm run dev`.

## Deploy to Vercel

From this directory, run `npx vercel --prod` and follow the prompts. Alternatively, push the project to a Git repository and import it in Vercel. Use the Vite preset, `npm run build`, and output directory `dist`.

## Host a game

1. Check names under **Rediger**, then choose **Trekk lag**.
2. Draw a player. Only the displayed player may answer. Each team cycles through its members in random order before anyone repeats. **Vis spørsmål** starts the 10-second timer.
3. Pause when the selected player answers. Select **Vis fasit**, then **Riktig** or **Feil**. Mark unanswered questions as **Feil**.
4. After round 4, press **Start minispill**. Teams name European countries without repeating any. Only the host advances the turn, using Space or **Send videre** after each valid answer. The active team loses one point when the screen gets splashed.
5. After round 7, spin **Dødens lykkehjul** once per team. Jackpot adds five points and bankruptcy resets the score to zero. For **Bytt** and **Stjel 1**, select the opposing team.
6. After round 10, enter the last-place team's guess (1–100) and press **Lås svaret**. Choose **Premieutdeling**, then **Vent … én siste sjanse**.
7. Draw one player per team and the starting player. The duel begins at 0–0. Players alternate for 15 questions each, with extra pairs if tied. Grade answers as in the quiz. Only the duel determines the losing team on the printable diploma. Preview at `/?minispill=duell`.
8. **Angre poeng** returns to the previous graded question. **Avslutt** clears the match after confirmation.

Progress is saved in local storage on the host's browser. Refreshing during a countdown keeps the original deadline. All questions and draw logic live in `quiz.js` and can be inspected in the browser.
