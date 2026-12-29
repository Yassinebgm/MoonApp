// PROGRESS: one overview of sport, lock-in and tasks.
const progressView = document.getElementById("progressView");
document.getElementById("closeProgress").addEventListener("click", () => progressView.classList.remove("open"));

function renderProgress() {
    const today = dayKey(new Date());

    // sport today
    const box = document.getElementById("progSport");
    box.innerHTML = "";
    Object.keys(EXERCISES).forEach((k) => {
        const n = countOn(today, k);
        const goal = sport.goals[k];
        const row = document.createElement("div");
        row.className = "prog-row";
        row.innerHTML = "<div class='prog-top'><span></span><span class='muted'></span></div><div class='lock-track wide'><div class='lock-bar'></div></div>";
        row.querySelector("span").textContent = EXERCISES[k].label;
        row.querySelector(".muted").textContent = n + " / " + goal + " " + EXERCISES[k].unit;
        row.querySelector(".lock-bar").style.width = Math.min(100, (n / goal) * 100) + "%";
        box.appendChild(row);
    });
    document.getElementById("progStreak").textContent = streak() + " day" + (streak() === 1 ? "" : "s");

    // lock-in minutes, last 7 days
    const stats = readJSON("hm_lockstats", {});
    const week = document.getElementById("progLock");
    week.innerHTML = "";
    const days = [];
    let total = 0;
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const v = stats[dayKey(d)] || 0;
        total += v;
        days.push({ d: d, v: v });
    }
    const max = Math.max(30, ...days.map((x) => x.v));
    days.forEach((x) => {
        const col = document.createElement("div");
        col.className = "week-col";
        col.innerHTML = "<span class='week-val'></span><div class='week-bar'></div><span class='week-lab'></span>";
        col.querySelector(".week-val").textContent = x.v;
        col.querySelector(".week-bar").style.height = Math.max(2, (x.v / max) * 70) + "%";
        col.querySelector(".week-lab").textContent = x.d.toLocaleDateString("en", { weekday: "short" }).slice(0, 2);
        week.appendChild(col);
    });
    document.getElementById("progLockTotal").textContent = total + " min this week";

    // tasks
    const tasksNow = readJSON("tasks", []);
    const done = tasksNow.filter((t) => t.done).length;
    document.getElementById("progTasks").textContent = done + " done · " + (tasksNow.length - done) + " open";
}
new MutationObserver(() => { if (progressView.classList.contains("open")) renderProgress(); }).observe(progressView, { attributes: true, attributeFilter: ["class"] });
