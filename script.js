
let tasks = JSON.parse(localStorage.getItem("tasks")) || [];

let currentFilter = "all";

const taskForm = document.getElementById("taskForm");

taskForm.addEventListener("submit", function(e) {

    e.preventDefault();

    const task = {
        id: Date.now(),
        title: document.getElementById("taskInput").value,
        subject: document.getElementById("subjectInput").value,
        date: document.getElementById("dateInput").value,
        completed: false
    };

    tasks.push(task);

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

    let filteredTasks = tasks.filter(task => {

        if(currentFilter === "pending") return !task.completed;

        if(currentFilter === "completed") return task.completed;

        return true;

    });

    if(filteredTasks.length === 0) {
        taskList.innerHTML =
        '<div class="empty">No tasks found. Add a new task!</div>';
    }

    filteredTasks.forEach(task => {

        const div = document.createElement("div");

        div.className = "task";

        if(task.completed) {
            div.classList.add("completed");
        }

        const info = document.createElement("div");
        info.className = "task-info";

        const title = document.createElement("h3");
        title.textContent = task.title;

        const details = document.createElement("p");
        details.textContent = task.subject + " | Due: " + task.date;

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

    tasks = tasks.map(task => {

        if(task.id === id) {
            task.completed = !task.completed;
        }

        return task;

    });

    saveTasks();

}

function deleteTask(id) {

    tasks = tasks.filter(task => task.id !== id);

    saveTasks();

}

function filterTasks(filter, button) {

    currentFilter = filter;

    document.querySelectorAll(".filters button").forEach(btn => {
        btn.classList.remove("active");
    });

    button.classList.add("active");

    displayTasks();

}

function updateDashboard() {

    document.getElementById("total").textContent = tasks.length;

    document.getElementById("pending").textContent =
    tasks.filter(task => !task.completed).length;

    document.getElementById("completed").textContent =
    tasks.filter(task => task.completed).length;

}

displayTasks();
