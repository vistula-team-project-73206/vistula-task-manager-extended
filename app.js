let SUPABASE_URL = "";
let SUPABASE_ANON_KEY = "";
let categoriesCache = [];
let tasksCache = [];

const bannerEl = document.getElementById("banner");
const categoryListEl = document.getElementById("categoryList");
const taskCategorySelect = document.getElementById("taskCategory");
const editTaskCategorySelect = document.getElementById("editTaskCategory");
const filterCategorySelect = document.getElementById("filterCategory");
const filterStatusSelect = document.getElementById("filterStatus");
const taskListEl = document.getElementById("taskList");
const editModalEl = document.getElementById("editModal");

function showBanner(message, type = "success", sticky = false) {
    bannerEl.textContent = message;
    bannerEl.className = `banner show ${type}`;
    if (!sticky) {
        setTimeout(() => {
            bannerEl.className = "banner";
        }, 4000);
    }
}

function escapeHtml(text) {
    if (text === null || text === undefined) return "";
    const div = document.createElement("div");
    div.textContent = String(text);
    return div.innerHTML;
}

function apiHeaders(extra = {}) {
    return {
        "apikey": SUPABASE_ANON_KEY,
        "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
        ...extra
    };
}

async function loadConfig() {
    const res = await fetch("config.json", { cache: "no-store" });
    if (!res.ok) {
        throw new Error("Could not load config.json");
    }
    const cfg = await res.json();
    SUPABASE_URL = (cfg.supabaseUrl || "").replace(/\/+$/, "");
    SUPABASE_ANON_KEY = cfg.supabaseAnonKey || "";

    if (
        !SUPABASE_URL ||
        !SUPABASE_ANON_KEY ||
        SUPABASE_URL.includes("YOUR_PROJECT_REF") ||
        SUPABASE_ANON_KEY.includes("YOUR_SUPABASE")
    ) {
        showBanner(
            "Setup required: Run database.sql in Supabase and replace the placeholders in config.json with your Project URL and public anon key.",
            "warning",
            true
        );
        taskListEl.innerHTML = `<div class="empty-state">Waiting for Supabase configuration in <code>config.json</code>.</div>`;
        return false;
    }
    return true;
}

// GET /rest/v1/categories?select=*
async function loadCategories() {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/categories?select=*&order=id.asc`, {
        headers: apiHeaders()
    });
    if (!res.ok) {
        throw new Error(`Failed to fetch categories (${res.status})`);
    }
    categoriesCache = await res.json();
    renderCategories();
}

function renderCategories() {
    if (categoriesCache.length === 0) {
        categoryListEl.innerHTML = `<span class="subtitle">No categories yet. Add one above.</span>`;
    } else {
        categoryListEl.innerHTML = categoriesCache
            .map(c => `<span class="category-pill">${escapeHtml(c.name)}</span>`)
            .join("");
    }

    const optionsHtml = categoriesCache
        .map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`)
        .join("");

    taskCategorySelect.innerHTML = optionsHtml || `<option value="">No categories available</option>`;
    editTaskCategorySelect.innerHTML = optionsHtml;

    const currentFilter = filterCategorySelect.value;
    filterCategorySelect.innerHTML =
        `<option value="all">All Categories</option>` + optionsHtml;
    if ([...filterCategorySelect.options].some(o => o.value === currentFilter)) {
        filterCategorySelect.value = currentFilter;
    }
}

// GET /rest/v1/tasks?select=*,categories(name) + optional category_id & completed filters
async function loadTasks() {
    const params = new URLSearchParams();
    params.append("select", "*,categories(name)");
    params.append("order", "id.desc");

    const catFilter = filterCategorySelect.value;
    const statusFilter = filterStatusSelect.value;

    if (catFilter && catFilter !== "all") {
        params.append("category_id", `eq.${catFilter}`);
    }
    if (statusFilter === "true" || statusFilter === "false") {
        params.append("completed", `eq.${statusFilter}`);
    }

    const res = await fetch(`${SUPABASE_URL}/rest/v1/tasks?${params.toString()}`, {
        headers: apiHeaders()
    });
    if (!res.ok) {
        throw new Error(`Failed to fetch tasks (${res.status})`);
    }
    tasksCache = await res.json();
    renderTasks();
}

function renderTasks() {
    if (tasksCache.length === 0) {
        taskListEl.innerHTML = `<div class="empty-state">No tasks match the current filter.</div>`;
        return;
    }

    taskListEl.innerHTML = tasksCache
        .map(task => {
            const catName = task.categories?.name || "Uncategorized";
            return `
            <article class="task-card ${task.completed ? "completed" : ""}">
                <div class="task-main">
                    <div class="task-header">
                        <span class="task-title">${escapeHtml(task.title)}</span>
                        <span class="category-pill">${escapeHtml(catName)}</span>
                        <span class="status-badge ${task.completed ? "done" : "open"}">
                            ${task.completed ? "Completed" : "Incomplete"}
                        </span>
                    </div>
                    ${task.description ? `<p class="task-desc">${escapeHtml(task.description)}</p>` : ""}
                </div>
                <div class="task-actions">
                    <button type="button" class="small outline" onclick="toggleTaskCompleted(${task.id}, ${!task.completed})">
                        ${task.completed ? "Mark Incomplete" : "Complete"}
                    </button>
                    <button type="button" class="small outline" onclick="openEditModal(${task.id})">Edit</button>
                    <button type="button" class="small danger" onclick="deleteTask(${task.id})">Delete</button>
                </div>
            </article>`;
        })
        .join("");
}

// POST /rest/v1/categories
document.getElementById("categoryForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = document.getElementById("categoryNameInput");
    const name = input.value.trim();
    if (!name) return;

    try {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/categories`, {
            method: "POST",
            headers: apiHeaders({ "Prefer": "return=representation" }),
            body: JSON.stringify({ name })
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.message || `Failed to create category (${res.status})`);
        }
        input.value = "";
        showBanner(`Category "${name}" added.`, "success");
        await loadCategories();
    } catch (err) {
        showBanner(err.message, "error");
    }
});

// POST /rest/v1/tasks
document.getElementById("taskForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = document.getElementById("taskTitle").value.trim();
    const description = document.getElementById("taskDescription").value.trim();
    const categoryId = Number(taskCategorySelect.value);

    if (!title || !categoryId) {
        showBanner("Please enter a title and select a category.", "error");
        return;
    }

    try {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/tasks`, {
            method: "POST",
            headers: apiHeaders({ "Prefer": "return=representation" }),
            body: JSON.stringify({
                title,
                description: description || null,
                completed: false,
                category_id: categoryId
            })
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.message || `Failed to create task (${res.status})`);
        }
        document.getElementById("taskTitle").value = "";
        document.getElementById("taskDescription").value = "";
        showBanner(`Task "${title}" created.`, "success");
        await loadTasks();
    } catch (err) {
        showBanner(err.message, "error");
    }
});

// PATCH /rest/v1/tasks?id=eq.{id} (toggle completed)
window.toggleTaskCompleted = async function (id, newState) {
    try {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/tasks?id=eq.${id}`, {
            method: "PATCH",
            headers: apiHeaders({ "Prefer": "return=representation" }),
            body: JSON.stringify({ completed: newState })
        });
        if (!res.ok) {
            throw new Error(`Failed to update task (${res.status})`);
        }
        await loadTasks();
    } catch (err) {
        showBanner(err.message, "error");
    }
};

// Open Edit Modal
window.openEditModal = function (id) {
    const task = tasksCache.find(t => t.id === id);
    if (!task) return;
    document.getElementById("editTaskId").value = task.id;
    document.getElementById("editTaskTitle").value = task.title;
    document.getElementById("editTaskDescription").value = task.description || "";
    editTaskCategorySelect.value = String(task.category_id);
    document.getElementById("editTaskCompleted").checked = Boolean(task.completed);
    editModalEl.classList.add("open");
};

document.getElementById("cancelEditBtn").addEventListener("click", () => {
    editModalEl.classList.remove("open");
});

// PATCH /rest/v1/tasks?id=eq.{id} (edit title, description, category, completed)
document.getElementById("editTaskForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("editTaskId").value;
    const payload = {
        title: document.getElementById("editTaskTitle").value.trim(),
        description: document.getElementById("editTaskDescription").value.trim() || null,
        category_id: Number(editTaskCategorySelect.value),
        completed: document.getElementById("editTaskCompleted").checked
    };

    try {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/tasks?id=eq.${id}`, {
            method: "PATCH",
            headers: apiHeaders({ "Prefer": "return=representation" }),
            body: JSON.stringify(payload)
        });
        if (!res.ok) {
            throw new Error(`Failed to update task (${res.status})`);
        }
        editModalEl.classList.remove("open");
        showBanner("Task updated.", "success");
        await loadTasks();
    } catch (err) {
        showBanner(err.message, "error");
    }
});

// DELETE /rest/v1/tasks?id=eq.{id}
window.deleteTask = async function (id) {
    if (!confirm("Delete this task?")) return;
    try {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/tasks?id=eq.${id}`, {
            method: "DELETE",
            headers: apiHeaders()
        });
        if (!res.ok) {
            throw new Error(`Failed to delete task (${res.status})`);
        }
        showBanner("Task deleted.", "success");
        await loadTasks();
    } catch (err) {
        showBanner(err.message, "error");
    }
};

// Filter Listeners
filterCategorySelect.addEventListener("change", () => loadTasks().catch(e => showBanner(e.message, "error")));
filterStatusSelect.addEventListener("change", () => loadTasks().catch(e => showBanner(e.message, "error")));
document.getElementById("resetFiltersBtn").addEventListener("click", () => {
    filterCategorySelect.value = "all";
    filterStatusSelect.value = "all";
    loadTasks().catch(e => showBanner(e.message, "error"));
});

// Bootstrap
(async function init() {
    try {
        const ready = await loadConfig();
        if (!ready) return;
        await loadCategories();
        await loadTasks();
    } catch (err) {
        showBanner(err.message, "error", true);
    }
})();
