const STORAGE_KEY = "kanban-board-tasks";

const form = document.getElementById("add-task-form");
const taskInput = document.getElementById("task-input");
const prioritySelect = document.getElementById("priority-select");
const columns = document.querySelectorAll(".column");

let draggedTaskId = null;

// Load saved tasks, or import the starter cards from HTML on first visit
function loadTasks() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    return JSON.parse(saved);
  }

  const initialTasks = [];
  columns.forEach((column) => {
    const status = column.dataset.status;
    column.querySelectorAll(".task-card").forEach((card, index) => {
      const title = card.querySelector(".task-title").textContent.trim();
      const priorityText = card
        .querySelector(".priority-label")
        .textContent.trim()
        .toLowerCase();
      const date = card.querySelector(".task-date").textContent.trim();

      initialTasks.push({
        id: `${status}-${index}-${Date.now()}`,
        title,
        priority: priorityText,
        date,
        status,
      });
    });
  });

  saveTasks(initialTasks);
  return initialTasks;
}

function saveTasks(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

let tasks = loadTasks();

function createTaskCard(task) {
  const card = document.createElement("article");
  card.className = "task-card";
  card.draggable = true;
  card.dataset.id = task.id;

  const header = document.createElement("div");
  header.className = "task-card-header";

  const title = document.createElement("h3");
  title.className = "task-title";
  title.textContent = task.title;

  const deleteBtn = document.createElement("button");
  deleteBtn.className = "delete-btn";
  deleteBtn.type = "button";
  deleteBtn.setAttribute("aria-label", `Delete ${task.title}`);
  deleteBtn.textContent = "×";
  deleteBtn.addEventListener("click", () => {
    tasks = tasks.filter((t) => t.id !== task.id);
    saveTasks(tasks);
    renderBoard();
  });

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
  card.append(header, meta);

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

function renderBoard() {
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
  renderBoard();

  taskInput.value = "";
  taskInput.focus();
});

// Make each column a drop zone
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
    renderBoard();
  });
});

// Initial render
renderBoard();