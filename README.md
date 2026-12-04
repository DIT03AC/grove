# Grove

Live: https://ac-grove.pages.dev

A focus timer where a tree grows while you work.

- each session gets a procedurally generated SVG tree (seeded, so it always looks the same)
- the trunk, branches and leaves draw in as the clock runs
- finish the session and the tree joins your grove; reset early and it withers
- the timer counts down from a fixed end time, so it stays accurate when the tab is in the background
- a Web Audio chime plays at the end; Space starts and pauses
- history is saved in the browser (localStorage)

## Stack

React 19, TypeScript, Vite, Tailwind CSS v4, Motion, Magic UI and React Bits components.

## Run it

```bash
npm install
npm run dev
```
