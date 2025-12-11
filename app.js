// Minimal To‑Do app (localStorage persistence)
const STORAGE_KEY = 'minimal-todo-v1';

let tasks = [];
let filter = 'all';

const els = {
  form: document.getElementById('add-form'),
  input: document.getElementById('new-input'),
  list: document.getElementById('todo-list'),
  counts: document.getElementById('counts'),
  filters: Array.from(document.querySelectorAll('.filter')),
};

// load
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    tasks = raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Failed to load tasks', e);
    tasks = [];
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

function addTask(text) {
  if (!text || !text.trim()) return;
  tasks.unshift({ id: uid(), text: text.trim(), completed: false, createdAt: Date.now() });
  save();
  render();
}

function updateTask(id, patch) {
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  Object.assign(t, patch);
  save();
  render();
}

function removeTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  save();
  render();
}

function setFilter(f) {
  filter = f;
  els.filters.forEach(b => b.classList.toggle('active', b.dataset.filter === f));
  render();
}

function filteredTasks() {
  if (filter === 'active') return tasks.filter(t => !t.completed);
  if (filter === 'completed') return tasks.filter(t => t.completed);
  return tasks;
}

function render() {
  els.list.innerHTML = '';
  const list = filteredTasks();
  els.counts.textContent = `${tasks.filter(t=>!t.completed).length} items left`;

  if (list.length === 0) {
    const li = document.createElement('li');
    li.className = 'todo-item';
    li.style.justifyContent = 'center';
    li.style.color = 'var(--muted)';
    li.textContent = 'No tasks';
    els.list.appendChild(li);
    return;
  }

  list.forEach(task => {
    const li = document.createElement('li');
    li.className = 'todo-item' + (task.completed ? ' completed' : '');
    li.dataset.id = task.id;

    const chk = document.createElement('button');
    chk.className = 'checkbox' + (task.completed ? ' checked' : '');
    chk.setAttribute('aria-pressed', String(task.completed));
    chk.title = task.completed ? 'Mark incomplete' : 'Mark complete';
    chk.innerHTML = task.completed ? '✓' : '';
    chk.addEventListener('click', () => updateTask(task.id, { completed: !task.completed }));

    const txt = document.createElement('div');
    txt.className = 'text';
    txt.textContent = task.text;
    // edit on double click
    txt.addEventListener('dblclick', () => beginEdit(task, txt));

    // support single click to place caret / selection for accessibility
    txt.addEventListener('click', () => {
      const range = document.createRange();
      const sel = window.getSelection();
      range.selectNodeContents(txt);
      sel.removeAllRanges();
      sel.addRange(range);
    });

    const del = document.createElement('button');
    del.className = 'icon-btn';
    del.title = 'Delete';
    del.innerHTML = '✕';
    del.addEventListener('click', () => {
      if (confirm('Delete this task?')) removeTask(task.id);
    });

    li.appendChild(chk);
    li.appendChild(txt);
    li.appendChild(del);

    els.list.appendChild(li);
  });
}

function beginEdit(task, textNode) {
  const parent = textNode.parentElement;
  const id = task.id;
  const input = document.createElement('input');
  input.className = 'edit-input';
  input.value = task.text;
  parent.replaceChild(input, textNode);
  input.focus();
  input.select();

  function commit() {
    const v = input.value.trim();
    if (!v) {
      if (confirm('Empty text — delete task?')) removeTask(id);
      else cancel();
      return;
    }
    updateTask(id, { text: v });
  }
  function cancel() {
    render(); // re-render resets
  }

  input.addEventListener('blur', () => commit());
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') commit();
    if (e.key === 'Escape') cancel();
  });
}

// events
els.form.addEventListener('submit', e => {
  e.preventDefault();
  addTask(els.input.value);
  els.input.value = '';
  els.input.focus();
});

els.filters.forEach(b => {
  b.addEventListener('click', () => setFilter(b.dataset.filter));
});

// initial
load();
render();

// expose for debugging (optional)
window.todoApp = { addTask, updateTask, removeTask, tasks };