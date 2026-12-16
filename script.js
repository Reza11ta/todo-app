'use strict';

/* =========================================================================
   My Space — a small personal app (tasks, weekly schedule, notes)
   Everything is saved in localStorage. No server, no libraries.

   Sections
     1.  Helpers
     2.  Settings and language
     3.  Jalali and Gregorian calendar
     4.  Data store
     5.  Small UI pieces (sheet, toast, dialog)
     6.  Tasks
     7.  Categories
     8.  Schedule
     9.  Notes
     10. Date picker
     11. Settings page
     12. Views, shortcuts and start up
   ========================================================================= */


/* =========================================================================
   1. Helpers
   ========================================================================= */

const $  = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/** Make a short random id. */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** Add a leading zero: 7 -> "07". */
const pad2 = n => String(n).padStart(2, '0');

/** Make text safe before putting it into HTML. */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

/** Cut long text for previews. */
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);


/* =========================================================================
   2. Settings and language
   ========================================================================= */

const SETTINGS_KEY = 'myspace.settings.v1';

const STRINGS = {
  en: {
    metaDescription: 'A small personal app for tasks, a weekly schedule and quick notes. Works offline.',

    tasks: 'Tasks',
    schedule: 'Schedule',
    notes: 'Notes',
    settings: 'Settings',
    settingsSub: 'Make the app fit you',
    addNew: 'Add new',

    nothingHereYet: 'Nothing here yet',
    openCount: '{n} open',
    lateCount: '{n} late',
    manageCategories: 'Manage categories',
    quickAdd: 'Quick add a task',
    searchTasks: 'Search tasks',
    sortTasks: 'Sort tasks',
    sortSmart: 'Smart',
    sortNewest: 'Newest',
    sortDateAsc: 'Date ↑',
    sortDateDesc: 'Date ↓',
    sortPriorityHigh: 'Priority ↓',
    sortPriorityLow: 'Priority ↑',
    filterAll: 'All',
    filterToday: 'Today',
    filterUpcoming: 'Upcoming',
    filterOverdue: 'Overdue',
    filterUrgent: 'Urgent',
    filterOpen: 'Open',
    filterDone: 'Done',
    allLists: 'All lists',
    noList: 'No list',

    pri0: 'Not important',
    pri1: 'Low',
    pri2: 'Medium',
    pri3: 'High',
    pri4: 'Urgent',

    overdue: 'Overdue',
    today: 'Today',
    tomorrow: 'Tomorrow',

    newTask: 'New task',
    editTask: 'Edit task',
    title: 'Title',
    todoTitlePlaceholder: 'What do you need to do?',
    details: 'Details',
    optional: 'optional',
    todoDescPlaceholder: 'Add a note for yourself',
    priority: 'Priority',
    dueDate: 'Due date',
    noDate: 'No date',
    clearDate: 'Clear date',
    category: 'Category',
    save: 'Save',
    del: 'Delete',
    cancel: 'Cancel',
    done: 'Done',
    close: 'Close',
    back: 'Back',
    add: 'Add',
    undo: 'Undo',
    areYouSure: 'Are you sure?',

    pleaseWriteTitle: 'Please write a title first.',
    pleaseWriteName: 'Please write a name first.',
    couldNotSave: 'Could not save. Your storage may be full.',
    taskDeleted: 'Task deleted',
    saved: 'Saved',

    noTasksTitle: 'No tasks yet',
    noTasksText: 'Add your first task in the box above.',
    nothingHere: 'Nothing here',
    noTaskMatch: 'No task matches this filter.',
    markOpen: 'Mark as open',
    markDone: 'Mark as done',

    categories: 'Categories',
    newCategoryName: 'New category name',
    renameHint: 'Tap a name to rename it.',
    noCategories: 'No categories yet. Add one above to group your tasks.',
    deleteCategoryAria: 'Delete category',
    deleteCategoryTitle: 'Delete category?',
    deleteCategoryText: '"{name}" will be removed. Its tasks stay, but they will have no list.',

    weekday0: 'Saturday',
    weekday1: 'Sunday',
    weekday2: 'Monday',
    weekday3: 'Tuesday',
    weekday4: 'Wednesday',
    weekday5: 'Thursday',
    weekday6: 'Friday',
    weekdayShort0: 'Sat',
    weekdayShort1: 'Sun',
    weekdayShort2: 'Mon',
    weekdayShort3: 'Tue',
    weekdayShort4: 'Wed',
    weekdayShort5: 'Thu',
    weekdayShort6: 'Fri',

    weekBtn: 'Week',
    dayBtn: 'Day',
    yourWholeWeek: 'Your whole week',
    freeDay: 'Free day',
    nothingPlanned: 'Nothing planned',
    dayFreeText: 'This day is free. Tap + to add an activity.',
    isFree: '{day} is free',
    activitiesOn: '{n} activity on {day}',
    activitiesOnPlural: '{n} activities on {day}',

    newActivity: 'New activity',
    editActivity: 'Edit activity',
    activity: 'Activity',
    activityPlaceholder: 'For example: Math class',
    repeatsEveryWeekOn: 'Repeats every week on',
    time: 'Time',
    from: 'From',
    to: 'To',
    type: 'Type',
    eventDescPlaceholder: 'Room, place, link...',
    timeClash: 'Time clash',
    timeRangeTo: 'to',
    pickAtLeastOneDay: 'Pick at least one day.',
    endAfterStart: 'The end time must be after the start.',
    activityDeleted: 'Activity deleted',
    typeClass: 'Class',
    typeWork: 'Work',
    typeStudy: 'Study',
    typePersonal: 'Personal',
    typeOther: 'Other',

    searchNotes: 'Search notes',
    sortNotes: 'Sort notes',
    sortUpdated: 'Updated',
    sortTitle: 'Title A-Z',
    noteCountOne: '{n} note',
    noteCountMany: '{n} notes',
    pinnedCount: '{n} pinned',
    noNotesTitle: 'No notes yet',
    noNotesText: 'Tap + to write your first note.',
    noNoteMatch: 'No note matches your search.',
    untitled: 'Untitled',
    pinNote: 'Pin note',
    unpinNote: 'Unpin note',
    editNote: 'Edit note',
    newNote: 'New note',
    note: 'Note',
    noteTitlePlaceholder: 'Note title',
    noteContentPlaceholder: 'Write something short and useful...',
    tags: 'Tags',
    tagsPlaceholder: 'Separate with commas',
    noteDeleted: 'Note deleted',
    pickerNext: 'Next',

    calendar: 'Calendar',
    calendarDesc: 'Choose how dates are shown',
    calJalali: 'Persian (Jalali)',
    calGregorian: 'Gregorian',
    language: 'Language',
    languageDesc: 'Choose the language of the app',
    theme: 'Theme',
    themeDesc: 'Choose the colors of the app',
    themeDark: 'Black & red',
    themeLight: 'White & blue',
    creditPrefix: 'Made with ☕ by',

    seedWork: 'Work',
    seedPersonal: 'Personal',
    seedTodo1: 'Welcome! Tap the circle to finish a task',
    seedTodo1Desc: 'Tap the card itself to edit it.',
    seedTodo2: 'Add my own tasks',
    seedTodo3: 'Try the Schedule tab',
    seedTodo3Desc: 'Add a weekly class or activity.',
    seedEvent1: 'Morning study',
    seedEvent1Desc: 'A small weekly plan',
    seedEvent2: 'Team call',
    seedNoteTitle: 'Welcome',
    seedNoteContent: 'Notes save on their own while you type.',
    seedTag: 'start'
  },

  de: {
    metaDescription: 'Eine kleine persönliche App für Aufgaben, einen Wochenplan und schnelle Notizen. Funktioniert offline.',

    tasks: 'Aufgaben',
    schedule: 'Zeitplan',
    notes: 'Notizen',
    settings: 'Einstellungen',
    settingsSub: 'Passe die App an dich an',
    addNew: 'Neu hinzufügen',

    nothingHereYet: 'Noch nichts hier',
    openCount: '{n} offen',
    lateCount: '{n} überfällig',
    manageCategories: 'Kategorien verwalten',
    quickAdd: 'Aufgabe schnell hinzufügen',
    searchTasks: 'Aufgaben suchen',
    sortTasks: 'Aufgaben sortieren',
    sortSmart: 'Smart',
    sortNewest: 'Neueste',
    sortDateAsc: 'Datum ↑',
    sortDateDesc: 'Datum ↓',
    sortPriorityHigh: 'Priorität ↓',
    sortPriorityLow: 'Priorität ↑',
    filterAll: 'Alle',
    filterToday: 'Heute',
    filterUpcoming: 'Demnächst',
    filterOverdue: 'Überfällig',
    filterUrgent: 'Dringend',
    filterOpen: 'Offen',
    filterDone: 'Erledigt',
    allLists: 'Alle Listen',
    noList: 'Keine Liste',

    pri0: 'Nicht wichtig',
    pri1: 'Niedrig',
    pri2: 'Mittel',
    pri3: 'Hoch',
    pri4: 'Dringend',

    overdue: 'Überfällig',
    today: 'Heute',
    tomorrow: 'Morgen',

    newTask: 'Neue Aufgabe',
    editTask: 'Aufgabe bearbeiten',
    title: 'Titel',
    todoTitlePlaceholder: 'Was musst du tun?',
    details: 'Details',
    optional: 'optional',
    todoDescPlaceholder: 'Füge eine Notiz für dich hinzu',
    priority: 'Priorität',
    dueDate: 'Fällig am',
    noDate: 'Kein Datum',
    clearDate: 'Datum entfernen',
    category: 'Kategorie',
    save: 'Speichern',
    del: 'Löschen',
    cancel: 'Abbrechen',
    done: 'Fertig',
    close: 'Schließen',
    back: 'Zurück',
    add: 'Hinzufügen',
    undo: 'Rückgängig',
    areYouSure: 'Bist du sicher?',

    pleaseWriteTitle: 'Bitte schreibe zuerst einen Titel.',
    pleaseWriteName: 'Bitte schreibe zuerst einen Namen.',
    couldNotSave: 'Speichern nicht möglich. Dein Speicher ist vielleicht voll.',
    taskDeleted: 'Aufgabe gelöscht',
    saved: 'Gespeichert',

    noTasksTitle: 'Noch keine Aufgaben',
    noTasksText: 'Füge deine erste Aufgabe im Feld oben hinzu.',
    nothingHere: 'Nichts hier',
    noTaskMatch: 'Keine Aufgabe passt zu diesem Filter.',
    markOpen: 'Als offen markieren',
    markDone: 'Als erledigt markieren',

    categories: 'Kategorien',
    newCategoryName: 'Name der neuen Kategorie',
    renameHint: 'Tippe auf einen Namen, um ihn umzubenennen.',
    noCategories: 'Noch keine Kategorien. Füge oben eine hinzu, um deine Aufgaben zu gruppieren.',
    deleteCategoryAria: 'Kategorie löschen',
    deleteCategoryTitle: 'Kategorie löschen?',
    deleteCategoryText: '„{name}“ wird entfernt. Die Aufgaben bleiben, haben aber keine Liste mehr.',

    weekday0: 'Samstag',
    weekday1: 'Sonntag',
    weekday2: 'Montag',
    weekday3: 'Dienstag',
    weekday4: 'Mittwoch',
    weekday5: 'Donnerstag',
    weekday6: 'Freitag',
    weekdayShort0: 'Sa',
    weekdayShort1: 'So',
    weekdayShort2: 'Mo',
    weekdayShort3: 'Di',
    weekdayShort4: 'Mi',
    weekdayShort5: 'Do',
    weekdayShort6: 'Fr',

    weekBtn: 'Woche',
    dayBtn: 'Tag',
    yourWholeWeek: 'Deine ganze Woche',
    freeDay: 'Freier Tag',
    nothingPlanned: 'Nichts geplant',
    dayFreeText: 'Dieser Tag ist frei. Tippe auf +, um eine Aktivität hinzuzufügen.',
    isFree: '{day} ist frei',
    activitiesOn: '{n} Aktivität am {day}',
    activitiesOnPlural: '{n} Aktivitäten am {day}',

    newActivity: 'Neue Aktivität',
    editActivity: 'Aktivität bearbeiten',
    activity: 'Aktivität',
    activityPlaceholder: 'Zum Beispiel: Mathe',
    repeatsEveryWeekOn: 'Wiederholt sich jede Woche am',
    time: 'Uhrzeit',
    from: 'Von',
    to: 'Bis',
    type: 'Art',
    eventDescPlaceholder: 'Raum, Ort, Link ...',
    timeClash: 'Zeitüberschneidung',
    timeRangeTo: 'bis',
    pickAtLeastOneDay: 'Wähle mindestens einen Tag.',
    endAfterStart: 'Die Endzeit muss nach der Startzeit liegen.',
    activityDeleted: 'Aktivität gelöscht',
    typeClass: 'Unterricht',
    typeWork: 'Arbeit',
    typeStudy: 'Lernen',
    typePersonal: 'Persönlich',
    typeOther: 'Sonstiges',

    searchNotes: 'Notizen suchen',
    sortNotes: 'Notizen sortieren',
    sortUpdated: 'Aktualisiert',
    sortTitle: 'Titel A-Z',
    noteCountOne: '{n} Notiz',
    noteCountMany: '{n} Notizen',
    pinnedCount: '{n} angepinnt',
    noNotesTitle: 'Noch keine Notizen',
    noNotesText: 'Tippe auf +, um deine erste Notiz zu schreiben.',
    noNoteMatch: 'Keine Notiz passt zu deiner Suche.',
    untitled: 'Ohne Titel',
    pinNote: 'Notiz anpinnen',
    unpinNote: 'Notiz lösen',
    editNote: 'Notiz bearbeiten',
    newNote: 'Neue Notiz',
    note: 'Notiz',
    noteTitlePlaceholder: 'Titel der Notiz',
    noteContentPlaceholder: 'Schreibe etwas Kurzes und Nützliches ...',
    tags: 'Tags',
    tagsPlaceholder: 'Mit Kommas trennen',
    noteDeleted: 'Notiz gelöscht',
    pickerNext: 'Weiter',

    calendar: 'Kalender',
    calendarDesc: 'Wähle, wie Daten angezeigt werden',
    calJalali: 'Persisch (Jalali)',
    calGregorian: 'Gregorianisch',
    language: 'Sprache',
    languageDesc: 'Wähle die Sprache der App',
    theme: 'Design',
    themeDesc: 'Wähle die Farben der App',
    themeDark: 'Schwarz & Rot',
    themeLight: 'Weiß & Blau',
    creditPrefix: 'Mit ☕ gemacht von',

    seedWork: 'Arbeit',
    seedPersonal: 'Persönlich',
    seedTodo1: 'Willkommen! Tippe auf den Kreis, um eine Aufgabe zu erledigen',
    seedTodo1Desc: 'Tippe auf die Karte selbst, um sie zu bearbeiten.',
    seedTodo2: 'Eigene Aufgaben hinzufügen',
    seedTodo3: 'Probier den Zeitplan aus',
    seedTodo3Desc: 'Füge einen wöchentlichen Unterricht oder eine Aktivität hinzu.',
    seedEvent1: 'Morgens lernen',
    seedEvent1Desc: 'Ein kleiner Wochenplan',
    seedEvent2: 'Team-Anruf',
    seedNoteTitle: 'Willkommen',
    seedNoteContent: 'Notizen werden beim Tippen automatisch gespeichert.',
    seedTag: 'start'
  }
};

function loadSettings() {
  const out = {
    lang: (navigator.language || '').toLowerCase().startsWith('de') ? 'de' : 'en',
    calendar: 'jalali',
    theme: 'dark'
  };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return out;
    const saved = JSON.parse(raw) || {};
    if (saved.lang === 'de' || saved.lang === 'en') out.lang = saved.lang;
    if (saved.calendar === 'gregorian' || saved.calendar === 'jalali') out.calendar = saved.calendar;
    if (saved.theme === 'light' || saved.theme === 'dark') out.theme = saved.theme;
  } catch (err) {
    console.warn('Saved settings could not be read.', err);
  }
  return out;
}

let settings = loadSettings();

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.warn('Settings could not be saved.', err);
  }
}

/** Text in the chosen language. {name} placeholders are filled from vars. */
function t(key, vars) {
  const dict = STRINGS[settings.lang] || STRINGS.en;
  let text = Object.prototype.hasOwnProperty.call(dict, key) ? dict[key]
    : (Object.prototype.hasOwnProperty.call(STRINGS.en, key) ? STRINGS.en[key] : key);
  if (vars) {
    Object.keys(vars).forEach(k => { text = text.split('{' + k + '}').join(String(vars[k])); });
  }
  return text;
}


/* =========================================================================
   3. Jalali and Gregorian calendar
   Dates are kept as "serial day numbers" (days counted from a fixed point),
   which makes comparing two dates very easy. Saved task dates are always
   stored in the Jalali form "1405/07/13"; the screen shows them in the
   calendar chosen in Settings.
   ========================================================================= */

const EPOCH = 719528; // days between year 0 and 1970-01-01

const WEEKDAY_KEYS = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'];

/** Weekday index (0 = Saturday) -> full name in the chosen language. */
const weekdayName = i => t('weekday' + i);
/** Weekday index (0 = Saturday) -> short name in the chosen language. */
const weekdayShort = i => t('weekdayShort' + i);

/** Jalali date -> serial day number. */
function jToSerial(jy, jm, jd) {
  const y = jy + 1595;
  const monthDays = jm <= 6 ? (jm - 1) * 31 : (jm - 7) * 30 + 186;
  return -355668 + 365 * y + Math.floor(y / 33) * 8 + Math.floor(((y % 33) + 3) / 4) + monthDays + jd;
}

/** Serial day number -> Jalali date. */
function serialToJalali(serial) {
  // First guess: same year as the matching Gregorian year, then correct it.
  let jy = new Date((serial - EPOCH) * 86400000).getUTCFullYear() - 621;
  let d = serial - jToSerial(jy, 1, 1);

  if (d < 0) { jy -= 1; d = serial - jToSerial(jy, 1, 1); }
  if (d > 365) { jy += 1; d = serial - jToSerial(jy, 1, 1); }

  if (d <= 185) return { jy, jm: Math.floor(d / 31) + 1, jd: (d % 31) + 1 };

  d -= 186;
  return { jy, jm: Math.floor(d / 30) + 7, jd: (d % 30) + 1 };
}

/** Gregorian date -> serial day number. */
function gToSerial(gy, gm, gd) {
  return Math.floor(Date.UTC(gy, gm - 1, gd) / 86400000) + EPOCH;
}

/** Serial day number -> Gregorian date. */
function serialToGregorian(serial) {
  const d = new Date((serial - EPOCH) * 86400000);
  return { gy: d.getUTCFullYear(), gm: d.getUTCMonth() + 1, gd: d.getUTCDate() };
}

/** Today, as a serial day number (uses the phone clock). */
function todaySerial() {
  const n = new Date();
  return Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 86400000) + EPOCH;
}

/** Weekday index: 0 = Saturday ... 6 = Friday. */
function serialWeekday(serial) {
  const date = new Date((serial - EPOCH) * 86400000);
  return (date.getUTCDay() + 1) % 7;
}

function jDaysInMonth(jy, jm) {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return jToSerial(jy + 1, 1, 1) - jToSerial(jy, 1, 1) === 366 ? 30 : 29;
}

function gDaysInMonth(gy, gm) {
  return new Date(Date.UTC(gy, gm, 0)).getUTCDate();
}

/** {jy,jm,jd} -> "1405/07/13" */
const jStr = j => `${j.jy}/${pad2(j.jm)}/${pad2(j.jd)}`;

/** {gy,gm,gd} -> "2026/12/16" */
const gStr = g => `${g.gy}/${pad2(g.gm)}/${pad2(g.gd)}`;

/** "1405/07/13" -> serial day number, or null when it is not valid. */
function jParse(text) {
  const m = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(String(text || '').trim());
  if (!m) return null;
  const jy = +m[1], jm = +m[2], jd = +m[3];
  if (jm < 1 || jm > 12 || jd < 1 || jd > jDaysInMonth(jy, jm)) return null;
  return jToSerial(jy, jm, jd);
}

/** A serial day -> date text in the calendar chosen in Settings. */
function fmtSerial(serial) {
  return settings.calendar === 'gregorian'
    ? gStr(serialToGregorian(serial))
    : jStr(serialToJalali(serial));
}

/** A saved task date (always Jalali text) -> date text for the screen. */
function fmtStored(value) {
  const serial = jParse(value);
  return serial === null ? '' : fmtSerial(serial);
}

/** A saved timestamp -> serial day number. */
function timeToSerial(ms) {
  const d = new Date(Number(ms) || Date.now());
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) + EPOCH;
}


/* =========================================================================
   4. Data store
   ========================================================================= */

const STORAGE_KEY = 'myspace.data.v1';
let state = loadState();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      return {
        todos:      Array.isArray(data.todos) ? data.todos : [],
        categories: Array.isArray(data.categories) ? data.categories : [],
        events:     Array.isArray(data.events) ? data.events : [],
        notes:      Array.isArray(data.notes) ? data.notes : []
      };
    }
  } catch (err) {
    console.warn('Saved data could not be read.', err);
  }
  return seedData();
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    toast(t('couldNotSave'));
  }
}

/** A few friendly items the first time the app is opened. */
function seedData() {
  const t0 = todaySerial();
  const day = n => jStr(serialToJalali(t0 + n));

  const work = { id: uid(), name: t('seedWork') };
  const home = { id: uid(), name: t('seedPersonal') };
  const now = Date.now();

  return {
    categories: [work, home],
    todos: [
      { id: uid(), title: t('seedTodo1'),
        desc: t('seedTodo1Desc'), priority: 2, date: day(0),
        categoryId: home.id, done: false, createdAt: now },
      { id: uid(), title: t('seedTodo2'),
        desc: '', priority: 3, date: day(1),
        categoryId: work.id, done: false, createdAt: now - 1 },
      { id: uid(), title: t('seedTodo3'),
        desc: t('seedTodo3Desc'), priority: 1, date: '',
        categoryId: '', done: false, createdAt: now - 2 }
    ],
    events: [
      { id: uid(), title: t('seedEvent1'), desc: t('seedEvent1Desc'),
        days: [0, 2], start: '09:00', end: '10:30', type: 'study' },
      { id: uid(), title: t('seedEvent2'), desc: '',
        days: [1], start: '11:00', end: '12:00', type: 'work' }
    ],
    notes: [
      { id: uid(), title: t('seedNoteTitle'), content: t('seedNoteContent'),
        tags: [t('seedTag')], pinned: true, createdAt: now, updatedAt: now }
    ]
  };
}


/* =========================================================================
   5. Small UI pieces
   ========================================================================= */

const ui = {
  view: 'todo',
  todoFilter: 'all',      // all | today | upcoming | overdue | urgent | open | done
  todoCategory: 'all',    // all | none | <category id>
  todoSort: 'smart',
  todoSearch: '',
  noteSearch: '',
  noteTag: 'all',
  noteSort: 'updated',
  schedDay: 0,
  schedMode: 'day'        // day | week
};

/* ------------------------------- sheets -------------------------------- */

let openedSheet = null;

function openSheet(id) {
  if (openedSheet) openedSheet.classList.remove('is-open');
  openedSheet = document.getElementById(id);
  openedSheet.classList.add('is-open');
  $('#backdrop').classList.add('is-open');
  document.body.classList.add('sheet-open');
}

function closeSheet() {
  if (!openedSheet) return;
  if (openedSheet.id === 'sheet-note') flushNoteSave();
  openedSheet.classList.remove('is-open');
  openedSheet = null;
  $('#backdrop').classList.remove('is-open');
  document.body.classList.remove('sheet-open');
}

/* -------------------------------- toast -------------------------------- */

let toastTimer = null;
let toastAction = null;

function toast(message, actionLabel, onAction) {
  const box = $('#toast');
  const btn = $('#toast-btn');
  $('#toast-text').textContent = message;

  toastAction = onAction || null;
  btn.hidden = !actionLabel;
  btn.textContent = actionLabel || '';

  box.classList.add('is-open');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.classList.remove('is-open'); toastAction = null; }, 4000);
}

$('#toast-btn').addEventListener('click', () => {
  const run = toastAction;
  toastAction = null;
  $('#toast').classList.remove('is-open');
  if (run) run();
});

/* ------------------------------- confirm ------------------------------- */

let dialogAnswer = null;

function confirmDialog(title, text, okLabel) {
  $('#dialog-title').textContent = title;
  $('#dialog-text').textContent = text;
  $('#dialog-ok').textContent = okLabel || t('del');
  $('#dialog-wrap').classList.add('is-open');
  return new Promise(resolve => { dialogAnswer = resolve; });
}

function answerDialog(value) {
  $('#dialog-wrap').classList.remove('is-open');
  if (dialogAnswer) { dialogAnswer(value); dialogAnswer = null; }
}

$('#dialog-ok').addEventListener('click', () => answerDialog(true));
$('#dialog-cancel').addEventListener('click', () => answerDialog(false));
$('#dialog-wrap').addEventListener('click', e => {
  if (e.target.id === 'dialog-wrap') answerDialog(false);   // tap outside = cancel
});

/* --------------------------- shared building blocks --------------------- */

function emptyState(icon, title, text) {
  return `<div class="empty">${icon}<b>${esc(title)}</b><span>${esc(text)}</span></div>`;
}

const ICONS = {
  check: '<svg class="ic" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  task:  '<svg class="ic" viewBox="0 0 24 24"><path d="M4 6.5l1.6 1.6L8.6 5"/><path d="M4 12.5l1.6 1.6L8.6 11"/><path d="M4 18.5l1.6 1.6L8.6 17"/><path d="M12 6.5h8M12 12.5h8M12 18.5h8"/></svg>',
  clock: '<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 1.9"/></svg>',
  note:  '<svg class="ic" viewBox="0 0 24 24"><path d="M6.5 3.5h7l5 5v12a1.5 1.5 0 0 1-1.5 1.5H6.5A1.5 1.5 0 0 1 5 20.5v-15a2 2 0 0 1 1.5-2z"/><path d="M13.5 3.5v5h5"/></svg>',
  star:  '<svg class="ic" viewBox="0 0 24 24"><path d="M12 3.6l2.6 5.3 5.8.85-4.2 4.1 1 5.8L12 16.9l-5.2 2.75 1-5.8-4.2-4.1 5.8-.85z"/></svg>',
  trash: '<svg class="ic sm" viewBox="0 0 24 24"><path d="M4 7h16M9.5 7V5.5A1.5 1.5 0 0 1 11 4h2a1.5 1.5 0 0 1 1.5 1.5V7"/><path d="M6.5 7l.8 12.1A2 2 0 0 0 9.3 21h5.4a2 2 0 0 0 2-1.9L17.5 7"/></svg>'
};

/* =========================================================================
   6. Tasks
   ========================================================================= */

const PRIORITIES = [
  { id: 0, nameKey: 'pri0', color: 'var(--pri-0)' },
  { id: 1, nameKey: 'pri1', color: 'var(--pri-1)' },
  { id: 2, nameKey: 'pri2', color: 'var(--pri-2)' },
  { id: 3, nameKey: 'pri3', color: 'var(--pri-3)' },
  { id: 4, nameKey: 'pri4', color: 'var(--pri-4)' }
];

const TODO_FILTERS = [
  { id: 'all',      nameKey: 'filterAll' },
  { id: 'today',    nameKey: 'filterToday' },
  { id: 'upcoming', nameKey: 'filterUpcoming' },
  { id: 'overdue',  nameKey: 'filterOverdue' },
  { id: 'urgent',   nameKey: 'filterUrgent' },
  { id: 'open',     nameKey: 'filterOpen' },
  { id: 'done',     nameKey: 'filterDone' }
];

let todoDraft = { id: null, date: '', categoryId: '', priority: 2 };
let lastToggled = null;

const priorityOf = id => PRIORITIES[id] || PRIORITIES[2];
const priorityValue = todo => (PRIORITIES[todo.priority] ? todo.priority : 2);
const categoryName = id => (state.categories.find(c => c.id === id) || {}).name || '';
/** The task date as a number, or null when it has no valid date. */
const dateSerial = todo => (todo.date ? jParse(todo.date) : null);

/** Short label for a task date, in the calendar chosen in Settings. */
function datePill(todo) {
  const s = jParse(todo.date);
  if (s === null) return '';

  const today = todaySerial();
  const label = fmtSerial(s);
  let cls = 'pill';
  let text = label;

  if (!todo.done && s < today)        { cls += ' late'; text = `${t('overdue')} · ${label}`; }
  else if (!todo.done && s === today) { cls += ' urgent'; text = t('today'); }
  else if (s === today + 1)           { text = t('tomorrow'); }

  return `<span class="${cls}">${esc(text)}</span>`;
}

/** All the tasks that should be shown right now, in the right order. */
function visibleTodos() {
  const today = todaySerial();
  const words = ui.todoSearch.trim().toLowerCase();
  let list = state.todos.slice();

  if (words) {
    list = list.filter(todo => ((todo.title || '') + ' ' + (todo.desc || '')).toLowerCase().includes(words));
  }

  switch (ui.todoFilter) {
    case 'today':
      list = list.filter(todo => dateSerial(todo) === today && !todo.done); break;
    case 'upcoming':
      list = list.filter(todo => { const s = dateSerial(todo); return s !== null && s > today && !todo.done; }); break;
    case 'overdue':
      list = list.filter(todo => { const s = dateSerial(todo); return s !== null && s < today && !todo.done; }); break;
    case 'urgent':
      list = list.filter(todo => priorityValue(todo) === 4 && !todo.done); break;
    case 'open':
      list = list.filter(todo => !todo.done); break;
    case 'done':
      list = list.filter(todo => todo.done); break;
  }

  if (ui.todoCategory === 'none') {
    list = list.filter(todo => !categoryName(todo.categoryId));
  } else if (ui.todoCategory !== 'all') {
    list = list.filter(todo => todo.categoryId === ui.todoCategory);
  }

  const compare = {
    smart:        (a, b) => (priorityValue(b) - priorityValue(a)) || ((dateSerial(a) ?? Infinity) - (dateSerial(b) ?? Infinity)) || (b.createdAt - a.createdAt),
    newest:       (a, b) => b.createdAt - a.createdAt,
    priorityHigh: (a, b) => priorityValue(b) - priorityValue(a),
    priorityLow:  (a, b) => priorityValue(a) - priorityValue(b),
    dateAsc:      (a, b) => (dateSerial(a) ?? Infinity) - (dateSerial(b) ?? Infinity),
    dateDesc:     (a, b) => (dateSerial(b) ?? -Infinity) - (dateSerial(a) ?? -Infinity)
  }[ui.todoSort] || ((a, b) => b.createdAt - a.createdAt);

  list.sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;   // finished tasks always go last
    return compare(a, b);
  });

  return list;
}

function renderTodoFilters() {
  let html = TODO_FILTERS.map(f =>
    `<button class="chip ${ui.todoFilter === f.id ? 'is-active' : ''}" data-filter="${f.id}">${esc(t(f.nameKey))}</button>`
  ).join('');

  if (state.categories.length) {
    html += '<span class="chip-sep"></span>';
    html += `<button class="chip ${ui.todoCategory === 'all' ? 'is-active' : ''}" data-cat="all">${esc(t('allLists'))}</button>`;
    html += state.categories.map(c =>
      `<button class="chip ${ui.todoCategory === c.id ? 'is-active' : ''}" data-cat="${c.id}"># ${esc(c.name)}</button>`
    ).join('');
    html += `<button class="chip ${ui.todoCategory === 'none' ? 'is-active' : ''}" data-cat="none"># ${esc(t('noList'))}</button>`;
  }

  $('#todo-filters').innerHTML = html;
}

function renderTodos() {
  const list = visibleTodos();
  const today = todaySerial();
  const open = state.todos.filter(todo => !todo.done).length;
  const late = state.todos.filter(todo => !todo.done && dateSerial(todo) !== null && dateSerial(todo) < today).length;

  $('#todo-sub').textContent = state.todos.length === 0
    ? t('nothingHereYet')
    : `${t('openCount', { n: open })}${late ? ` · ${t('lateCount', { n: late })}` : ''}`;

  renderTodoFilters();

  if (!list.length) {
    $('#todo-list').innerHTML = state.todos.length === 0
      ? emptyState(ICONS.task, t('noTasksTitle'), t('noTasksText'))
      : emptyState(ICONS.task, t('nothingHere'), t('noTaskMatch'));
    return;
  }

  $('#todo-list').innerHTML = list.map(todo => {
    const p = priorityOf(todo.priority);
    const cat = categoryName(todo.categoryId);

    return `<div class="todo ${todo.done ? 'is-done' : ''}"
                 data-id="${todo.id}" style="--pri:${p.color}">
      <button class="check ${lastToggled === todo.id ? 'pop' : ''}" data-check="${todo.id}"
              aria-label="${esc(t(todo.done ? 'markOpen' : 'markDone'))}">${ICONS.check}</button>
      <div class="todo-body">
        <div class="todo-title">${esc(todo.title)}</div>
        ${todo.desc ? `<div class="todo-desc">${esc(todo.desc)}</div>` : ''}
        <div class="todo-meta">
          <span class="pill ${['none', 'low', 'medium', 'high', 'urgent'][priorityValue(todo)]}">${esc(t(p.nameKey))}</span>
          ${datePill(todo)}
          ${cat ? `<span class="pill">${esc(cat)}</span>` : ''}
        </div>
      </div>
    </div>`;
  }).join('');

  lastToggled = null;
}

function toggleTodo(id) {
  const todo = state.todos.find(x => x.id === id);
  if (!todo) return;
  todo.done = !todo.done;
  todo.doneAt = todo.done ? Date.now() : null;
  if (todo.done) lastToggled = todo.id;
  save();
  renderTodos();
}

function deleteTodo(id, silent) {
  const index = state.todos.findIndex(x => x.id === id);
  if (index < 0) return;
  const [removed] = state.todos.splice(index, 1);
  save();
  renderTodos();
  if (!silent) {
    toast(t('taskDeleted'), t('undo'), () => {
      state.todos.splice(index, 0, removed);
      save();
      renderTodos();
    });
  }
}

/* ------------------------------ task sheet ------------------------------ */

function openTodoSheet(id) {
  const todo = id ? state.todos.find(x => x.id === id) : null;

  todoDraft = {
    id: todo ? todo.id : null,
    date: todo ? (todo.date || '') : '',
    categoryId: todo ? (todo.categoryId || '')
      : (ui.todoCategory !== 'all' && ui.todoCategory !== 'none' ? ui.todoCategory : ''),
    priority: todo ? priorityValue(todo) : 2
  };

  $('#sheet-todo-title').textContent = t(todo ? 'editTask' : 'newTask');
  $('#todo-title').value = todo ? todo.title : '';
  $('#todo-desc').value = todo ? (todo.desc || '') : '';
  $('#todo-delete').hidden = !todo;

  closePicker();
  renderPriorityChips();
  renderCategoryChips();
  updateDateButton();

  openSheet('sheet-todo');
  if (!todo) setTimeout(() => $('#todo-title').focus(), 340);
}

function renderPriorityChips() {
  $('#todo-priority').innerHTML = PRIORITIES.map(p =>
    `<button class="chip ${todoDraft.priority === p.id ? 'is-active' : ''}" data-pri="${p.id}">${esc(t(p.nameKey))}</button>`
  ).join('');
}

function renderCategoryChips() {
  const none = `<button class="chip ${!todoDraft.categoryId ? 'is-active' : ''}" data-pick-cat="">${esc(t('noList'))}</button>`;
  $('#todo-category').innerHTML = none + state.categories.map(c =>
    `<button class="chip ${todoDraft.categoryId === c.id ? 'is-active' : ''}" data-pick-cat="${c.id}">${esc(c.name)}</button>`
  ).join('');
}

function updateDateButton() {
  const btn = $('#todo-date-btn');
  btn.textContent = todoDraft.date ? fmtStored(todoDraft.date) : t('noDate');
  btn.classList.toggle('is-empty', !todoDraft.date);
  $('#todo-date-clear').hidden = !todoDraft.date;
}

/* task sheet events */
$('#todo-priority').addEventListener('click', e => {
  const btn = e.target.closest('[data-pri]');
  if (!btn) return;
  todoDraft.priority = +btn.dataset.pri;
  renderPriorityChips();
});

$('#todo-category').addEventListener('click', e => {
  const btn = e.target.closest('[data-pick-cat]');
  if (!btn) return;
  todoDraft.categoryId = btn.dataset.pickCat;
  renderCategoryChips();
});

$('#todo-date-btn').addEventListener('click', () => {
  const panel = $('#todo-picker');
  if (panel.classList.contains('is-open')) return closePicker();
  openPicker(todoDraft.date);
});

$('#todo-date-clear').addEventListener('click', () => {
  todoDraft.date = '';
  updateDateButton();
});

$('#todo-save').addEventListener('click', () => {
  const title = $('#todo-title').value.trim();
  if (!title) { toast(t('pleaseWriteTitle')); return; }

  const data = {
    title,
    desc: $('#todo-desc').value.trim(),
    priority: todoDraft.priority,
    date: todoDraft.date,
    categoryId: todoDraft.categoryId
  };

  if (todoDraft.id) {
    const todo = state.todos.find(x => x.id === todoDraft.id);
    if (todo) Object.assign(todo, data);
  } else {
    state.todos.unshift(Object.assign({ id: uid(), done: false, createdAt: Date.now() }, data));
  }

  save();
  closeSheet();
  renderTodos();
});

$('#todo-delete').addEventListener('click', () => {
  const id = todoDraft.id;
  closeSheet();
  deleteTodo(id);
});

/* quick add */
$('#todo-quick').addEventListener('submit', e => {
  e.preventDefault();
  const input = $('#todo-quick-input');
  const title = input.value.trim();
  if (!title) return;

  state.todos.unshift({
    id: uid(),
    title,
    desc: '',
    priority: 2,
    date: '',
    categoryId: ui.todoCategory !== 'all' && ui.todoCategory !== 'none' ? ui.todoCategory : '',
    done: false,
    createdAt: Date.now()
  });

  input.value = '';
  save();
  renderTodos();
});

/* list events */
$('#todo-list').addEventListener('click', e => {
  const check = e.target.closest('[data-check]');
  if (check) { e.stopPropagation(); toggleTodo(check.dataset.check); return; }

  const card = e.target.closest('.todo');
  if (card) openTodoSheet(card.dataset.id);
});

$('#todo-filters').addEventListener('click', e => {
  const f = e.target.closest('[data-filter]');
  if (f) { ui.todoFilter = f.dataset.filter; renderTodos(); return; }

  const c = e.target.closest('[data-cat]');
  if (c) { ui.todoCategory = c.dataset.cat; renderTodos(); }
});

$('#todo-search').addEventListener('input', e => { ui.todoSearch = e.target.value; renderTodos(); });
$('#todo-sort').addEventListener('change', e => { ui.todoSort = e.target.value; renderTodos(); });


/* =========================================================================
   7. Categories
   ========================================================================= */

function renderCategories() {
  if (!state.categories.length) {
    $('#cat-list').innerHTML = `<p class="hint">${esc(t('noCategories'))}</p>`;
    return;
  }

  $('#cat-list').innerHTML = state.categories.map(c => `
    <div class="cat-row" data-id="${c.id}">
      <input class="cat-input" value="${esc(c.name)}" maxlength="30" data-rename="${c.id}">
      <button class="icon-btn sm" data-remove="${c.id}" aria-label="${esc(t('deleteCategoryAria'))}">${ICONS.trash}</button>
    </div>`).join('');
}

function addCategory() {
  const input = $('#cat-new');
  const name = input.value.trim();
  if (!name) { toast(t('pleaseWriteName')); return; }

  state.categories.push({ id: uid(), name });
  input.value = '';
  save();
  renderCategories();
  renderCategoryChips();
  renderTodos();
}

async function removeCategory(id) {
  const cat = state.categories.find(c => c.id === id);
  if (!cat) return;

  const ok = await confirmDialog(t('deleteCategoryTitle'), t('deleteCategoryText', { name: cat.name }), t('del'));
  if (!ok) return;

  state.categories = state.categories.filter(c => c.id !== id);
  state.todos.forEach(todo => { if (todo.categoryId === id) todo.categoryId = ''; });
  if (ui.todoCategory === id) ui.todoCategory = 'all';

  save();
  renderCategories();
  renderCategoryChips();
  renderTodos();
}

$('#cat-add').addEventListener('click', addCategory);
$('#cat-new').addEventListener('keydown', e => { if (e.key === 'Enter') addCategory(); });

$('#cat-list').addEventListener('change', e => {
  const input = e.target.closest('[data-rename]');
  if (!input) return;
  const cat = state.categories.find(c => c.id === input.dataset.rename);
  if (!cat) return;

  const name = input.value.trim();
  if (!name) { input.value = cat.name; return; }

  cat.name = name;
  save();
  renderTodos();
  renderCategoryChips();
});

$('#cat-list').addEventListener('click', e => {
  const btn = e.target.closest('[data-remove]');
  if (btn) removeCategory(btn.dataset.remove);
});

$('#btn-categories').addEventListener('click', () => {
  renderCategories();
  openSheet('sheet-cats');
});


/* =========================================================================
   8. Schedule  (weekly, repeating)
   ========================================================================= */

const EVENT_TYPES = [
  { id: 'class',    nameKey: 'typeClass',    color: 'var(--type-class)' },
  { id: 'work',     nameKey: 'typeWork',     color: 'var(--type-work)' },
  { id: 'study',    nameKey: 'typeStudy',    color: 'var(--type-study)' },
  { id: 'personal', nameKey: 'typePersonal', color: 'var(--type-personal)' },
  { id: 'other',    nameKey: 'typeOther',    color: 'var(--type-other)' }
];

let eventDraft = { id: null, days: [], type: 'class' };

const typeOf = id => EVENT_TYPES.find(tp => tp.id === id) || EVENT_TYPES[4];

/** "09:30" -> 570 minutes, easy to compare. */
const minutes = time => {
  const [h, m] = String(time || '0:0').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

const eventsOnDay = day => state.events
  .filter(ev => (ev.days || []).includes(day))
  .sort((a, b) => minutes(a.start) - minutes(b.start));

/** Which events on a day overlap in time. */
function clashIds(list) {
  const ids = new Set();
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (minutes(a.start) < minutes(b.end) && minutes(b.start) < minutes(a.end)) {
        ids.add(a.id).add(b.id);
      }
    }
  }
  return ids;
}

function eventCard(ev, clashes) {
  const type = typeOf(ev.type);
  const typeName = t(type.nameKey);
  return `<div class="card event" data-id="${ev.id}" style="--accent:${type.color}">
    <div class="event-time">
      <span>${esc(ev.start)}</span>
      <span class="event-dash">${esc(t('timeRangeTo'))}</span>
      <span>${esc(ev.end)}</span>
    </div>
    <div class="event-body">
      <div class="event-title">${esc(ev.title)}</div>
      ${ev.desc ? `<div class="event-desc">${esc(ev.desc)}</div>` : ''}
      <div class="event-meta">
        <span class="pill">${esc(typeName)}</span>
        ${clashes.has(ev.id) ? `<span class="pill warn">${esc(t('timeClash'))}</span>` : ''}
      </div>
    </div>
  </div>`;
}

function renderSchedule() {
  const today = todaySerial();
  const todayIdx = serialWeekday(today);
  const weekStart = today - todayIdx;
  if (ui.schedDay < 0 || ui.schedDay > 6) ui.schedDay = todayIdx;

  /* --- week strip --- */
  $('#week-strip').innerHTML = WEEKDAY_KEYS.map((_, i) => {
    const daySerial = weekStart + i;
    const num = settings.calendar === 'gregorian'
      ? serialToGregorian(daySerial).gd
      : serialToJalali(daySerial).jd;
    const has = state.events.some(ev => (ev.days || []).includes(i));
    const cls = ['day-pill'];
    if (i === todayIdx) cls.push('is-today');
    if (i === ui.schedDay) cls.push('is-active');

    return `<button class="${cls.join(' ')}" data-day="${i}">
      <span class="day-name">${esc(weekdayShort(i))}</span>
      <span class="day-num">${num}</span>
      ${has ? '<span class="dot"></span>' : ''}
    </button>`;
  }).join('');

  /* --- today / week label --- */
  const list = $('#sched-list');

  if (ui.schedMode === 'day') {
    const evs = eventsOnDay(ui.schedDay);
    const clashes = clashIds(evs);
    const dayName = weekdayName(ui.schedDay);

    $('#sched-sub').textContent = evs.length
      ? t(evs.length === 1 ? 'activitiesOn' : 'activitiesOnPlural', { n: evs.length, day: dayName })
      : t('isFree', { day: dayName });

    list.innerHTML = evs.length
      ? `<div class="day-group-head ${ui.schedDay === todayIdx ? 'is-today' : ''}">
           <b>${esc(dayName)}</b><span>${esc(fmtSerial(weekStart + ui.schedDay))}</span>
         </div>` + evs.map(ev => eventCard(ev, clashes)).join('')
      : emptyState(ICONS.clock, t('nothingPlanned'), t('dayFreeText'));
    return;
  }

  /* --- week view --- */
  $('#sched-sub').textContent = t('yourWholeWeek');

  list.innerHTML = WEEKDAY_KEYS.map((_, i) => {
    const evs = eventsOnDay(i);
    const clashes = clashIds(evs);

    return `<div class="day-group">
      <div class="day-group-head ${i === todayIdx ? 'is-today' : ''}">
        <b>${esc(weekdayName(i))}</b><span>${esc(fmtSerial(weekStart + i))}</span>
      </div>
      ${evs.length ? evs.map(ev => eventCard(ev, clashes)).join('') : `<div class="free-line">${esc(t('freeDay'))}</div>`}
    </div>`;
  }).join('');
}

function updateSchedModeButton() {
  $('#btn-sched-mode').textContent = t(ui.schedMode === 'day' ? 'weekBtn' : 'dayBtn');
}

/* ----------------------------- event sheet ------------------------------ */

function openEventSheet(id) {
  const ev = id ? state.events.find(x => x.id === id) : null;

  eventDraft = {
    id: ev ? ev.id : null,
    days: ev ? (ev.days || []).slice() : [ui.schedDay],
    type: ev ? ev.type : 'class'
  };

  $('#sheet-event-title').textContent = t(ev ? 'editActivity' : 'newActivity');
  $('#event-title').value = ev ? ev.title : '';
  $('#event-desc').value = ev ? (ev.desc || '') : '';
  $('#event-start').value = ev ? ev.start : '09:00';
  $('#event-end').value = ev ? ev.end : '10:00';
  $('#event-delete').hidden = !ev;

  renderDayChips();
  renderTypeChips();

  openSheet('sheet-event');
  if (!ev) setTimeout(() => $('#event-title').focus(), 340);
}

function renderDayChips() {
  $('#event-days').innerHTML = WEEKDAY_KEYS.map((_, i) =>
    `<button class="chip ${eventDraft.days.includes(i) ? 'is-active' : ''}" data-day="${i}">${esc(weekdayShort(i))}</button>`
  ).join('');
}

function renderTypeChips() {
  $('#event-types').innerHTML = EVENT_TYPES.map(tp => {
    const on = eventDraft.type === tp.id;
    const dot = `<span style="width:9px;height:9px;border-radius:50%;background:${on ? '#fff' : tp.color};display:inline-block"></span>`;
    return `<button class="chip ${on ? 'is-active' : ''}" data-type="${tp.id}">${dot}${esc(t(tp.nameKey))}</button>`;
  }).join('');
}

$('#event-days').addEventListener('click', e => {
  const btn = e.target.closest('[data-day]');
  if (!btn) return;
  const day = +btn.dataset.day;
  eventDraft.days = eventDraft.days.includes(day)
    ? eventDraft.days.filter(d => d !== day)
    : eventDraft.days.concat(day).sort((a, b) => a - b);
  renderDayChips();
});

$('#event-types').addEventListener('click', e => {
  const btn = e.target.closest('[data-type]');
  if (!btn) return;
  eventDraft.type = btn.dataset.type;
  renderTypeChips();
});

$('#event-save').addEventListener('click', () => {
  const title = $('#event-title').value.trim();
  if (!title) { toast(t('pleaseWriteName')); return; }
  if (!eventDraft.days.length) { toast(t('pickAtLeastOneDay')); return; }

  const start = $('#event-start').value || '09:00';
  const end = $('#event-end').value || '10:00';
  if (minutes(end) <= minutes(start)) { toast(t('endAfterStart')); return; }

  const data = {
    title,
    desc: $('#event-desc').value.trim(),
    days: eventDraft.days.slice(),
    start,
    end,
    type: eventDraft.type
  };

  if (eventDraft.id) {
    const event = state.events.find(e => e.id === eventDraft.id);
    if (event) Object.assign(event, data);
  } else {
    state.events.push(Object.assign({ id: uid() }, data));
  }

  save();
  closeSheet();
  renderSchedule();
});

$('#event-delete').addEventListener('click', () => {
  const id = eventDraft.id;
  const index = state.events.findIndex(e => e.id === id);
  closeSheet();
  if (index < 0) return;

  const [removed] = state.events.splice(index, 1);
  save();
  renderSchedule();
  toast(t('activityDeleted'), t('undo'), () => {
    state.events.splice(index, 0, removed);
    save();
    renderSchedule();
  });
});

$('#week-strip').addEventListener('click', e => {
  const btn = e.target.closest('[data-day]');
  if (!btn) return;
  ui.schedDay = +btn.dataset.day;
  ui.schedMode = 'day';
  updateSchedModeButton();
  renderSchedule();
});

$('#btn-sched-mode').addEventListener('click', () => {
  ui.schedMode = ui.schedMode === 'day' ? 'week' : 'day';
  updateSchedModeButton();
  renderSchedule();
});

$('#sched-list').addEventListener('click', e => {
  const card = e.target.closest('.event');
  if (card) openEventSheet(card.dataset.id);
});


/* =========================================================================
   9. Notes
   ========================================================================= */

let noteDraft = null;
let noteTimer = null;

function allTags() {
  const set = new Set();
  state.notes.forEach(n => (n.tags || []).forEach(tag => set.add(tag)));
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

function visibleNotes() {
  const words = ui.noteSearch.trim().toLowerCase();
  let list = state.notes.slice();

  if (words) {
    list = list.filter(n =>
      ((n.title || '') + ' ' + (n.content || '') + ' ' + (n.tags || []).join(' ')).toLowerCase().includes(words));
  }

  if (ui.noteTag !== 'all') list = list.filter(n => (n.tags || []).includes(ui.noteTag));

  const compare = {
    updated: (a, b) => b.updatedAt - a.updatedAt,
    created: (a, b) => b.createdAt - a.createdAt,
    title:   (a, b) => (a.title || '').localeCompare(b.title || '')
  }[ui.noteSort] || ((a, b) => b.updatedAt - a.updatedAt);

  list.sort((a, b) => (a.pinned === b.pinned ? 0 : (a.pinned ? -1 : 1)) || compare(a, b));
  return list;
}

function renderNoteTags() {
  const tags = allTags();
  if (!tags.length) { $('#note-tags').innerHTML = ''; return; }

  $('#note-tags').innerHTML =
    `<button class="chip ${ui.noteTag === 'all' ? 'is-active' : ''}" data-tag="all">${esc(t('filterAll'))}</button>` +
    tags.map(tag => `<button class="chip ${ui.noteTag === tag ? 'is-active' : ''}" data-tag="${esc(tag)}"># ${esc(tag)}</button>`).join('');
}

function renderNotes() {
  const list = visibleNotes();
  const pinned = state.notes.filter(n => n.pinned).length;
  const total = state.notes.length;

  $('#notes-sub').textContent = total === 0
    ? t('nothingHereYet')
    : `${t(total === 1 ? 'noteCountOne' : 'noteCountMany', { n: total })}${pinned ? ` · ${t('pinnedCount', { n: pinned })}` : ''}`;

  renderNoteTags();

  if (!list.length) {
    $('#notes-list').innerHTML = total === 0
      ? emptyState(ICONS.note, t('noNotesTitle'), t('noNotesText'))
      : emptyState(ICONS.note, t('nothingHere'), t('noNoteMatch'));
    return;
  }

  $('#notes-list').innerHTML = list.map(n => {
    const text = (n.content || '').trim();
    const tags = (n.tags || []).map(tag => `<span class="tag"># ${esc(tag)}</span>`).join('');
    const when = fmtSerial(timeToSerial(n.updatedAt || n.createdAt));

    return `<div class="card note" data-id="${n.id}">
      <div class="note-head">
        <div class="note-title ${n.title ? '' : 'is-untitled'}">${esc(cut(n.title || t('untitled'), 60))}</div>
        <button class="pin-btn ${n.pinned ? 'is-on' : ''}" data-pin="${n.id}"
                aria-label="${esc(t(n.pinned ? 'unpinNote' : 'pinNote'))}">${ICONS.star}</button>
      </div>
      ${text ? `<div class="note-text">${esc(cut(text, 220))}</div>` : ''}
      <div class="note-foot">
        <span class="note-date">${when}</span>
        ${tags}
      </div>
    </div>`;
  }).join('');
}

/* ------------------------------ note sheet ------------------------------ */

function openNoteSheet(id) {
  const note = id ? state.notes.find(n => n.id === id) : null;

  noteDraft = note
    ? Object.assign({}, note)
    : { id: null, title: '', content: '', tags: [], pinned: false, createdAt: null, updatedAt: null };

  $('#sheet-note-title').textContent = t(note ? 'editNote' : 'newNote');
  $('#note-title').value = note ? (note.title || '') : '';
  $('#note-content').value = note ? (note.content || '') : '';
  $('#note-tags-input').value = (note && Array.isArray(note.tags) ? note.tags : []).join(', ');
  $('#note-delete').hidden = !note;
  updatePinButton();
  flashSaved('');

  openSheet('sheet-note');
  if (!note) setTimeout(() => $('#note-title').focus(), 340);
}

function updatePinButton() {
  const on = !!(noteDraft && noteDraft.pinned);
  const btn = $('#note-pin');
  btn.classList.toggle('is-on', on);
  btn.setAttribute('aria-label', t(on ? 'unpinNote' : 'pinNote'));
  btn.setAttribute('aria-pressed', on ? 'true' : 'false');
}

function readTags(text) {
  return text.split(',')
    .map(tag => tag.trim().replace(/^#/, ''))
    .filter(Boolean)
    .slice(0, 6);
}

/** Save the open note. A brand-new empty note is simply thrown away. */
function saveNoteDraft() {
  if (!noteDraft) return;

  const title = $('#note-title').value.trim();
  const content = $('#note-content').value.trim();
  const tags = readTags($('#note-tags-input').value);

  // Only a brand-new note with nothing in it is thrown away.
  // An existing note must still save when the user clears all of its text,
  // and a pinned note is worth keeping even without any text.
  if (!noteDraft.id && !title && !content && !tags.length && !noteDraft.pinned) return;

  const now = Date.now();

  if (!noteDraft.id) {
    noteDraft.id = uid();
    noteDraft.createdAt = now;
    state.notes.unshift(noteDraft);
  }

  const note = state.notes.find(n => n.id === noteDraft.id);
  if (!note) return;

  note.title = title;
  note.content = content;
  note.tags = tags;
  note.pinned = noteDraft.pinned;
  note.updatedAt = now;
  noteDraft.updatedAt = now;

  save();
  renderNotes();
  flashSaved(t('saved'));
}

function flushNoteSave() {
  clearTimeout(noteTimer);
  noteTimer = null;
  saveNoteDraft();
}

function flashSaved(text) {
  const tag = $('#note-saved');
  if (!text) { tag.classList.remove('is-on'); return; }
  tag.textContent = text;
  tag.classList.add('is-on');
  setTimeout(() => tag.classList.remove('is-on'), 1400);
}

function scheduleNoteSave() {
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => { noteTimer = null; saveNoteDraft(); }, 500);
}

['#note-title', '#note-content', '#note-tags-input'].forEach(sel => {
  $(sel).addEventListener('input', () => { noteDraft && scheduleNoteSave(); });
});

$('#note-pin').addEventListener('click', () => {
  if (!noteDraft) return;
  noteDraft.pinned = !noteDraft.pinned;
  updatePinButton();
  // A pinned note is worth keeping even without text, so save it right away.
  clearTimeout(noteTimer);
  noteTimer = null;
  saveNoteDraft();
});

$('#note-done').addEventListener('click', () => {
  flushNoteSave();
  closeSheet();
});

$('#note-delete').addEventListener('click', () => {
  const id = noteDraft ? noteDraft.id : null;
  noteDraft = null;
  closeSheet();
  if (!id) return;

  const index = state.notes.findIndex(n => n.id === id);
  if (index < 0) return;

  const [removed] = state.notes.splice(index, 1);
  save();
  renderNotes();
  toast(t('noteDeleted'), t('undo'), () => {
    state.notes.splice(index, 0, removed);
    save();
    renderNotes();
  });
});

$('#notes-list').addEventListener('click', e => {
  const pin = e.target.closest('[data-pin]');
  if (pin) {
    e.stopPropagation();
    const note = state.notes.find(n => n.id === pin.dataset.pin);
    if (!note) return;
    note.pinned = !note.pinned;
    save();
    renderNotes();
    return;
  }

  const card = e.target.closest('.note');
  if (card) openNoteSheet(card.dataset.id);
});

$('#note-search').addEventListener('input', e => { ui.noteSearch = e.target.value; renderNotes(); });
$('#note-sort').addEventListener('change', e => { ui.noteSort = e.target.value; renderNotes(); });

$('#note-tags').addEventListener('click', e => {
  const btn = e.target.closest('[data-tag]');
  if (!btn) return;
  ui.noteTag = btn.dataset.tag;
  renderNotes();
});

/* =========================================================================
   10. Date picker (Jalali or Gregorian, follows the calendar in Settings)
   ========================================================================= */

let picker = { y: 1405, m: 1, mode: 'month', value: '', cal: 'jalali' };

/** Serial day number of a date in the picker's calendar. */
function pickerSerial(y, m, d, cal) {
  return cal === 'gregorian' ? gToSerial(y, m, d) : jToSerial(y, m, d);
}

function pickerDays(y, m, cal) {
  return cal === 'gregorian' ? gDaysInMonth(y, m) : jDaysInMonth(y, m);
}

function openPicker(value) {
  const current = jParse(value);                    // saved dates are always Jalali text
  const base = current !== null ? current : todaySerial();
  const cal = settings.calendar;

  if (cal === 'gregorian') {
    const g = serialToGregorian(base);
    picker.y = g.gy;
    picker.m = g.gm;
  } else {
    const j = serialToJalali(base);
    picker.y = j.jy;
    picker.m = j.jm;
  }

  picker.cal = cal;
  picker.mode = 'month';
  picker.value = value || '';

  drawPicker();
  const panel = $('#todo-picker');
  panel.classList.add('is-open');
  setTimeout(() => panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 320);
}

function closePicker() {
  const panel = $('#todo-picker');
  if (panel) panel.classList.remove('is-open');
}

function drawPicker() {
  const panel = $('#todo-picker');
  const cal = picker.cal;
  const today = todaySerial();
  const picked = jParse(picker.value);

  const head = `<div class="picker-head">
    <button class="picker-nav" data-picker="prev" aria-label="${esc(t('back'))}">
      <svg class="ic sm" viewBox="0 0 24 24"><path d="M14.5 6l-6 6 6 6"/></svg>
    </button>
    <button class="picker-label" data-picker="zoom">${picker.y}/${pad2(picker.m)}</button>
    <button class="picker-nav" data-picker="next" aria-label="${esc(t('pickerNext'))}">
      <svg class="ic sm" viewBox="0 0 24 24"><path d="M9.5 6l6 6-6 6"/></svg>
    </button>
  </div>`;

  let body;

  if (picker.mode === 'year') {
    const first = picker.y - 6;
    body = `<div class="picker-grid year-grid">` +
      Array.from({ length: 12 }, (_, i) => first + i).map(y =>
        `<button class="pk-year ${y === picker.y ? 'is-selected' : ''}" data-picker="year" data-year="${y}">${y}</button>`
      ).join('') + `</div>`;
  } else {
    const total = pickerDays(picker.y, picker.m, cal);
    const offset = serialWeekday(pickerSerial(picker.y, picker.m, 1, cal));

    let cells = WEEKDAY_KEYS.map((_, i) => `<div class="pk-wd">${esc(weekdayShort(i))}</div>`).join('');
    cells += Array.from({ length: offset }, () => '<div class="pk-empty"></div>').join('');

    for (let d = 1; d <= total; d++) {
      const serial = pickerSerial(picker.y, picker.m, d, cal);
      const isToday = serial === today;
      const isPicked = picked !== null && serial === picked;
      cells += `<button class="pk-day ${isToday ? 'is-today' : ''} ${isPicked ? 'is-selected' : ''}"
                        data-picker="day" data-day="${d}">${d}</button>`;
    }

    body = `<div class="picker-grid">${cells}</div>`;
  }

  const foot = `<div class="picker-foot">
    <button class="btn ghost sm" data-picker="today">${esc(t('today'))}</button>
    <button class="btn ghost sm" data-picker="clear">${esc(t('noDate'))}</button>
  </div>`;

  panel.innerHTML = head + body + foot;
}

$('#todo-picker').addEventListener('click', e => {
  const btn = e.target.closest('[data-picker]');
  if (!btn) return;
  const action = btn.dataset.picker;

  if (action === 'prev' || action === 'next') {
    const step = action === 'next' ? 1 : -1;
    if (picker.mode === 'year') {
      picker.y += step * 12;
    } else {
      picker.m += step;
      if (picker.m > 12) { picker.m = 1; picker.y++; }
      if (picker.m < 1) { picker.m = 12; picker.y--; }
    }
    drawPicker();
    return;
  }

  if (action === 'zoom') {
    picker.mode = picker.mode === 'month' ? 'year' : 'month';
    drawPicker();
    return;
  }

  if (action === 'year') {
    picker.y = +btn.dataset.year;
    picker.mode = 'month';
    drawPicker();
    return;
  }

  if (action === 'day') {
    const serial = pickerSerial(picker.y, picker.m, +btn.dataset.day, picker.cal);
    todoDraft.date = jStr(serialToJalali(serial));   // stored dates are always Jalali text
    updateDateButton();
    closePicker();
    return;
  }

  if (action === 'today') {
    todoDraft.date = jStr(serialToJalali(todaySerial()));
    updateDateButton();
    closePicker();
    return;
  }

  if (action === 'clear') {
    todoDraft.date = '';
    updateDateButton();
    closePicker();
  }
});


/* =========================================================================
   11. Settings page
   ========================================================================= */

function applyStaticText() {
  $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  $$('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  $$('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
}

function syncSettingsButtons() {
  $$('#set-calendar [data-calendar]').forEach(b => b.classList.toggle('is-active', b.dataset.calendar === settings.calendar));
  $$('#set-language [data-lang]').forEach(b => b.classList.toggle('is-active', b.dataset.lang === settings.lang));
  $$('#set-theme [data-theme-choice]').forEach(b => b.classList.toggle('is-active', b.dataset.themeChoice === settings.theme));
}

function applySettings() {
  document.documentElement.lang = settings.lang;
  document.documentElement.dataset.theme = settings.theme;

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', settings.theme === 'light' ? '#f4f6fb' : '#08080a');

  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', t('metaDescription'));

  applyStaticText();
  syncSettingsButtons();
}

function updateTodayPill() {
  const today = todaySerial();
  $('#today-pill').textContent = `${weekdayShort(serialWeekday(today))} · ${fmtSerial(today)}`;
}

function renderAll() {
  updateTodayPill();
  updateSchedModeButton();
  renderTodos();
  renderSchedule();
  renderNotes();
}

/* settings page events */
$('#set-calendar').addEventListener('click', e => {
  const btn = e.target.closest('[data-calendar]');
  if (!btn) return;
  settings.calendar = btn.dataset.calendar === 'gregorian' ? 'gregorian' : 'jalali';
  saveSettings();
  applySettings();
  renderAll();
});

$('#set-language').addEventListener('click', e => {
  const btn = e.target.closest('[data-lang]');
  if (!btn) return;
  settings.lang = btn.dataset.lang === 'de' ? 'de' : 'en';
  saveSettings();
  applySettings();
  renderAll();
});

$('#set-theme').addEventListener('click', e => {
  const btn = e.target.closest('[data-theme-choice]');
  if (!btn) return;
  settings.theme = btn.dataset.themeChoice === 'light' ? 'light' : 'dark';
  saveSettings();
  applySettings();
  renderAll();
});


/* =========================================================================
   12. Views, shortcuts and start up
   ========================================================================= */

let previousView = 'todo';

function switchView(name) {
  if (name === 'settings' && ui.view !== 'settings') previousView = ui.view;
  ui.view = name;
  $$('.view').forEach(v => v.classList.toggle('is-active', v.id === 'view-' + name));
  $$('.tab').forEach(tab => tab.classList.toggle('is-active', tab.dataset.view === name));
  document.body.classList.toggle('view-settings', name === 'settings');
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (name === 'todo') renderTodos();
  if (name === 'schedule') renderSchedule();
  if (name === 'notes') renderNotes();
}

$$('.tab').forEach(tab => tab.addEventListener('click', () => switchView(tab.dataset.view)));

$('#btn-settings').addEventListener('click', () => switchView('settings'));
$('#btn-settings-back').addEventListener('click', () => switchView(previousView || 'todo'));

$('#fab').addEventListener('click', () => {
  if (ui.view === 'todo') openTodoSheet(null);
  else if (ui.view === 'schedule') openEventSheet(null);
  else if (ui.view === 'notes') openNoteSheet(null);
});

/* close buttons, backdrop and the Escape key */
document.addEventListener('click', e => {
  if (e.target.closest('[data-close]')) closeSheet();
});
$('#backdrop').addEventListener('click', closeSheet);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeSheet(); answerDialog(false); }
});

/* first run */
function start() {
  ui.schedDay = serialWeekday(todaySerial());

  applySettings();

  $('#todo-sort').value = ui.todoSort;
  $('#note-sort').value = ui.noteSort;

  renderAll();
  save();
}

start();