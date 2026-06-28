#!/usr/bin/env node
const quiet = process.argv.includes('--quiet');
const ship = process.argv.includes('--ship');
if (quiet && process.env.CI) process.exit(0);
const green = (s) => `\x1b[38;2;198;241;53m${s}\x1b[0m`;
const art = `
   ___   ___ _  _ ___
  / _ \\ / __| || | __|
 | (_) | (__| __ | _|
  \\___/ \\___|_||_|___|   game session dashboard`;
console.log(green(art));
if (ship) console.log(green('\n        ◎  bullseye — all checks green  ◎\n'));
