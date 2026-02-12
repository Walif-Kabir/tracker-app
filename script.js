let habits = JSON.parse(localStorage.getItem("habitList")) || ["Pushups", "Squats", "Plank", "Water 2L", "Sleep 7h+"];
let savedData = JSON.parse(localStorage.getItem("trackerData")) || {};

const tableBody = document.querySelector("#habitTable tbody");
const headerRow = document.getElementById("headerRow");
const monthSelect = document.getElementById("monthSelect");
const weekSelect = document.getElementById("weekSelect");
const progressFill = document.getElementById("progressFill");

const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const daysShort = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Init selects
months.forEach((m, i) => {
    const opt = document.createElement("option");
    opt.value = i; opt.textContent = m;
    monthSelect.appendChild(opt);
});
monthSelect.value = new Date().getMonth();

function updateWeekDropdown() {
    const month = parseInt(monthSelect.value);
    const currentVal = weekSelect.value;
    weekSelect.innerHTML = "";
    for (let w = 1; w <= 5; w++) {
        const dates = getWeekDates(month, w);
        const opt = document.createElement("option");
        opt.value = w;
        opt.textContent = `Week ${w} (${months[dates[0].month].substring(0,3)} ${dates[0].day} - ${dates[6].day})`;
        weekSelect.appendChild(opt);
    }
    weekSelect.value = currentVal || 1;
}

const ctx = document.getElementById('weeklyDonut').getContext('2d');
const donut = new Chart(ctx, {
    type: 'doughnut',
    data: {
        labels: ['Done', 'Left'],
        datasets: [{ data: [0, 1], backgroundColor: ['#00e500', '#222'], borderWidth: 0 }]
    },
    options: { responsive: true, cutout: '75%', plugins: { legend: { display: false } } }
});

function getWeekDates(month, week) {
    const year = new Date().getFullYear();
    let firstOfMonth = new Date(year, month, 1);
    let firstSunday = new Date(year, month, 1 - firstOfMonth.getDay());
    let weekStart = new Date(firstSunday);
    weekStart.setDate(firstSunday.getDate() + (week - 1) * 7);
    let dates = [];
    for (let i = 0; i < 7; i++) {
        let d = new Date(weekStart);
        d.setDate(weekStart.getDate() + i);
        dates.push({ day: d.getDate(), month: d.getMonth(), year: d.getFullYear() });
    }
    return dates;
}

function getStreak(habitIndex) {
    const now = new Date(); now.setHours(0,0,0,0);
    let streak = 0;
    for (let i = 0; i < 60; i++) {
        let checkDate = new Date(); checkDate.setDate(now.getDate() - i);
        const m = checkDate.getMonth();
        const fMonth = new Date(checkDate.getFullYear(), m, 1);
        const fSun = new Date(fMonth.setDate(1 - fMonth.getDay()));
        const weekNum = Math.floor((checkDate - fSun) / (7 * 24 * 60 * 60 * 1000)) + 1;
        const key = `${m}-${weekNum}-${habitIndex}-${checkDate.getDay()}`;
        if (savedData[key]) streak++; else if (i > 0) break;
    }
    return streak;
}

function buildTable() {
    const weekDates = getWeekDates(parseInt(monthSelect.value), parseInt(weekSelect.value));
    const now = new Date(); now.setHours(0,0,0,0);

    headerRow.innerHTML = `<th>Habit <button id="addHabit">+</button></th>` + 
        daysShort.map((d, i) => {
            const isToday = weekDates[i].day === now.getDate() && weekDates[i].month === now.getMonth();
            return `<th class="${isToday ? 'today-col' : ''}">${d}<br><small>${weekDates[i].day}</small></th>`;
        }).join("") + `<th>%</th><th>Streak</th>`;

    tableBody.innerHTML = "";
    habits.forEach((name, i) => {
        const row = document.createElement("tr");
        let checks = "";
        for (let d = 0; d < 7; d++) {
            const key = `${monthSelect.value}-${weekSelect.value}-${i}-${d}`;
            const cellDate = new Date(weekDates[d].year, weekDates[d].month, weekDates[d].day);
            const isToday = cellDate.getTime() === now.getTime();
            checks += `<td class="${isToday ? 'today-col' : ''}">
                <input type="checkbox" class="habit-check" data-key="${key}" ${savedData[key] ? "checked" : ""} ${!isToday ? "disabled" : ""}>
            </td>`;
        }
        row.innerHTML = `<td><div class="habit-cell"><button class="del-btn" onclick="deleteHabit(${i})">×</button>
            <input type="text" class="habitName" data-index="${i}" value="${name}"></div></td>
            ${checks}<td class="percent">0%</td><td class="streak-val">${getStreak(i) > 0 ? '🔥 '+getStreak(i) : '—'}</td>`;
        tableBody.appendChild(row);
    });
    attachListeners();
    updateProgress();
}

function attachListeners() {
    document.getElementById("addHabit").onclick = () => { habits.push("New Habit"); save(); buildTable(); };
    document.querySelectorAll(".habit-check").forEach(cb => {
        cb.onchange = () => { savedData[cb.dataset.key] = cb.checked; localStorage.setItem("trackerData", JSON.stringify(savedData)); updateProgress(); buildTable(); };
    });
    document.querySelectorAll(".habitName").forEach(inp => {
        inp.onchange = () => { habits[inp.dataset.index] = inp.value; save(); };
    });
}

function save() { localStorage.setItem("habitList", JSON.stringify(habits)); }

function updateProgress() {
    let totalDone = 0;
    habits.forEach((_, i) => {
        let habitDone = 0;
        for (let d = 0; d < 7; d++) if (savedData[`${monthSelect.value}-${weekSelect.value}-${i}-${d}`]) habitDone++;
        if (tableBody.rows[i]) tableBody.rows[i].querySelector(".percent").textContent = Math.round((habitDone/7)*100) + "%";
        totalDone += habitDone;
    });
    const max = habits.length * 7;
    progressFill.style.width = (totalDone / max * 100) + "%";
    donut.data.datasets[0].data = [totalDone, Math.max(0, max - totalDone)];
    donut.update();
}

function deleteHabit(index) { if(confirm("Delete?")) { habits.splice(index, 1); save(); buildTable(); } }

document.getElementById("jumpToday").onclick = () => {
    const now = new Date();
    monthSelect.value = now.getMonth();
    const fSun = new Date(new Date(now.getFullYear(), now.getMonth(), 1).setDate(1 - new Date(now.getFullYear(), now.getMonth(), 1).getDay()));
    const weekNum = Math.floor((now - fSun) / (7 * 24 * 60 * 60 * 1000)) + 1;
    updateWeekDropdown();
    weekSelect.value = Math.min(Math.max(weekNum, 1), 5);
    buildTable();
};

document.getElementById("clearData").onclick = () => {
    if(confirm("Reset week?")) {
        habits.forEach((_, i) => { for(let d=0; d<7; d++) delete savedData[`${monthSelect.value}-${weekSelect.value}-${i}-${d}`]; });
        localStorage.setItem("trackerData", JSON.stringify(savedData));
        buildTable();
    }
};

monthSelect.onchange = () => { updateWeekDropdown(); buildTable(); };
weekSelect.onchange = buildTable;
updateWeekDropdown();
buildTable();