'use strict';

/* =========================================================================
   My Space — a small personal app (tasks, weekly schedule, notes)
   Everything is saved in localStorage. No server, no libraries.

   Sections
     1.  Helpers
     2.  Jalali calendar
     3.  Data store
     4.  Small UI pieces (sheet, toast, dialog)
     5.  Tasks
     6.  Categories
     7.  Schedule
     8.  Notes
     9.  Shortcuts and start up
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
   2. Jalali calendar
   Dates are kept as "serial day numbers" (days counted from a fixed point),
   which makes comparing two dates very easy. The UI only ever shows Jalali.
   ========================================================================= */

const EPOCH = 719528; // days between year 0 and 1970-01-01

const WEEKDAYS       = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const WEEKDAYS_SHORT = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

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

/** {jy,jm,jd} -> "1405/07/13" */
const jStr = j => `${j.jy}/${pad2(j.jm)}/${pad2(j.jd)}`;

/** "1405/07/13" -> serial day number, or null when it is not valid. */
function jParse(text) {
  const m = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(String(text || '').trim());
  if (!m) return null;
  const jy = +m[1], jm = +m[2], jd = +m[3];
  if (jm < 1 || jm > 12 || jd < 1 || jd > jDaysInMonth(jy, jm)) return null;
  return jToSerial(jy, jm, jd);
}

/** A saved timestamp -> the Jalali date to show. */
function timeToJalali(ms) {
  const d = new Date(Number(ms) || Date.now());
  const serial = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) + EPOCH;
  return serialToJalali(serial);
}


/* =========================================================================
   3. Data store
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
    toast('Could not save. Your storage may be full.');
  }
}

/** A few friendly items the first time the app is opened. */
function seedData() {
  const t = todaySerial();
  const day = n => jStr(serialToJalali(t + n));

  const work = { id: uid(), name: 'Work' };
  const home = { id: uid(), name: 'Personal' };
  const now = Date.now();

  return {
    categories: [work, home],
    todos: [
      { id: uid(), title: 'Welcome! Tap the circle to finish a task',
        desc: 'Tap the card itself to edit it.', priority: 2, date: day(0),
        categoryId: home.id, done: false, createdAt: now },
      { id: uid(), title: 'Add my own tasks',
        desc: '', priority: 3, date: day(1),
        categoryId: work.id, done: false, createdAt: now - 1 },
      { id: uid(), title: 'Try the Schedule tab',
        desc: 'Add a weekly class or activity.', priority: 1, date: '',
        categoryId: '', done: false, createdAt: now - 2 }
    ],
    events: [
      { id: uid(), title: 'Morning study', desc: 'A small weekly plan',
        days: [0, 2], start: '09:00', end: '10:30', type: 'study' },
      { id: uid(), title: 'Team call', desc: '',
        days: [1], start: '11:00', end: '12:00', type: 'work' }
    ],
    notes: [
      { id: uid(), title: 'Welcome', content: 'Notes save on their own while you type.',
        tags: ['start'], pinned: true, createdAt: now, updatedAt: now }
    ]
  };
}


/* =========================================================================
   4. Small UI pieces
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
  $('#dialog-ok').textContent = okLabel || 'Delete';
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
   5. Tasks
   ========================================================================= */

const PRIORITIES = [
  { id: 0, name: 'Not important', color: '#55555f' },
  { id: 1, name: 'Low',           color: '#8a8a96' },
  { id: 2, name: 'Medium',        color: '#d9d9e2' },
  { id: 3, name: 'High',          color: '#ff6a7a' },
  { id: 4, name: 'Urgent',        color: '#ff2e42' }
];

const TODO_FILTERS = [
  { id: 'all',      name: 'All' },
  { id: 'today',    name: 'Today' },
  { id: 'upcoming', name: 'Upcoming' },
  { id: 'overdue',  name: 'Overdue' },
  { id: 'urgent',   name: 'Urgent' },
  { id: 'open',     name: 'Open' },
  { id: 'done',     name: 'Done' }
];

let todoDraft = { id: null, date: '', categoryId: '', priority: 2 };
let lastToggled = null;

const priorityOf = id => PRIORITIES[id] || PRIORITIES[2];
const priorityValue = t => (PRIORITIES[t.priority] ? t.priority : 2);
const categoryName = id => (state.categories.find(c => c.id === id) || {}).name || '';
/** The task date as a number, or null when it has no valid date. */
const dateSerial = t => (t.date ? jParse(t.date) : null);

/** Short label for a task date. */
function datePill(todo) {
  const s = jParse(todo.date);
  if (s === null) return '';

  const today = todaySerial();
  const label = jStr(serialToJalali(s));
  let cls = 'pill';
  let text = label;

  if (!todo.done && s < today)      { cls += ' late'; text = `Overdue · ${label}`; }
  else if (!todo.done && s === today) { cls += ' urgent'; text = 'Today'; }
  else if (s === today + 1)          { text = 'Tomorrow'; }

  return `<span class="${cls}">${esc(text)}</span>`;
}

/** All the tasks that should be shown right now, in the right order. */
function visibleTodos() {
  const today = todaySerial();
  const words = ui.todoSearch.trim().toLowerCase();
  let list = state.todos.slice();

  if (words) {
    list = list.filter(t => ((t.title || '') + ' ' + (t.desc || '')).toLowerCase().includes(words));
  }

  switch (ui.todoFilter) {
    case 'today':
      list = list.filter(t => dateSerial(t) === today && !t.done); break;
    case 'upcoming':
      list = list.filter(t => { const s = dateSerial(t); return s !== null && s > today && !t.done; }); break;
    case 'overdue':
      list = list.filter(t => { const s = dateSerial(t); return s !== null && s < today && !t.done; }); break;
    case 'urgent':
      list = list.filter(t => priorityValue(t) === 4 && !t.done); break;
    case 'open':
      list = list.filter(t => !t.done); break;
    case 'done':
      list = list.filter(t => t.done); break;
  }

  if (ui.todoCategory === 'none') {
    list = list.filter(t => !categoryName(t.categoryId));
  } else if (ui.todoCategory !== 'all') {
    list = list.filter(t => t.categoryId === ui.todoCategory);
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
    `<button class="chip ${ui.todoFilter === f.id ? 'is-active' : ''}" data-filter="${f.id}">${f.name}</button>`
  ).join('');

  if (state.categories.length) {
    html += '<span class="chip-sep"></span>';
    html += `<button class="chip ${ui.todoCategory === 'all' ? 'is-active' : ''}" data-cat="all">All lists</button>`;
    html += state.categories.map(c =>
      `<button class="chip ${ui.todoCategory === c.id ? 'is-active' : ''}" data-cat="${c.id}"># ${esc(c.name)}</button>`
    ).join('');
    html += `<button class="chip ${ui.todoCategory === 'none' ? 'is-active' : ''}" data-cat="none"># No list</button>`;
  }

  $('#todo-filters').innerHTML = html;
}

function renderTodos() {
  const list = visibleTodos();
  const today = todaySerial();
  const open = state.todos.filter(t => !t.done).length;
  const late = state.todos.filter(t => !t.done && dateSerial(t) !== null && dateSerial(t) < today).length;

  $('#todo-sub').textContent = state.todos.length === 0
    ? 'Nothing here yet'
    : `${open} open${late ? ` · ${late} late` : ''}`;

  renderTodoFilters();

  if (!list.length) {
    $('#todo-list').innerHTML = state.todos.length === 0
      ? emptyState(ICONS.task, 'No tasks yet', 'Add your first task in the box above.')
      : emptyState(ICONS.task, 'Nothing here', 'No task matches this filter.');
    return;
  }

  $('#todo-list').innerHTML = list.map(t => {
    const p = priorityOf(t.priority);
    const cat = categoryName(t.categoryId);

    return `<div class="todo ${t.done ? 'is-done' : ''}"
                 data-id="${t.id}" style="--pri:${p.color}">
      <button class="check ${lastToggled === t.id ? 'pop' : ''}" data-check="${t.id}"
              aria-label="${t.done ? 'Mark as open' : 'Mark as done'}">${ICONS.check}</button>
      <div class="todo-body">
        <div class="todo-title">${esc(t.title)}</div>
        ${t.desc ? `<div class="todo-desc">${esc(t.desc)}</div>` : ''}
        <div class="todo-meta">
          <span class="pill ${['none', 'low', 'medium', 'high', 'urgent'][priorityValue(t)]}">${p.name}</span>
          ${datePill(t)}
          ${cat ? `<span class="pill">${esc(cat)}</span>` : ''}
        </div>
      </div>
    </div>`;
  }).join('');

  lastToggled = null;
}

function toggleTodo(id) {
  const t = state.todos.find(x => x.id === id);
  if (!t) return;
  t.done = !t.done;
  t.doneAt = t.done ? Date.now() : null;
  if (t.done) lastToggled = t.id;
  save();
  renderTodos();
}

function deleteTodo(id, silent) {
  const index = state.todos.findIndex(t => t.id === id);
  if (index < 0) return;
  const [removed] = state.todos.splice(index, 1);
  save();
  renderTodos();
  if (!silent) {
    toast('Task deleted', 'Undo', () => {
      state.todos.splice(index, 0, removed);
      save();
      renderTodos();
    });
  }
}

/* ------------------------------ task sheet ------------------------------ */

function openTodoSheet(id) {
  const t = id ? state.todos.find(x => x.id === id) : null;

  todoDraft = {
    id: t ? t.id : null,
    date: t ? (t.date || '') : '',
    categoryId: t ? (t.categoryId || '')
      : (ui.todoCategory !== 'all' && ui.todoCategory !== 'none' ? ui.todoCategory : ''),
    priority: t ? priorityValue(t) : 2
  };

  $('#sheet-todo-title').textContent = t ? 'Edit task' : 'New task';
  $('#todo-title').value = t ? t.title : '';
  $('#todo-desc').value = t ? (t.desc || '') : '';
  $('#todo-delete').hidden = !t;

  closePicker();
  renderPriorityChips();
  renderCategoryChips();
  updateDateButton();

  openSheet('sheet-todo');
  if (!t) setTimeout(() => $('#todo-title').focus(), 340);
}

function renderPriorityChips() {
  $('#todo-priority').innerHTML = PRIORITIES.map(p =>
    `<button class="chip ${todoDraft.priority === p.id ? 'is-active' : ''}" data-pri="${p.id}">${p.name}</button>`
  ).join('');
}

function renderCategoryChips() {
  const none = `<button class="chip ${!todoDraft.categoryId ? 'is-active' : ''}" data-pick-cat="">No list</button>`;
  $('#todo-category').innerHTML = none + state.categories.map(c =>
    `<button class="chip ${todoDraft.categoryId === c.id ? 'is-active' : ''}" data-pick-cat="${c.id}">${esc(c.name)}</button>`
  ).join('');
}

function updateDateButton() {
  const btn = $('#todo-date-btn');
  btn.textContent = todoDraft.date || 'No date';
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
  if (!title) { toast('Please write a title first.'); return; }

  const data = {
    title,
    desc: $('#todo-desc').value.trim(),
    priority: todoDraft.priority,
    date: todoDraft.date,
    categoryId: todoDraft.categoryId
  };

  if (todoDraft.id) {
    const todo = state.todos.find(t => t.id === todoDraft.id);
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
   6. Categories
   ========================================================================= */

function renderCategories() {
  if (!state.categories.length) {
    $('#cat-list').innerHTML = '<p class="hint">No categories yet. Add one above to group your tasks.</p>';
    return;
  }

  $('#cat-list').innerHTML = state.categories.map(c => `
    <div class="cat-row" data-id="${c.id}">
      <input class="cat-input" value="${esc(c.name)}" maxlength="30" data-rename="${c.id}">
      <button class="icon-btn sm" data-remove="${c.id}" aria-label="Delete category">${ICONS.trash}</button>
    </div>`).join('');
}

function addCategory() {
  const input = $('#cat-new');
  const name = input.value.trim();
  if (!name) { toast('Please write a name first.'); return; }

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

  const ok = await confirmDialog('Delete category?', `"${cat.name}" will be removed. Its tasks stay, but they will have no list.`, 'Delete');
  if (!ok) return;

  state.categories = state.categories.filter(c => c.id !== id);
  state.todos.forEach(t => { if (t.categoryId === id) t.categoryId = ''; });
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
   7. Schedule  (weekly, repeating)
   ========================================================================= */

const EVENT_TYPES = [
  { id: 'class',    name: 'Class',    color: '#ff2e42' },
  { id: 'work',     name: 'Work',     color: '#f0f0f4' },
  { id: 'study',    name: 'Study',    color: '#ff6a7a' },
  { id: 'personal', name: 'Personal', color: '#8b8b9c' },
  { id: 'other',    name: 'Other',    color: '#4a4a58' }
];

let eventDraft = { id: null, days: [], type: 'class' };

const typeOf = id => EVENT_TYPES.find(t => t.id === id) || EVENT_TYPES[4];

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
  return `<div class="card event" data-id="${ev.id}" style="--accent:${type.color}">
    <div class="event-time">
      <span>${esc(ev.start)}</span>
      <span class="event-dash">to</span>
      <span>${esc(ev.end)}</span>
    </div>
    <div class="event-body">
      <div class="event-title">${esc(ev.title)}</div>
      ${ev.desc ? `<div class="event-desc">${esc(ev.desc)}</div>` : ''}
      <div class="event-meta">
        <span class="pill">${type.name}</span>
        ${clashes.has(ev.id) ? '<span class="pill warn">Time clash</span>' : ''}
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
  $('#week-strip').innerHTML = WEEKDAYS_SHORT.map((name, i) => {
    const j = serialToJalali(weekStart + i);
    const has = state.events.some(ev => (ev.days || []).includes(i));
    const cls = ['day-pill'];
    if (i === todayIdx) cls.push('is-today');
    if (i === ui.schedDay) cls.push('is-active');

    return `<button class="${cls.join(' ')}" data-day="${i}">
      <span class="day-name">${name}</span>
      <span class="day-num">${j.jd}</span>
      ${has ? '<span class="dot"></span>' : ''}
    </button>`;
  }).join('');

  /* --- today / week label --- */
  const list = $('#sched-list');

  if (ui.schedMode === 'day') {
    const date = serialToJalali(weekStart + ui.schedDay);
    const evs = eventsOnDay(ui.schedDay);
    const clashes = clashIds(evs);

    $('#sched-sub').textContent = evs.length
      ? `${evs.length} ${evs.length === 1 ? 'activity' : 'activities'} on ${WEEKDAYS[ui.schedDay]}`
      : `${WEEKDAYS[ui.schedDay]} is free`;

    list.innerHTML = evs.length
      ? `<div class="day-group-head ${ui.schedDay === todayIdx ? 'is-today' : ''}">
           <b>${WEEKDAYS[ui.schedDay]}</b><span>${jStr(date)}</span>
         </div>` + evs.map(ev => eventCard(ev, clashes)).join('')
      : emptyState(ICONS.clock, 'Nothing planned', 'This day is free. Tap + to add an activity.');
    return;
  }

  /* --- week view --- */
  $('#sched-sub').textContent = 'Your whole week';

  list.innerHTML = WEEKDAYS.map((name, i) => {
    const evs = eventsOnDay(i);
    const clashes = clashIds(evs);
    const date = serialToJalali(weekStart + i);

    return `<div class="day-group">
      <div class="day-group-head ${i === todayIdx ? 'is-today' : ''}">
        <b>${name}</b><span>${jStr(date)}</span>
      </div>
      ${evs.length ? evs.map(ev => eventCard(ev, clashes)).join('') : '<div class="free-line">Free day</div>'}
    </div>`;
  }).join('');
}

/* ----------------------------- event sheet ------------------------------ */

function openEventSheet(id) {
  const ev = id ? state.events.find(x => x.id === id) : null;

  eventDraft = {
    id: ev ? ev.id : null,
    days: ev ? (ev.days || []).slice() : [ui.schedDay],
    type: ev ? ev.type : 'class'
  };

  $('#sheet-event-title').textContent = ev ? 'Edit activity' : 'New activity';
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
  $('#event-days').innerHTML = WEEKDAYS_SHORT.map((name, i) =>
    `<button class="chip ${eventDraft.days.includes(i) ? 'is-active' : ''}" data-day="${i}">${name}</button>`
  ).join('');
}

function renderTypeChips() {
  $('#event-types').innerHTML = EVENT_TYPES.map(t => {
    const on = eventDraft.type === t.id;
    const dot = `<span style="width:9px;height:9px;border-radius:50%;background:${on ? '#fff' : t.color};display:inline-block"></span>`;
    return `<button class="chip ${on ? 'is-active' : ''}" data-type="${t.id}">${dot}${t.name}</button>`;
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
  if (!title) { toast('Please write a name first.'); return; }
  if (!eventDraft.days.length) { toast('Pick at least one day.'); return; }

  const start = $('#event-start').value || '09:00';
  const end = $('#event-end').value || '10:00';
  if (minutes(end) <= minutes(start)) { toast('The end time must be after the start.'); return; }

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
  toast('Activity deleted', 'Undo', () => {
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
  $('#btn-sched-mode').textContent = 'Week';
  renderSchedule();
});

$('#btn-sched-mode').addEventListener('click', () => {
  ui.schedMode = ui.schedMode === 'day' ? 'week' : 'day';
  $('#btn-sched-mode').textContent = ui.schedMode === 'day' ? 'Week' : 'Day';
  renderSchedule();
});

$('#sched-list').addEventListener('click', e => {
  const card = e.target.closest('.event');
  if (card) openEventSheet(card.dataset.id);
});


/* =========================================================================
   8. Notes
   ========================================================================= */

let noteDraft = null;
let noteTimer = null;

function allTags() {
  const set = new Set();
  state.notes.forEach(n => (n.tags || []).forEach(t => set.add(t)));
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
    `<button class="chip ${ui.noteTag === 'all' ? 'is-active' : ''}" data-tag="all">All</button>` +
    tags.map(t => `<button class="chip ${ui.noteTag === t ? 'is-active' : ''}" data-tag="${esc(t)}"># ${esc(t)}</button>`).join('');
}

function renderNotes() {
  const list = visibleNotes();
  const pinned = state.notes.filter(n => n.pinned).length;

  $('#notes-sub').textContent = state.notes.length === 0
    ? 'Nothing here yet'
    : `${state.notes.length} ${state.notes.length === 1 ? 'note' : 'notes'}${pinned ? ` · ${pinned} pinned` : ''}`;

  renderNoteTags();

  if (!list.length) {
    $('#notes-list').innerHTML = state.notes.length === 0
      ? emptyState(ICONS.note, 'No notes yet', 'Tap + to write your first note.')
      : emptyState(ICONS.note, 'Nothing here', 'No note matches your search.');
    return;
  }

  $('#notes-list').innerHTML = list.map(n => {
    const text = (n.content || '').trim();
    const tags = (n.tags || []).map(t => `<span class="tag"># ${esc(t)}</span>`).join('');
    const when = jStr(timeToJalali(n.updatedAt || n.createdAt));

    return `<div class="card note" data-id="${n.id}">
      <div class="note-head">
        <div class="note-title ${n.title ? '' : 'is-untitled'}">${esc(cut(n.title || 'Untitled', 60))}</div>
        <button class="pin-btn ${n.pinned ? 'is-on' : ''}" data-pin="${n.id}"
                aria-label="${n.pinned ? 'Unpin note' : 'Pin note'}">${ICONS.star}</button>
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

  $('#sheet-note-title').textContent = note ? 'Edit note' : 'New note';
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
  $('#note-pin').classList.toggle('is-on', !!(noteDraft && noteDraft.pinned));
}

function readTags(text) {
  return text.split(',')
    .map(t => t.trim().replace(/^#/, ''))
    .filter(Boolean)
    .slice(0, 6);
}

/** Save the open note. Empty notes are simply thrown away. */
function saveNoteDraft() {
  if (!noteDraft) return;

  const title = $('#note-title').value.trim();
  const content = $('#note-content').value.trim();
  const tags = readTags($('#note-tags-input').value);

  // Only a brand-new note with nothing in it is thrown away.
  // An existing note must still save when the user clears all of its text.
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
  flashSaved('Saved');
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
  toast('Note deleted', 'Undo', () => {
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
   9. Date picker (Jalali)
   ========================================================================= */

let picker = { jy: 1405, jm: 1, mode: 'month', value: '' };

function openPicker(value) {
  const current = jParse(value);
  const base = current !== null ? serialToJalali(current) : serialToJalali(todaySerial());

  picker.jy = base.jy;
  picker.jm = base.jm;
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
  const todayJ = serialToJalali(todaySerial());

  const head = `<div class="picker-head">
    <button class="picker-nav" data-picker="prev" aria-label="Back">
      <svg class="ic sm" viewBox="0 0 24 24"><path d="M14.5 6l-6 6 6 6"/></svg>
    </button>
    <button class="picker-label" data-picker="zoom">${picker.jy}/${pad2(picker.jm)}</button>
    <button class="picker-nav" data-picker="next" aria-label="Next">
      <svg class="ic sm" viewBox="0 0 24 24"><path d="M9.5 6l6 6-6 6"/></svg>
    </button>
  </div>`;

  let body;

  if (picker.mode === 'year') {
    const first = picker.jy - 6;
    body = `<div class="picker-grid year-grid">` +
      Array.from({ length: 12 }, (_, i) => first + i).map(y =>
        `<button class="pk-year ${y === picker.jy ? 'is-selected' : ''}" data-picker="year" data-year="${y}">${y}</button>`
      ).join('') + `</div>`;
  } else {
    const total = jDaysInMonth(picker.jy, picker.jm);
    const offset = serialWeekday(jToSerial(picker.jy, picker.jm, 1));

    let cells = WEEKDAYS_SHORT.map(n => `<div class="pk-wd">${n.slice(0, 2)}</div>`).join('');
    cells += Array.from({ length: offset }, () => '<div class="pk-empty"></div>').join('');

    for (let d = 1; d <= total; d++) {
      const isToday = picker.jy === todayJ.jy && picker.jm === todayJ.jm && d === todayJ.jd;
      const isPicked = picker.value === jStr({ jy: picker.jy, jm: picker.jm, jd: d });
      cells += `<button class="pk-day ${isToday ? 'is-today' : ''} ${isPicked ? 'is-selected' : ''}"
                        data-picker="day" data-day="${d}">${d}</button>`;
    }

    body = `<div class="picker-grid">${cells}</div>`;
  }

  const foot = `<div class="picker-foot">
    <button class="btn ghost sm" data-picker="today">Today</button>
    <button class="btn ghost sm" data-picker="clear">No date</button>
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
      picker.jy += step * 12;
    } else {
      picker.jm += step;
      if (picker.jm > 12) { picker.jm = 1; picker.jy++; }
      if (picker.jm < 1) { picker.jm = 12; picker.jy--; }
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
    picker.jy = +btn.dataset.year;
    picker.mode = 'month';
    drawPicker();
    return;
  }

  if (action === 'day') {
    todoDraft.date = jStr({ jy: picker.jy, jm: picker.jm, jd: +btn.dataset.day });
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
   10. Views, shortcuts and start up
   ========================================================================= */

function switchView(name) {
  ui.view = name;
  $$('.view').forEach(v => v.classList.toggle('is-active', v.id === 'view-' + name));
  $$('.tab').forEach(t => t.classList.toggle('is-active', t.dataset.view === name));
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (name === 'todo') renderTodos();
  if (name === 'schedule') renderSchedule();
  if (name === 'notes') renderNotes();
}

$$('.tab').forEach(tab => tab.addEventListener('click', () => switchView(tab.dataset.view)));

$('#fab').addEventListener('click', () => {
  if (ui.view === 'todo') openTodoSheet(null);
  else if (ui.view === 'schedule') openEventSheet(null);
  else openNoteSheet(null);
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

  const today = serialToJalali(todaySerial());
  $('#today-pill').textContent = `${WEEKDAYS_SHORT[serialWeekday(todaySerial())]} · ${jStr(today)}`;

  $('#todo-sort').value = ui.todoSort;
  $('#note-sort').value = ui.noteSort;

  renderTodos();
  renderSchedule();
  renderNotes();
  save();
}

start();
