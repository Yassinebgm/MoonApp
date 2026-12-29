// UI GLUE: bottom tab bar, tile subtitles, prayer chip.
const panels = {
    prayer: document.getElementById("prayerView"),
    lock: document.getElementById("lockView"),
    books: document.getElementById("booksView"),
    settings: document.getElementById("settingsView"),
    todo: document.getElementById("todoView"),
    manga: document.getElementById("mangaView"),
    sport: document.getElementById("sportView"),
    progress: document.getElementById("progressView"),
    files: document.getElementById("filesView"),
};
const tabs = {
    today: document.getElementById("tabToday"),
    progress: document.getElementById("tabProgress"),
    files: document.getElementById("tabFiles"),
    settings: document.getElementById("tabSettings"),
};

function closeAllPanels() {
    Object.keys(panels).forEach((k) => { if (k !== "lock") panels[k].classList.remove("open"); });
}

// each tab: close whatever is open, then open its panel
tabs.today.addEventListener("click", closeAllPanels);
tabs.progress.addEventListener("click", () => { closeAllPanels(); panels.progress.classList.add("open"); });
tabs.files.addEventListener("click", () => { closeAllPanels(); panels.files.classList.add("open"); });
tabs.settings.addEventListener("click", () => { closeAllPanels(); panels.settings.classList.add("open"); renderPrayer(); });
document.getElementById("closeSettings").addEventListener("click", () => panels.settings.classList.remove("open"));
document.getElementById("prayerChip").addEventListener("click", () => document.getElementById("openPrayer").click());

// highlight the tab of the open panel; panels opened from a tile highlight no tab
function syncTabs() {
    let active = "today";
    if (panels.settings.classList.contains("open")) active = "settings";
    else if (panels.progress.classList.contains("open")) active = "progress";
    else if (panels.files.classList.contains("open")) active = "files";
    else if (["prayer", "books", "todo", "manga", "sport", "lock"].some((k) => panels[k].classList.contains("open"))) active = "";
    Object.keys(tabs).forEach((k) => tabs[k].classList.toggle("active", k === active));
}
Object.keys(panels).forEach((k) => new MutationObserver(syncTabs).observe(panels[k], { attributes: true, attributeFilter: ["class"] }));
syncTabs();

// small live subtitles on the tiles
function updateSubs() {
    const open = readJSON("tasks", []).filter((t) => !t.done).length;
    document.getElementById("subTodo").textContent = open + " open";
    const today = dayKey(new Date());
    document.getElementById("subSport").textContent = countOn(today, "pushups") + " push-ups today";
    const st = prayerState(new Date());
    document.getElementById("subPrayer").textContent = st ? PRAYER_LABELS[st.nextName] + " " + fmtClock(st.next) : "Set location";
    document.getElementById("subLock").textContent = lock ? "Active" : "Start a session";
}
updateSubs();
setInterval(updateSubs, 2000);
