const STORAGE_KEY = "kanban-board-tasks";
const STATUSES = ["todo", "in-progress", "done"];

const DEFAULT_TASKS = [
  { id: "1", title: "Design wireframes for login page", priority: "high", date: "Due: Jan 4", status: "todo" },
  { id: "2", title: "Write README documentation", priority: "low", date: "Due: Jan 8", status: "todo" },
  { id: "3", title: "Set up form validation rules", priority: "medium", date: "Due: Jan 6", status: "todo" },
  { id: "4", title: "Build static Kanban board layout", priority: "high", date: "Due: Dec 30", status: "in-progress" },
  { id: "5", title: "Configure responsive CSS Grid", priority: "medium", date: "Due: Jan 2", status: "in-progress" },
  { id: "6", title: "Initialize Git repository", priority: "low", date: "Due: Dec 26", status: "done" },
];

const form = document.getElementById("add-task-form");
const taskInput = document.getElementById("task-input");
const prioritySelect = document.getElementById("priority-select");
const board = document.getElementById("board");
const columns = document.querySelectorAll(".column");

let draggedTaskId = null;

function loadTasks() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }
  saveTasks(DEFAULT_TASKS);
  return [...DEFAULT_TASKS];
}

function saveTasks(taskList) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(taskList));
}

let tasks = loadTasks();

function createTaskCard(task) {
  const card = document.createElement("article");
  card.className = "task-card";
  card.draggable = true;
  card.dataset.id = task.id;

  const statusIndex = STATUSES.indexOf(task.status);

  // Header: Title + Delete button
  const header = document.createElement("div");
  header.className = "task-card-header";

  const title = document.createElement("h3");
  title.className = "task-title";
  title.title = "Double-click to edit";
  title.textContent = task.title;

  const deleteBtn = document.createElement("button");
  deleteBtn.className = "delete-btn";
  deleteBtn.type = "button";
  deleteBtn.dataset.action = "delete";
  deleteBtn.setAttribute("aria-label", `Delete ${task.title}`);
  deleteBtn.textContent = "×";

  header.append(title, deleteBtn);

  // Meta: Priority + Date
  const meta = document.createElement("div");
  meta.className = "task-meta";

  const priority = document.createElement("span");
  priority.className = `priority-label priority-${task.priority}`;
  priority.textContent = task.priority;

  const date = document.createElement("span");
  date.className = "task-date";
  date.textContent = task.date;

  meta.append(priority, date);

  // Move Left / Right Controls
  const actions = document.createElement("div");
  actions.className = "task-actions";

  const leftBtn = document.createElement("button");
  leftBtn.className = "move-btn";
  leftBtn.type = "button";
  leftBtn.dataset.action = "move-left";
  leftBtn.textContent = "←";
  leftBtn.disabled = statusIndex === 0;
  leftBtn.setAttribute("aria-label", `Move ${task.title} left`);

  const rightBtn = document.createElement("button");
  rightBtn.className = "move-btn";
  rightBtn.type = "button";
  rightBtn.dataset.action = "move-right";
  rightBtn.textContent = "→";
  rightBtn.disabled = statusIndex === STATUSES.length - 1;
  rightBtn.setAttribute("aria-label", `Move ${task.title} right`);

  actions.append(leftBtn, rightBtn);
  card.append(header, meta, actions);

  // Drag events (setData is required for Firefox)
  card.addEventListener("dragstart", (event) => {
    draggedTaskId = task.id;
    event.dataTransfer.setData("text/plain", task.id);
    card.classList.add("dragging");
  });

  card.addEventListener("dragend", () => {
    draggedTaskId = null;
    card.classList.remove("dragging");
  });

  return card;
}

function render() {
  columns.forEach((column) => {
    const status = column.dataset.status;
    const taskList = column.querySelector(".task-list");
    const countSpan = column.querySelector(".task-count");

    const columnTasks = tasks.filter((task) => task.status === status);
    countSpan.textContent = `(${columnTasks.length})`;

    taskList.innerHTML = "";
    columnTasks.forEach((task) => {
      taskList.appendChild(createTaskCard(task));
    });
  });
}

// Add new task from the header form
form.addEventListener("submit", (event) => {
  event.preventDefault();

  const title = taskInput.value.trim();
  if (!title) return;

  const today = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

  tasks.unshift({
    id: Date.now().toString(),
    title,
    priority: prioritySelect.value,
    date: `Due: ${today}`,
    status: "todo",
  });

  saveTasks(tasks);
  render();

  taskInput.value = "";
  taskInput.focus();
});

// Event delegation: ONE click listener for all move and delete buttons
board.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const card = button.closest(".task-card");
  if (!card) return;

  const taskId = card.dataset.id;
  const action = button.dataset.action;
  const task = tasks.find((t) => t.id === taskId);
  if (!task) return;

  if (action === "delete") {
    if (!confirm(`Delete "${task.title}"?`)) return;
    tasks = tasks.filter((t) => t.id !== taskId);
  } else if (action === "move-left" || action === "move-right") {
    const currentIndex = STATUSES.indexOf(task.status);
    const nextIndex = action === "move-left" ? currentIndex - 1 : currentIndex + 1;
    if (nextIndex >= 0 && nextIndex < STATUSES.length) {
      task.status = STATUSES[nextIndex];
    }
  }

  saveTasks(tasks);
  render();
});

// Stretch goal: Double-click a task title to edit it inline
board.addEventListener("dblclick", (event) => {
  const titleEl = event.target.closest(".task-title");
  if (!titleEl) return;

  const card = titleEl.closest(".task-card");
  const task = tasks.find((t) => t.id === card.dataset.id);
  if (!task) return;

  const input = document.createElement("input");
  input.type = "text";
  input.className = "edit-title-input";
  input.value = task.title;
  titleEl.replaceWith(input);
  input.focus();
  input.select();

  const finishEdit = (save) => {
    const newTitle = input.value.trim();
    if (save && newTitle) {
      task.title = newTitle;
      saveTasks(tasks);
    }
    render();
  };

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") finishEdit(true);
    if (e.key === "Escape") finishEdit(false);
  });

  input.addEventListener("blur", () => finishEdit(true));
});

// Drag-and-drop drop zones
columns.forEach((column) => {
  column.addEventListener("dragover", (event) => {
    event.preventDefault();
    column.classList.add("drag-over");
  });

  column.addEventListener("dragleave", (event) => {
    if (!column.contains(event.relatedTarget)) {
      column.classList.remove("drag-over");
    }
  });

  column.addEventListener("drop", (event) => {
    event.preventDefault();
    column.classList.remove("drag-over");

    const id = draggedTaskId || event.dataTransfer.getData("text/plain");
    const task = tasks.find((t) => t.id === id);
    if (!task) return;

    task.status = column.dataset.status;
    saveTasks(tasks);
    render();
  });
});

// Initial render
render();