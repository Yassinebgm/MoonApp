// LOCAL FILES: keep PDFs, images and audio on this device (IndexedDB), open them in the app.
let filesDb = null;
function openFilesDb() {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open("hm_files", 1);
        req.onupgradeneeded = () => req.result.createObjectStore("files", { keyPath: "id", autoIncrement: true });
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}
function dbDo(mode, fn) {
    return new Promise((resolve, reject) => {
        const tx = filesDb.transaction("files", mode);
        const result = fn(tx.objectStore("files"));
        tx.oncomplete = () => resolve(result && result.result !== undefined ? result.result : undefined);
        tx.onerror = () => reject(tx.error);
    });
}

const filesView = document.getElementById("filesView");
const fileListEl = document.getElementById("fileList");
const fileMsg = document.getElementById("fileMsg");
const audioEl = document.getElementById("audioPlayer");
let audioUrl = null;

document.getElementById("closeFiles").addEventListener("click", () => filesView.classList.remove("open"));

function sizeText(bytes) {
    if (bytes > 1048576) return (bytes / 1048576).toFixed(1) + " MB";
    return Math.max(1, Math.round(bytes / 1024)) + " KB";
}
function kindOf(f) {
    if (f.type === "application/pdf") return "pdf";
    if (f.type.startsWith("image/")) return "image";
    if (f.type.startsWith("audio/")) return "audio";
    return "other";
}

async function allFiles() {
    if (!filesDb) return [];
    const req = await new Promise((resolve, reject) => {
        const r = filesDb.transaction("files").objectStore("files").getAll();
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
    });
    return req.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
}

async function renderFiles() {
    if (!filesDb) {
        fileMsg.textContent = "Storage is not available in this browser.";
        return;
    }
    const files = await allFiles();
    fileListEl.innerHTML = "";
    if (files.length === 0) {
        const li = document.createElement("li");
        li.className = "muted";
        li.textContent = "No files yet. Add a PDF, images or audio.";
        fileListEl.appendChild(li);
    }
    files.forEach((f) => {
        const kind = kindOf(f);
        const li = document.createElement("li");
        li.className = "file-row";
        const info = document.createElement("div");
        info.className = "file-info";
        const name = document.createElement("div");
        name.className = "file-name";
        name.textContent = f.name;
        const meta = document.createElement("div");
        meta.className = "muted";
        meta.textContent = kind.toUpperCase() + " · " + sizeText(f.size);
        info.appendChild(name);
        info.appendChild(meta);

        const open = document.createElement("button");
        open.type = "button";
        open.textContent = kind === "audio" ? "Play" : "Open";
        open.addEventListener("click", () => openFile(f));
        const del = document.createElement("button");
        del.type = "button";
        del.textContent = "Delete";
        del.addEventListener("click", async () => {
            await dbDo("readwrite", (s) => s.delete(f.id));
            renderFiles();
        });
        li.appendChild(info);
        if (kind !== "other") li.appendChild(open);
        li.appendChild(del);
        fileListEl.appendChild(li);
    });

    const images = files.filter((f) => kindOf(f) === "image");
    document.getElementById("openAllImages").style.display = images.length > 1 ? "block" : "none";

    try {
        const est = await navigator.storage.estimate();
        document.getElementById("storageText").textContent = "Used by the app: " + sizeText(est.usage || 0);
    } catch (e) { /* not supported */ }
}

function feedReader(fileObjects) {
    const dt = new DataTransfer();
    fileObjects.forEach((x) => dt.items.add(x));
    const input = document.getElementById("mangaInput");
    input.files = dt.files;
    input.dispatchEvent(new Event("change"));
    filesView.classList.remove("open");
    document.getElementById("mangaView").classList.add("open");
}
function toFile(f) {
    return new File([f.blob], f.name, { type: f.type });
}

function openFile(f) {
    const kind = kindOf(f);
    if (kind === "audio") {
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        audioUrl = URL.createObjectURL(f.blob);
        audioEl.src = audioUrl;
        audioEl.play().catch(() => { });
        document.getElementById("nowPlaying").textContent = "Now playing: " + f.name;
    } else {
        feedReader([toFile(f)]);
    }
}

document.getElementById("openAllImages").addEventListener("click", async () => {
    const images = (await allFiles()).filter((f) => kindOf(f) === "image");
    feedReader(images.map(toFile));
});

document.getElementById("fileInput").addEventListener("change", async (event) => {
    const picked = Array.from(event.target.files);
    event.target.value = "";
    if (picked.length === 0 || !filesDb) return;
    fileMsg.textContent = "Saving...";
    try {
        for (const f of picked) {
            await dbDo("readwrite", (s) => s.add({ name: f.name, type: f.type || "application/octet-stream", size: f.size, blob: f }));
        }
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
        fileMsg.textContent = picked.length + " file" + (picked.length === 1 ? "" : "s") + " saved on this device.";
    } catch (e) {
        fileMsg.textContent = "Could not save (storage full or blocked).";
    }
    renderFiles();
});

openFilesDb().then((db) => { filesDb = db; renderFiles(); }).catch(() => { fileMsg.textContent = "Storage is not available in this browser."; });
// refresh the list every time the panel opens
new MutationObserver(() => { if (filesView.classList.contains("open")) renderFiles(); }).observe(filesView, { attributes: true, attributeFilter: ["class"] });
