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
| `android/` | Android WebView wrapper (source, manifest and icon resources for the APK) |

## Android app (APK)

A ready-to-install Android build is on the [Releases](https://github.com/Reza11ta/todo-app/releases/latest) page. Download `my-space-*.apk`, open it on the phone and allow installing apps from this source. Direct link: [my-space-1.0.0.apk](https://github.com/Reza11ta/todo-app/releases/download/v1.0.0/my-space-1.0.0.apk).

The Android app is a small WebView wrapper around the same web files in this repository. Everything is bundled inside the APK, it asks for no permissions and it works fully offline. Its source is in `android/`.

The APK is built without Android Studio: compile `MainActivity.java` with `javac`, convert the classes to `classes.dex` with `d8` from R8, generate `AndroidManifest.xml` and `resources.arsc` with `node android/make-manifest.js` and `node android/make-resources.js`, zip them together with `res/` and `assets/www/`, and sign the zip with `apksig`.
