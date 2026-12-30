let tasks = JSON.parse(localStorage.getItem("tasks")) || [];
let schedules = JSON.parse(localStorage.getItem("studySchedules")) || [];

let currentFilter = "all";
let scheduleFilter = "all";
let selectedScheduleDate = "";
let editingScheduleId = null;

const taskForm = document.getElementById("taskForm");
const scheduleForm = document.getElementById("scheduleForm");
const scheduleWarning = document.getElementById("scheduleWarning");
const scheduleSubmitButton = document.getElementById("scheduleSubmitButton");
const cancelScheduleEdit = document.getElementById("cancelScheduleEdit");
const snowfall = document.getElementById("snowfall");

function createSnowfall() {
    if (!snowfall || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const fragment = document.createDocumentFragment();
    for (let i = 0; i < 70; i++) {
        const flake = document.createElement("span");
        flake.className = "snowflake";
        flake.style.left = `${Math.random() * 100}%`;
        flake.style.setProperty("--size", `${2 + Math.random() * 4}px`);
        flake.style.setProperty("--opacity", `${0.35 + Math.random() * 0.55}`);
        flake.style.setProperty("--duration", `${8 + Math.random() * 10}s`);
        flake.style.setProperty("--delay", `${-Math.random() * 18}s`);
        flake.style.setProperty("--sway", `${-55 + Math.random() * 110}px`);
        flake.style.setProperty("--sway-end", `${-55 + Math.random() * 110}px`);
        fragment.appendChild(flake);
    }
    snowfall.appendChild(fragment);
}

taskForm.addEventListener("submit", function(e) {
    e.preventDefault();
    tasks.push({
        id: Date.now(),
        title: document.getElementById("taskInput").value,
        subject: document.getElementById("subjectInput").value,
        date: document.getElementById("dateInput").value,
        completed: false
    });
    saveTasks();
    taskForm.reset();
});

function saveTasks() {
    localStorage.setItem("tasks", JSON.stringify(tasks));
    displayTasks();
}

function displayTasks() {
    const taskList = document.getElementById("taskList");
    taskList.innerHTML = "";

    const filteredTasks = tasks.filter(task => {
        if (currentFilter === "pending") return !task.completed;
        if (currentFilter === "completed") return task.completed;
        return true;
    });

    if (filteredTasks.length === 0) {
        taskList.innerHTML = '<div class="empty">No tasks found. Add a new task!</div>';
    }

    filteredTasks.forEach(task => {
        const div = document.createElement("div");
        div.className = "task";
        if (task.completed) div.classList.add("completed");

        const info = document.createElement("div");
        info.className = "task-info";
        const title = document.createElement("h3");
        title.textContent = task.title;
        const details = document.createElement("p");
        details.textContent = `${task.subject} | Due: ${task.date}`;
        info.appendChild(title);
        info.appendChild(details);

        const actions = document.createElement("div");
        actions.className = "task-actions";
        const doneBtn = document.createElement("button");
        doneBtn.className = "done";
        doneBtn.textContent = task.completed ? "Undo" : "Complete";
        doneBtn.onclick = () => toggleTask(task.id);
        const deleteBtn = document.createElement("button");
        deleteBtn.className = "delete";
        deleteBtn.textContent = "Delete";
        deleteBtn.onclick = () => deleteTask(task.id);
        actions.appendChild(doneBtn);
        actions.appendChild(deleteBtn);

        div.appendChild(info);
        div.appendChild(actions);
        taskList.appendChild(div);
    });
    updateDashboard();
}

function toggleTask(id) {
    tasks = tasks.map(task => task.id === id ? { ...task, completed: !task.completed } : task);
    saveTasks();
}

function deleteTask(id) {
    tasks = tasks.filter(task => task.id !== id);
    saveTasks();
}

function filterTasks(filter, button) {
    currentFilter = filter;
    document.querySelectorAll(".filters button").forEach(btn => btn.classList.remove("active"));
    button.classList.add("active");
    displayTasks();
}

function updateDashboard() {
    document.getElementById("total").textContent = tasks.length;
    document.getElementById("pending").textContent = tasks.filter(task => !task.completed).length;
    document.getElementById("completed").textContent = tasks.filter(task => task.completed).length;
    updateScheduleDashboard();
}

function localDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function formatTime(time) {
    const [hours, minutes] = time.split(":").map(Number);
    const suffix = hours >= 12 ? "PM" : "AM";
    const displayHour = hours % 12 || 12;
    return `${displayHour}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

function formatDate(dateString) {
    const date = new Date(`${dateString}T00:00:00`);
    return date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

function subjectIcon(subject) {
    const value = subject.toLowerCase();
    if (value.includes("math")) return "📐";
    if (value.includes("science") || value.includes("physics") || value.includes("chem")) return "🔬";
    if (value.includes("computer") || value.includes("web") || value.includes("code")) return "💻";
    if (value.includes("english") || value.includes("literature")) return "📖";
    if (value.includes("history")) return "🏛️";
    if (value.includes("break")) return "☕";
    return "📚";
}

function subjectClass(subject) {
    let hash = 0;
    for (let i = 0; i < subject.length; i++) hash += subject.charCodeAt(i);
    return ["subject-mint", "subject-blue", "subject-sage", "subject-cream"][hash % 4];
}

function hasOverlap(candidate) {
    return schedules.some(schedule =>
        schedule.id !== editingScheduleId &&
        schedule.date === candidate.date &&
        candidate.start < schedule.end &&
        candidate.end > schedule.start
    );
}

scheduleForm.addEventListener("submit", function(e) {
    e.preventDefault();
    const candidate = {
        id: editingScheduleId || Date.now(),
        task: document.getElementById("scheduleTaskInput").value.trim(),
        subject: document.getElementById("scheduleSubjectInput").value.trim(),
        date: document.getElementById("scheduleDateInput").value,
        start: document.getElementById("scheduleStartInput").value,
        end: document.getElementById("scheduleEndInput").value,
        notes: document.getElementById("scheduleNotesInput").value.trim(),
        completed: editingScheduleId
            ? schedules.find(schedule => schedule.id === editingScheduleId)?.completed || false
            : false
    };

    if (!candidate.task || !candidate.subject || !candidate.date || !candidate.start || !candidate.end) {
        scheduleWarning.textContent = "Please complete all required schedule fields.";
        return;
    }
    if (candidate.end <= candidate.start) {
        scheduleWarning.textContent = "End time must be later than start time.";
        return;
    }

    const overlap = hasOverlap(candidate);
    scheduleWarning.textContent = overlap
        ? "Heads up: this activity overlaps another schedule on the same date."
        : "";

    if (editingScheduleId) {
        schedules = schedules.map(schedule => schedule.id === editingScheduleId ? candidate : schedule);
    } else {
        schedules.push(candidate);
    }
    saveSchedules();
    resetScheduleForm();
});

function saveSchedules() {
    localStorage.setItem("studySchedules", JSON.stringify(schedules));
    displaySchedules();
    updateScheduleDashboard();
}

function resetScheduleForm() {
    scheduleForm.reset();
    editingScheduleId = null;
    scheduleSubmitButton.textContent = "＋ Add Schedule";
    cancelScheduleEdit.hidden = true;
    document.getElementById("scheduleDateInput").value = localDateString();
}

function displaySchedules() {
    const scheduleList = document.getElementById("scheduleList");
    const today = localDateString();
    let visibleSchedules = [...schedules];

    if (selectedScheduleDate) {
        visibleSchedules = visibleSchedules.filter(schedule => schedule.date === selectedScheduleDate);
    } else if (scheduleFilter === "today") {
        visibleSchedules = visibleSchedules.filter(schedule => schedule.date === today);
    } else if (scheduleFilter === "upcoming") {
        const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();
        visibleSchedules = visibleSchedules.filter(schedule => {
            if (schedule.completed) return false;
            if (schedule.date > today) return true;
            if (schedule.date < today) return false;
            const [hours, minutes] = schedule.end.split(":").map(Number);
            return hours * 60 + minutes > nowMinutes;
        });
    }

    visibleSchedules.sort((a, b) =>
        `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`)
    );

    scheduleList.innerHTML = "";
    if (visibleSchedules.length === 0) {
        scheduleList.innerHTML = '<div class="empty">No scheduled activities found for this view.</div>';
        return;
    }

    visibleSchedules.forEach(schedule => {
        const item = document.createElement("article");
        item.className = `schedule-item ${subjectClass(schedule.subject)}${schedule.date === today ? " today" : ""}${schedule.completed ? " completed" : ""}`;
        item.dataset.id = schedule.id;

        const time = document.createElement("div");
        time.className = "schedule-time";
        time.textContent = `${formatTime(schedule.start)} – ${formatTime(schedule.end)}`;

        const main = document.createElement("div");
        main.className = "schedule-main";
        const icon = document.createElement("span");
        icon.className = "subject-icon";
        icon.textContent = subjectIcon(schedule.subject);
        const content = document.createElement("div");
        const title = document.createElement("h3");
        title.textContent = schedule.task;
        const details = document.createElement("p");
        details.textContent = `${schedule.subject} • ${formatDate(schedule.date)}${schedule.notes ? ` • ${schedule.notes}` : ""}`;
        content.appendChild(title);
        content.appendChild(details);
        main.appendChild(icon);
        main.appendChild(content);

        const actions = document.createElement("div");
        actions.className = "schedule-actions";
        const complete = document.createElement("button");
        complete.type = "button";
        complete.dataset.action = "complete";
        complete.textContent = schedule.completed ? "Undo" : "Complete";
        const edit = document.createElement("button");
        edit.type = "button";
        edit.dataset.action = "edit";
        edit.textContent = "Edit";
        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.dataset.action = "delete";
        deleteButton.className = "schedule-delete";
        deleteButton.textContent = "Delete";
        actions.appendChild(complete);
        actions.appendChild(edit);
        actions.appendChild(deleteButton);

        item.appendChild(time);
        item.appendChild(main);
        item.appendChild(actions);
        scheduleList.appendChild(item);
    });
}

function updateScheduleDashboard() {
    const today = localDateString();
    const todaySchedules = schedules.filter(schedule => schedule.date === today);
    document.getElementById("scheduleTodayCount").textContent = todaySchedules.length;

    const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();
    const next = todaySchedules
        .filter(schedule => !schedule.completed)
        .filter(schedule => {
            const [hours, minutes] = schedule.end.split(":").map(Number);
            return hours * 60 + minutes > nowMinutes;
        })
        .sort((a, b) => a.start.localeCompare(b.start))[0];

    document.getElementById("nextSchedule").textContent = next
        ? `Next: ${formatTime(next.start)} • ${next.task}`
        : "No next activity";
}

function editSchedule(id) {
    const schedule = schedules.find(item => item.id === id);
    if (!schedule) return;
    editingScheduleId = id;
    document.getElementById("scheduleTaskInput").value = schedule.task;
    document.getElementById("scheduleSubjectInput").value = schedule.subject;
    document.getElementById("scheduleDateInput").value = schedule.date;
    document.getElementById("scheduleStartInput").value = schedule.start;
    document.getElementById("scheduleEndInput").value = schedule.end;
    document.getElementById("scheduleNotesInput").value = schedule.notes;
    scheduleSubmitButton.textContent = "Update Schedule";
    cancelScheduleEdit.hidden = false;
    scheduleWarning.textContent = "";
    scheduleForm.scrollIntoView({ behavior: "smooth", block: "center" });
}

cancelScheduleEdit.addEventListener("click", function() {
    resetScheduleForm();
    scheduleWarning.textContent = "";
});

document.getElementById("scheduleList").addEventListener("click", function(e) {
    const button = e.target.closest("button[data-action]");
    if (!button) return;
    const item = button.closest(".schedule-item");
    const id = Number(item.dataset.id);
    const action = button.dataset.action;
    if (action === "edit") editSchedule(id);
    if (action === "delete") {
        schedules = schedules.filter(schedule => schedule.id !== id);
        saveSchedules();
    }
    if (action === "complete") {
        schedules = schedules.map(schedule =>
            schedule.id === id ? { ...schedule, completed: !schedule.completed } : schedule
        );
        saveSchedules();
    }
});

document.querySelectorAll(".view-tabs button").forEach(button => {
    button.addEventListener("click", function() {
        document.querySelectorAll(".view-tabs button").forEach(tab => tab.classList.remove("active"));
        document.querySelectorAll(".view-content").forEach(view => view.classList.remove("active"));
        button.classList.add("active");
        document.getElementById(`${button.dataset.view}View`).classList.add("active");
    });
});

document.querySelectorAll(".schedule-filter-buttons button").forEach(button => {
    button.addEventListener("click", function() {
        document.querySelectorAll(".schedule-filter-buttons button").forEach(filter => filter.classList.remove("active"));
        button.classList.add("active");
        scheduleFilter = button.dataset.scheduleFilter;
        selectedScheduleDate = "";
        document.getElementById("scheduleDateFilter").value = "";
        displaySchedules();
    });
});

document.getElementById("scheduleDateFilter").addEventListener("change", function(e) {
    selectedScheduleDate = e.target.value;
    scheduleFilter = "all";
    document.querySelectorAll(".schedule-filter-buttons button").forEach(filter => filter.classList.remove("active"));
    displaySchedules();
});

document.getElementById("scheduleDateInput").value = localDateString();
displayTasks();
displaySchedules();
updateScheduleDashboard();
createSnowfall();
