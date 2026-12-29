// PRAYER TIMES + LOCK-IN MODE
// Uses the Adhan library (lib/adhan.umd.min.js) -> global `adhan`. Everything is computed on the phone, so it works offline.

const METHODS = {
    MuslimWorldLeague: "Muslim World League",
    Egyptian: "Egyptian",
    Karachi: "Karachi",
    UmmAlQura: "Umm al-Qura",
    NorthAmerica: "North America (ISNA)",
    Turkey: "Turkey (Diyanet)",
    Morocco: "Morocco",
};
const PRAYERS = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
const PRAYER_LABELS = { fajr: "Fajr", sunrise: "Sunrise", dhuhr: "Dhuhr", asr: "Asr", maghrib: "Maghrib", isha: "Isha" };

function readJSON(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
        return fallback;
    }
}

let loc = readJSON("hm_loc", null); // { lat, lon }
let methodName = localStorage.getItem("hm_method") || "MuslimWorldLeague";

function pad(n) {
    return String(n).padStart(2, "0");
}
function fmtClock(d) {
    return pad(d.getHours()) + ":" + pad(d.getMinutes());
}
function fmtCountdown(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return h > 0 ? pad(h) + ":" + pad(m) + ":" + pad(sec) : pad(m) + ":" + pad(sec);
}

function timesFor(date) {
    if (!loc) return null;
    const params = adhan.CalculationMethod[methodName]();
    return new adhan.PrayerTimes(new adhan.Coordinates(loc.lat, loc.lon), date, params);
}

// returns { prev: Date, next: Date, nextName } using the five daily prayers
function prayerState(now) {
    if (!loc) return null;
    const day = 24 * 3600 * 1000;
    const list = [];
    [-1, 0, 1].forEach((offset) => {
        const t = timesFor(new Date(now.getTime() + offset * day));
        PRAYERS.forEach((p) => list.push({ name: p, time: t[p] }));
    });
    list.sort((a, b) => a.time - b.time);
    let nextIndex = list.findIndex((x) => x.time > now);
    if (nextIndex < 1) return null;
    return { prev: list[nextIndex - 1].time, next: list[nextIndex].time, nextName: list[nextIndex].name };
}

function hijriText(d) {
    try {
        return new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" }).format(d);
    } catch (e) {
        return "";
    }
}

// ---------- PRAYER VIEW ----------
const prayerView = document.getElementById("prayerView");
const RING_LEN = 2 * Math.PI * 108;
const ringFg = document.getElementById("ringFg");
ringFg.setAttribute("stroke-dasharray", RING_LEN);

document.getElementById("openPrayer").addEventListener("click", () => {
    prayerView.classList.add("open");
    renderPrayer();
});
document.getElementById("closePrayer").addEventListener("click", () => prayerView.classList.remove("open"));

const methodSelect = document.getElementById("methodSelect");
Object.keys(METHODS).forEach((key) => {
    const opt = document.createElement("option");
    opt.value = key;
    opt.textContent = METHODS[key];
    methodSelect.appendChild(opt);
});
methodSelect.value = methodName;
methodSelect.addEventListener("change", () => {
    methodName = methodSelect.value;
    localStorage.setItem("hm_method", methodName);
    renderPrayer();
});

function setLocation(lat, lon) {
    loc = { lat: lat, lon: lon };
    localStorage.setItem("hm_loc", JSON.stringify(loc));
    document.getElementById("locStatus").textContent = "Location saved (" + lat.toFixed(2) + ", " + lon.toFixed(2) + ")";
    renderPrayer();
}

document.getElementById("useLocation").addEventListener("click", () => {
    const status = document.getElementById("locStatus");
    if (!navigator.geolocation) {
        status.textContent = "Location not available here. Type your coordinates below.";
        return;
    }
    status.textContent = "Asking for location...";
    navigator.geolocation.getCurrentPosition(
        (pos) => setLocation(pos.coords.latitude, pos.coords.longitude),
        () => (status.textContent = "Location refused. Type your coordinates below."),
        { timeout: 10000 }
    );
});

document.getElementById("manualLocForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const lat = parseFloat(document.getElementById("latInput").value);
    const lon = parseFloat(document.getElementById("lonInput").value);
    if (isNaN(lat) || isNaN(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
        document.getElementById("locStatus").textContent = "Latitude is -90 to 90, longitude -180 to 180.";
        return;
    }
    setLocation(lat, lon);
});

function renderPrayer() {
    const now = new Date();
    document.getElementById("hijriText").textContent = hijriText(now);
    document.getElementById("locSummary").textContent = loc ? "Location: " + loc.lat.toFixed(2) + ", " + loc.lon.toFixed(2) : "Location not set. Open Prayer to set it.";
    const setup = document.getElementById("prayerSetup");
    const main = document.getElementById("prayerMain");
    if (!loc) {
        setup.style.display = "block";
        main.style.display = "none";
        return;
    }
    setup.style.display = "none";
    main.style.display = "block";

    const t = timesFor(now);
    const rows = document.getElementById("prayerRows");
    const state = prayerState(now);
    rows.innerHTML = "";
    ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"].forEach((p) => {
        const row = document.createElement("div");
        row.className = "prayer-row" + (state && state.nextName === p ? " next" : "");
        row.innerHTML = "<span>" + PRAYER_LABELS[p] + "</span><span>" + fmtClock(t[p]) + "</span>";
        rows.appendChild(row);
    });
    tickPrayer();
}

function tickPrayer() {
    const now = new Date();
    const state = prayerState(now);
    if (!state) return;
    const left = state.next - now;
    const total = state.next - state.prev;
    document.getElementById("ringLabel").textContent = PRAYER_LABELS[state.nextName].toUpperCase() + " IN";
    document.getElementById("ringTime").textContent = fmtCountdown(left);
    document.getElementById("ringAt").textContent = fmtClock(state.next);
    ringFg.setAttribute("stroke-dashoffset", RING_LEN * (1 - left / total));
}

// ---------- HOME CHIP ----------
function tickHome() {
    const state = prayerState(new Date());
    const name = document.getElementById("chipName");
    if (!name) return;
    if (!state) {
        name.textContent = "Set location";
        document.getElementById("chipAt").textContent = "";
        document.getElementById("chipLeft").textContent = "--:--";
        return;
    }
    name.textContent = PRAYER_LABELS[state.nextName];
    document.getElementById("chipAt").textContent = fmtClock(state.next);
    document.getElementById("chipLeft").textContent = fmtCountdown(state.next - new Date());
}

// ---------- LOCK-IN ----------
const lockView = document.getElementById("lockView");
let lock = readJSON("hm_lock", null); // { end: ms, start: ms }
let wakeLock = null;

document.getElementById("openLock").addEventListener("click", () => {
    lockView.classList.add("open");
    renderLock();
});
document.getElementById("closeLock").addEventListener("click", () => {
    if (!lock) lockView.classList.remove("open");
});

document.querySelectorAll(".lock-preset").forEach((btn) => {
    btn.addEventListener("click", () => startLock(parseInt(btn.dataset.min, 10)));
});

function startLock(minutes) {
    const now = Date.now();
    lock = { start: now, end: now + minutes * 60000 };
    localStorage.setItem("hm_lock", JSON.stringify(lock));
    requestWake();
    renderLock();
}

function endLock() {
    if (lock) {
        // log the minutes actually spent focusing, for the Progress panel
        const mins = Math.round((Math.min(Date.now(), lock.end) - lock.start) / 60000);
        const stats = readJSON("hm_lockstats", {});
        const key = dayKey(new Date());
        stats[key] = (stats[key] || 0) + mins;
        try { localStorage.setItem("hm_lockstats", JSON.stringify(stats)); } catch (e) { /* ignore */ }
    }
    lock = null;
    localStorage.removeItem("hm_lock");
    if (wakeLock) {
        wakeLock.release().catch(() => { });
        wakeLock = null;
    }
    renderLock();
}

async function requestWake() {
    try {
        if ("wakeLock" in navigator) wakeLock = await navigator.wakeLock.request("screen");
    } catch (e) {
        /* not supported or refused: fine */
    }
}

function renderLock() {
    const idle = document.getElementById("lockIdle");
    const active = document.getElementById("lockActive");
    document.getElementById("closeLock").style.display = lock ? "none" : "block";
    if (!lock) {
        idle.style.display = "block";
        active.style.display = "none";
        return;
    }
    idle.style.display = "none";
    active.style.display = "block";

    const list = document.getElementById("lockTasks");
    list.innerHTML = "";
    const open = readJSON("tasks", []).filter((t) => !t.done);
    if (open.length === 0) {
        const li = document.createElement("li");
        li.textContent = "No open tasks. Add some in Todo.";
        li.className = "muted";
        list.appendChild(li);
    }
    open.slice(0, 6).forEach((t) => {
        const li = document.createElement("li");
        li.textContent = t.text;
        list.appendChild(li);
    });
    tickLock();
}

function tickLock() {
    if (!lock) return;
    const now = Date.now();
    const left = lock.end - now;
    if (left <= 0) {
        endLock();
        document.getElementById("lockDone").style.display = "block";
        return;
    }
    document.getElementById("lockTime").textContent = fmtCountdown(left);
    document.getElementById("lockBar").style.width = ((now - lock.start) / (lock.end - lock.start)) * 100 + "%";

    const state = prayerState(new Date());
    const p = document.getElementById("lockPrayer");
    if (!state) {
        p.textContent = "Set your location in Prayer to see the next prayer here";
    } else {
        const inLock = state.next.getTime() < lock.end;
        p.textContent = PRAYER_LABELS[state.nextName] + " " + fmtClock(state.next) + " · in " + fmtCountdown(state.next - new Date()) + (inLock ? " · during this lock-in, put the phone down" : "");
    }
}

document.getElementById("lockDoneOk").addEventListener("click", () => {
    document.getElementById("lockDone").style.display = "none";
});

// hold 3 seconds to unlock
const holdBtn = document.getElementById("holdUnlock");
const holdFill = document.getElementById("holdFill");
let holdTimer = null;
let holdStart = 0;

function holdBegin(event) {
    event.preventDefault();
    holdStart = Date.now();
    holdFill.style.transition = "width 3s linear";
    holdFill.style.width = "100%";
    holdTimer = setTimeout(() => {
        holdCancel();
        endLock();
    }, 3000);
}
function holdCancel() {
    clearTimeout(holdTimer);
    holdFill.style.transition = "width .2s";
    holdFill.style.width = "0%";
}
holdBtn.addEventListener("pointerdown", holdBegin);
["pointerup", "pointerleave", "pointercancel"].forEach((ev) => holdBtn.addEventListener(ev, holdCancel));

// re-acquire wake lock when coming back to the tab
document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && lock) requestWake();
});

// ---------- ONE CLOCK FOR EVERYTHING ----------
setInterval(() => {
    tickHome();
    if (prayerView.classList.contains("open")) tickPrayer();
    if (lock) tickLock();
}, 1000);

tickHome();
if (lock) {
    lockView.classList.add("open"); // reopen the lock after a refresh
    renderLock();
    requestWake();
}

// "Change location" link in the prayer view
document.getElementById("changeLoc").addEventListener("click", () => {
    loc = null;
    localStorage.removeItem("hm_loc");
    document.getElementById("settingsView").classList.remove("open");
    prayerView.classList.add("open");
    renderPrayer();
});
