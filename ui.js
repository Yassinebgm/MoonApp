// UI GLUE: bottom tab bar, tile subtitles, prayer chip.
const panels = {
    prayer: document.getElementById("prayerView"),
    lock: document.getElementById("lockView"),
    books: document.getElementById("booksView"),
    settings: document.getElementById("settingsView"),
    todo: document.getElementById("todoView"),
    manga: document.getElementById("mangaView"),
    sport: document.getElementById("sportView"),
};
const tabs = {
    today: document.getElementById("tabToday"),
    prayer: document.getElementById("tabPrayer"),
    lock: document.getElementById("tabFocus"),
    books: document.getElementById("tabLibrary"),
    settings: document.getElementById("tabSettings"),
};

function closeAllPanels() {
    ["prayer", "books", "settings", "todo", "manga", "sport"].forEach((k) => panels[k].classList.remove("open"));
}

// each tab: close whatever is open, then open its panel
tabs.today.addEventListener("click", closeAllPanels);
tabs.prayer.addEventListener("click", () => { closeAllPanels(); document.getElementById("openPrayer").click(); });
tabs.lock.addEventListener("click", () => { closeAllPanels(); document.getElementById("openLock").click(); });
tabs.books.addEventListener("click", () => { closeAllPanels(); document.getElementById("openBooks").click(); });
tabs.settings.addEventListener("click", () => { closeAllPanels(); panels.settings.classList.add("open"); renderPrayer(); });
document.getElementById("closeSettings").addEventListener("click", () => panels.settings.classList.remove("open"));
document.getElementById("prayerChip").addEventListener("click", () => document.getElementById("openPrayer").click());

// highlight the tab of whichever panel is open (todo and manga highlight none)
function syncTabs() {
    let active = "today";
    if (panels.settings.classList.contains("open")) active = "settings";
    else if (panels.books.classList.contains("open")) active = "books";
    else if (panels.prayer.classList.contains("open")) active = "prayer";
    else if (panels.lock.classList.contains("open")) active = "lock";
    else if (panels.todo.classList.contains("open") || panels.manga.classList.contains("open") || panels.sport.classList.contains("open")) active = "";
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
