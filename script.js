const taskInput = document.getElementById("taskInput");
const category = document.getElementById("category");
const priority = document.getElementById("priority");
const dueDate = document.getElementById("dueDate");
const tagInput = document.getElementById("tagInput");
const reminder = document.getElementById("reminder");
const addBtn = document.getElementById("addBtn");
const taskList = document.getElementById("taskList");
const searchInput = document.getElementById("searchInput");
const taskCounter = document.getElementById("taskCounter");
const filterButtons = document.querySelectorAll(".filter");

let tasks = JSON.parse(localStorage.getItem("tasks")) || [];
let currentFilter = "all";
let audioContext = null;
let alarmInterval = null;

tasks = tasks.map(task => ({
    ...task,
    reminder: task.reminder || "",
    reminderTriggered: task.reminderTriggered || false
}));

saveTasks();
displayTasks();

function unlockAudio() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;

    if (!AudioContext) {
        return;
    }

    if (!audioContext) {
        audioContext = new AudioContext();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume();
    }
}

function requestNotificationPermission() {
    if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission();
    }
}

addBtn.addEventListener("click", () => {
    unlockAudio();
    requestNotificationPermission();
    addTask();
});

taskInput.addEventListener("keypress", event => {
    if (event.key === "Enter") {
        unlockAudio();
        requestNotificationPermission();
        addTask();
    }
});

function addTask() {
    const taskText = taskInput.value.trim();

    if (!taskText) {
        alert("Please enter a task.");
        taskInput.focus();
        return;
    }

    if (reminder.value) {
        const reminderTime = new Date(reminder.value).getTime();

        if (isNaN(reminderTime) || reminderTime <= Date.now()) {
            alert("Please select a future reminder time.");
            return;
        }
    }

    const task = {
        id: Date.now(),
        text: taskText,
        category: category.value,
        priority: priority.value,
        dueDate: dueDate.value,
        tag: tagInput.value.trim(),
        reminder: reminder.value,
        completed: false,
        reminderTriggered: false
    };

    tasks.push(task);

    saveTasks();

    taskInput.value = "";
    tagInput.value = "";
    dueDate.value = "";
    reminder.value = "";

    displayTasks();

    if (task.reminder) {
        const reminderDate = new Date(task.reminder);

        alert(
            `Reminder set successfully!\n\n${reminderDate.toLocaleString()}`
        );
    }

    taskInput.focus();
}

function displayTasks() {
    taskList.innerHTML = "";

    let filteredTasks = [...tasks];

    if (currentFilter === "active") {
        filteredTasks = filteredTasks.filter(task => !task.completed);
    }

    if (currentFilter === "done") {
        filteredTasks = filteredTasks.filter(task => task.completed);
    }

    const searchValue = searchInput.value.trim().toLowerCase();

    if (searchValue) {
        filteredTasks = filteredTasks.filter(task =>
            task.text.toLowerCase().includes(searchValue) ||
            task.category.toLowerCase().includes(searchValue) ||
            task.priority.toLowerCase().includes(searchValue) ||
            task.tag.toLowerCase().includes(searchValue) ||
            formatReminder(task.reminder).toLowerCase().includes(searchValue)
        );
    }

    filteredTasks.sort((a, b) => b.id - a.id);

    filteredTasks.forEach(task => {
        const li = document.createElement("li");

        li.className = task.completed
            ? "task completed"
            : "task";

        li.innerHTML = `
            <div class="task-info">

                <h3>${escapeHTML(task.text)}</h3>

                <p>
                    <strong>Category:</strong>
                    ${escapeHTML(task.category)}
                </p>

                <p>
                    <strong>Priority:</strong>
                    ${escapeHTML(task.priority)}
                </p>

                <p>
                    <strong>Due Date:</strong>
                    ${formatDueDate(task.dueDate)}
                </p>

                <p>
                    <strong>Tag:</strong>
                    ${task.tag ? escapeHTML(task.tag) : "No Tag"}
                </p>

                <p class="reminder-info">
                    <strong>🔔 Reminder:</strong>
                    ${formatReminder(task.reminder)}
                </p>

            </div>

            <div class="buttons">

                <button class="complete">
                    ${task.completed ? "Undo" : "Done"}
                </button>

                <button class="edit">
                    Edit
                </button>

                <button class="delete">
                    Delete
                </button>

            </div>
        `;

        const completeBtn = li.querySelector(".complete");
        const editBtn = li.querySelector(".edit");
        const deleteBtn = li.querySelector(".delete");

        completeBtn.addEventListener("click", () => {
            task.completed = !task.completed;

            if (task.completed) {
                task.reminderTriggered = true;
            } else if (task.reminder) {
                const reminderTime = new Date(task.reminder).getTime();

                if (reminderTime > Date.now()) {
                    task.reminderTriggered = false;
                }
            }

            saveTasks();
            displayTasks();
        });

        editBtn.addEventListener("click", () => {
            editTask(task);
        });

        deleteBtn.addEventListener("click", () => {
            const confirmDelete = confirm(
                "Are you sure you want to delete this task?"
            );

            if (!confirmDelete) {
                return;
            }

            tasks = tasks.filter(item => item.id !== task.id);

            saveTasks();
            displayTasks();
        });

        taskList.appendChild(li);
    });

    if (filteredTasks.length === 0) {
        const emptyMessage = document.createElement("li");

        emptyMessage.className = "empty-message";

        emptyMessage.innerHTML = searchValue
            ? `
                <div style="font-size: 35px; margin-bottom: 10px;">🔍</div>
                <strong>No tasks found</strong>
                <p style="margin-top: 6px;">Try searching for something else.</p>
            `
            : `
                <div style="font-size: 35px; margin-bottom: 10px;">📝</div>
                <strong>No tasks available</strong>
                <p style="margin-top: 6px;">Add your first task above.</p>
            `;

        taskList.appendChild(emptyMessage);
    }

    taskCounter.textContent = `Total Tasks: ${filteredTasks.length}`;
}

function editTask(task) {
    const updatedText = prompt("Edit Task", task.text);

    if (
        updatedText !== null &&
        updatedText.trim() !== ""
    ) {
        task.text = updatedText.trim();

        saveTasks();
        displayTasks();
    }
}

function formatDueDate(value) {
    if (!value) {
        return "Not Set";
    }

    const date = new Date(`${value}T00:00:00`);

    if (isNaN(date.getTime())) {
        return "Not Set";
    }

    return date.toLocaleDateString([], {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function formatReminder(value) {
    if (!value) {
        return "Not Set";
    }

    const date = new Date(value);

    if (isNaN(date.getTime())) {
        return "Not Set";
    }

    return date.toLocaleString([], {
        dateStyle: "medium",
        timeStyle: "short"
    });
}

function saveTasks() {
    localStorage.setItem(
        "tasks",
        JSON.stringify(tasks)
    );
}

function escapeHTML(value) {
    const div = document.createElement("div");
    div.textContent = value;
    return div.innerHTML;
}

searchInput.addEventListener("input", displayTasks);

filterButtons.forEach(button => {
    button.addEventListener("click", () => {
        filterButtons.forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        currentFilter = button.dataset.filter;

        displayTasks();
    });
});

function checkReminders() {
    const currentTime = Date.now();

    tasks.forEach(task => {
        if (
            !task.reminder ||
            task.completed ||
            task.reminderTriggered
        ) {
            return;
        }

        const reminderTime = new Date(task.reminder).getTime();

        if (
            !isNaN(reminderTime) &&
            currentTime >= reminderTime
        ) {
            task.reminderTriggered = true;

            saveTasks();

            triggerAlarm(task);
        }
    });
}

function triggerAlarm(task) {
    playAlarm();
    showReminderPopup(task);
    sendNotification(task);
}

function sendNotification(task) {
    if (
        "Notification" in window &&
        Notification.permission === "granted"
    ) {
        new Notification("🔔 Task Reminder", {
            body: task.text
        });
    }
}

function playAlarm() {
    unlockAudio();

    if (!audioContext) {
        return;
    }

    if (audioContext.state === "suspended") {
        audioContext.resume();
    }

    stopAlarm();

    let beepCount = 0;

    const beep = () => {
        if (beepCount >= 6) {
            stopAlarm();
            return;
        }

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = "sine";

        oscillator.frequency.setValueAtTime(
            beepCount % 2 === 0 ? 900 : 650,
            audioContext.currentTime
        );

        gain.gain.setValueAtTime(
            0.4,
            audioContext.currentTime
        );

        gain.gain.exponentialRampToValueAtTime(
            0.01,
            audioContext.currentTime + 0.45
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start();

        oscillator.stop(
            audioContext.currentTime + 0.45
        );

        beepCount++;
    };

    beep();

    alarmInterval = setInterval(beep, 650);

    setTimeout(() => {
        stopAlarm();
    }, 4500);
}

function stopAlarm() {
    if (alarmInterval) {
        clearInterval(alarmInterval);
        alarmInterval = null;
    }
}

function showReminderPopup(task) {
    const existingPopup =
        document.getElementById("reminderPopup");

    if (existingPopup) {
        existingPopup.remove();
    }

    const popup = document.createElement("div");

    popup.id = "reminderPopup";

    popup.innerHTML = `
        <div class="reminder-popup-content">

            <div class="reminder-icon">
                🔔
            </div>

            <span class="reminder-label">
                REMINDER
            </span>

            <h2>
                Task Reminder
            </h2>

            <p class="reminder-task">
                ${escapeHTML(task.text)}
            </p>

            <p class="reminder-time">
                ⏰ ${formatReminder(task.reminder)}
            </p>

            <button id="closeReminder">
                Dismiss Alarm
            </button>

        </div>
    `;

    document.body.appendChild(popup);

    const closeButton =
        document.getElementById("closeReminder");

    closeButton.addEventListener("click", () => {
        stopAlarm();
        popup.remove();
    });
}

setInterval(checkReminders, 1000);

checkReminders();

document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
        checkReminders();
    }
});

window.addEventListener("focus", () => {
    checkReminders();
});