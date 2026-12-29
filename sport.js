// SPORT: log reps per day, daily goals, streak, last 7 days. Data stays in localStorage.
const EXERCISES = {
    pushups: { label: "Push-ups", unit: "reps", steps: [1, 5, 10], goal: 100 },
    situps: { label: "Sit-ups", unit: "reps", steps: [1, 5, 10], goal: 50 },
    squats: { label: "Squats", unit: "reps", steps: [1, 5, 10], goal: 50 },
    plank: { label: "Plank", unit: "sec", steps: [10, 30, 60], goal: 120 },
};

function loadSport() {
    const data = readJSON("hm_sport", null) || {};
    data.goals = data.goals || {};
    data.log = data.log || {};
    Object.keys(EXERCISES).forEach((k) => {
        if (typeof data.goals[k] !== "number") data.goals[k] = EXERCISES[k].goal;
    });
    return data;
}
let sport = loadSport();
let sportCurrent = "pushups";

function saveSport() {
    try { localStorage.setItem("hm_sport", JSON.stringify(sport)); } catch (e) { /* storage full or blocked */ }
}
function dayKey(d) {
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}
function countOn(key, ex) {
    return (sport.log[key] && sport.log[key][ex]) || 0;
}
function addReps(ex, n) {
    const key = dayKey(new Date());
    sport.log[key] = sport.log[key] || {};
    sport.log[key][ex] = Math.max(0, countOn(key, ex) + n);
    saveSport();
    renderSport();
}

// a day counts when at least one exercise reached its goal
function dayDone(key) {
    return Object.keys(EXERCISES).some((ex) => countOn(key, ex) >= sport.goals[ex] && sport.goals[ex] > 0);
}
function streak() {
    const d = new Date();
    if (!dayDone(dayKey(d))) d.setDate(d.getDate() - 1); // today may still be in progress
    let n = 0;
    while (dayDone(dayKey(d))) {
        n++;
        d.setDate(d.getDate() - 1);
    }
    return n;
}

const sportView = document.getElementById("sportView");
document.getElementById("openSport").addEventListener("click", () => {
    sportView.classList.add("open");
    renderSport();
});
document.getElementById("closeSport").addEventListener("click", () => sportView.classList.remove("open"));

const exChips = document.getElementById("exChips");
Object.keys(EXERCISES).forEach((k) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ex-chip";
    b.dataset.ex = k;
    b.textContent = EXERCISES[k].label;
    b.addEventListener("click", () => { sportCurrent = k; renderSport(); });
    exChips.appendChild(b);
});

document.getElementById("sportUndo").addEventListener("click", () => addReps(sportCurrent, -EXERCISES[sportCurrent].steps[0]));
document.getElementById("sportCustomForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("sportCustom");
    const n = parseInt(input.value, 10);
    if (!isNaN(n) && n > 0 && n <= 5000) addReps(sportCurrent, n);
    input.value = "";
});
document.getElementById("goalForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("goalInput");
    const n = parseInt(input.value, 10);
    if (!isNaN(n) && n > 0 && n <= 5000) {
        sport.goals[sportCurrent] = n;
        saveSport();
    }
    input.value = "";
    renderSport();
});

// rest timer
let restEnd = 0;
document.querySelectorAll(".rest-btn").forEach((b) => b.addEventListener("click", () => {
    restEnd = Date.now() + parseInt(b.dataset.sec, 10) * 1000;
    tickRest();
}));
function tickRest() {
    const el = document.getElementById("restLeft");
    const left = restEnd - Date.now();
    if (restEnd && left > 0) {
        el.textContent = "Rest: " + fmtCountdown(left);
    } else if (restEnd) {
        restEnd = 0;
        el.textContent = "Rest over. Next set!";
        if (navigator.vibrate) navigator.vibrate(300);
    }
}
setInterval(tickRest, 500);

function renderSport() {
    const ex = EXERCISES[sportCurrent];
    const today = dayKey(new Date());
    const n = countOn(today, sportCurrent);
    const goal = sport.goals[sportCurrent];

    exChips.querySelectorAll(".ex-chip").forEach((b) => b.classList.toggle("active", b.dataset.ex === sportCurrent));
    document.getElementById("sportCount").textContent = n;
    document.getElementById("sportGoal").textContent = "/ " + goal + " " + ex.unit;
    document.getElementById("sportBar").style.width = Math.min(100, (n / goal) * 100) + "%";
    document.getElementById("sportStreak").textContent = streak() + " day" + (streak() === 1 ? "" : "s");

    const adds = document.getElementById("sportAdds");
    adds.innerHTML = "";
    ex.steps.forEach((s) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "add-btn";
        b.textContent = "+" + s;
        b.addEventListener("click", () => addReps(sportCurrent, s));
        adds.appendChild(b);
    });

    // last 7 days, oldest first
    const week = document.getElementById("sportWeek");
    week.innerHTML = "";
    const days = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        days.push({ d: d, v: countOn(dayKey(d), sportCurrent) });
    }
    const max = Math.max(goal, ...days.map((x) => x.v));
    days.forEach((x) => {
        const col = document.createElement("div");
        col.className = "week-col";
        const bar = document.createElement("div");
        bar.className = "week-bar" + (x.v >= goal ? " hit" : "");
        bar.style.height = Math.max(2, (x.v / max) * 70) + "%";
        const val = document.createElement("span");
        val.className = "week-val";
        val.textContent = x.v;
        const lab = document.createElement("span");
        lab.className = "week-lab";
        lab.textContent = x.d.toLocaleDateString("en", { weekday: "short" }).slice(0, 2);
        col.appendChild(val);
        col.appendChild(bar);
        col.appendChild(lab);
        week.appendChild(col);
    });
}
renderSport();
