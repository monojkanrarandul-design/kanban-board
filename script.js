const STORAGE_KEY = "kanban-board-tasks";
const SAMPLE_API_URL = "https://jsonplaceholder.typicode.com/todos?_limit=5";
const STATUSES = ["todo", "in-progress", "done"];

const form = document.getElementById("add-task-form");
const taskInput = document.getElementById("task-input");
const prioritySelect = document.getElementById("priority-select");
const searchInput = document.getElementById("search-input");
const priorityFilter = document.getElementById("priority-filter");
const importBtn = document.getElementById("import-btn");
const clearBtn = document.getElementById("clear-btn");
const statusMessage = document.getElementById("status-message");
const board = document.getElementById("board");
const columns = document.querySelectorAll(".column");

let draggedTaskId = null;
let searchQuery = "";
let selectedPriority = "all";

// Load saved tasks, falling back to an empty array if nothing is saved
function loadTasks() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return [];

  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return [];
  }
}

function saveTasks(taskList) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(taskList));
}

function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle("error", isError);
  statusMessage.hidden = false;
}

function clearStatus() {
  statusMessage.textContent = "";
  statusMessage.classList.remove("error");
  statusMessage.hidden = true;
}

let tasks = loadTasks();

function createTaskCard(task) {
  const card = document.createElement("article");
  card.className = "task-card";
  card.draggable = true;
  card.dataset.id = task.id;

  const statusIndex = STATUSES.indexOf(task.status);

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

  const meta = document.createElement("div");
  meta.className = "task-meta";

  const priority = document.createElement("span");
  priority.className = `priority-label priority-${task.priority}`;
  priority.textContent = task.priority;

  const date = document.createElement("span");
  date.className = "task-date";
  date.textContent = task.date;

  meta.append(priority, date);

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
  const query = searchQuery.trim().toLowerCase();

  const visibleTasks = tasks.filter((task) => {
    const matchesSearch = task.title.toLowerCase().includes(query);
    const matchesPriority =
      selectedPriority === "all" || task.priority === selectedPriority;
    return matchesSearch && matchesPriority;
  });

  columns.forEach((column) => {
    const status = column.dataset.status;
    const taskList = column.querySelector(".task-list");
    const countSpan = column.querySelector(".task-count");

    const columnTasks = visibleTasks.filter((task) => task.status === status);
    countSpan.textContent = `(${columnTasks.length})`;

    taskList.innerHTML = "";
    columnTasks.forEach((task) => {
      taskList.appendChild(createTaskCard(task));
    });
  });
}

// Add new task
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

// Live search & priority filter (does not modify saved tasks)
searchInput.addEventListener("input", (event) => {
  searchQuery = event.target.value;
  render();
});

priorityFilter.addEventListener("change", (event) => {
  selectedPriority = event.target.value;
  render();
});

// Import sample tasks from JSONPlaceholder API
importBtn.addEventListener("click", async () => {
  clearStatus();
  importBtn.disabled = true;
  importBtn.textContent = "Importing...";

  try {
    const response = await fetch(SAMPLE_API_URL);
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    const items = await response.json();
    const today = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });

    const importedTasks = items.map((item, index) => ({
      id: `api-${item.id}-${Date.now()}-${index}`,
      title: item.title,
      priority: "medium",
      date: `Due: ${today}`,
      status: item.completed ? "done" : "todo",
    }));

    tasks = [...importedTasks, ...tasks];
    saveTasks(tasks);
    render();
    showStatus(`Imported ${importedTasks.length} sample tasks.`);
  } catch (error) {
    showStatus(
      "Could not import sample tasks. Please check your internet connection and try again.",
      true
    );
  } finally {
    importBtn.disabled = false;
    importBtn.textContent = "Import sample tasks";
  }
});

// Stretch goal: Clear board
clearBtn.addEventListener("click", () => {
  if (tasks.length === 0) return;
  if (!confirm("Clear all tasks from the board?")) return;

  tasks = [];
  saveTasks(tasks);
  clearStatus();
  render();
});

// Event delegation for move and delete buttons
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

// Double-click a task title to edit inline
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