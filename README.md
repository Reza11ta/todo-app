# My Space (todo-app)

A small personal web app for **tasks**, a **weekly schedule** and **quick notes**. It runs entirely in the browser and works offline. No server, no accounts, no libraries.

## What it does

- **Tasks** - quick add, priorities, due dates with a date picker, categories, search, sort and filters (today, upcoming, overdue, urgent, open, done).
- **Schedule** - weekly repeating activities with start/end time, a day and a week view, and a warning when two activities overlap.
- **Notes** - autosave while typing, pinning, tags, search and sorting.
- **Settings** (top right) - choose the calendar (Persian/Jalali or Gregorian), the language (English or German) and the theme (black & red or white & blue).
- Small extras: undo after delete, confirm dialog before deleting a category.

## How to use

Open the app in a browser. You can simply double-click `index.html`, or host the folder on any static site (for example GitHub Pages).

To install it as an app and use it offline, it has to be served over `https://` (or `localhost`). Then the browser can install it (PWA) and its service worker keeps a copy on the device.

## Where the data lives

Everything is stored only on your device in `localStorage`: the items under `myspace.data.v1` and the settings (calendar, language, theme) under `myspace.settings.v1`. Nothing is sent anywhere. Clearing the browser data removes the saved items.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure: Tasks, Schedule, Notes, Settings, bottom sheets |
| `style.css` | Themes (black-red and white-blue) and mobile-first layout |
| `script.js` | All app logic (tasks, schedule, notes, calendars, date picker, languages, settings) |
| `manifest.json` | Web app manifest so it can be installed |
| `service-worker.js` | Offline cache |
| `icons/` | App icons |