// Diagnostic check
if (typeof Adb === 'undefined') {
    alert("Fehler: Die Adb-Bibliothek wurde nicht geladen! Prüfen Sie, ob lib/webadb.js vorhanden ist.");
} else {
    console.log("Adb Library geladen:", Adb);
}

// Utility: Log to UI
function addLog(msg) {
    console.log("[ADB Log]:", msg);
    const time = new Date().toLocaleTimeString();
    const entry = document.createElement('div');
    entry.style.marginBottom = '2px';
    entry.innerText = `[${time}] ${msg}`;
    logDiv.appendChild(entry);
    logDiv.scrollTop = logDiv.scrollHeight;
}

const connectBtn = document.getElementById('connectBtn');
const mainControls = document.getElementById('mainControls');
const appListDiv = document.getElementById('appList');
const logDiv = document.getElementById('log');
const statusText = document.getElementById('statusText');
const progressFill = document.getElementById('progressFill');

let adb = null;
let selectedApps = new Set();
let running = false;
let allPackages = [];

// UI Logic
document.getElementById('enableScreenshots').onchange = (e) => {
    document.getElementById('folderSettings').style.display = e.target.checked ? 'block' : 'none';
};

// Search functionality
document.getElementById('searchApp').oninput = () => renderApps(allPackages);

// Connect to Device
connectBtn.addEventListener('click', async () => {
    try {
        addLog("Öffne Geräte-Auswahl...");
        if (!navigator.usb) {
            throw new Error("Dieser Browser unterstützt kein WebUSB.");
        }
        
        // Loosened filters to show all devices if strict ADB filters fail
        const device = await navigator.usb.requestDevice({ filters: [] });
        addLog("Gerät ausgewählt. Öffne Verbindung...");
        
        await device.open();
        const transport = new Adb.WebUSB.Transport(device);
        
        addLog("Verbinde via ADB...");
        adb = await transport.connectAdb("host", () => {
            addLog("INFO: Erstelle neuen Sicherheitsschlüssel oder warte auf Smartphone-Bestätigung...");
            document.getElementById('connectionStatus').innerText = "Bitte auf dem Smartphone bestätigen!";
            document.getElementById('connectionStatus').style.color = "#fbbf24"; // Amber/Yellow
        });
        addLog("Verbindung hergestellt!");
        
        document.getElementById('connectionStatus').innerText = "Gerät: " + (adb.banner.split(':')[0] || "Verbunden");
        document.getElementById('connectionStatus').style.color = "var(--accent)";
        document.getElementById('setupView').style.display = 'none';
        mainControls.style.display = 'block';
        document.getElementById('statusPanel').style.display = 'block';
        
        loadApps();
    } catch (err) {
        console.error("Detaillierter Fehler:", err);
        const errorMsg = err.message || err.toString() || "Unbekannter Fehler";
        addLog("Fehler: " + errorMsg);
        alert("Verbindungsfehler: " + errorMsg);
        
        if (errorMsg.includes("claimInterface") || errorMsg.includes("is busy")) {
            addLog("Tipp: Beenden Sie UNBEDINGT den lokalen ADB-Server (adb kill-server)!");
        } else if (errorMsg.includes("Authentifizierung") || errorMsg.includes("auth")) {
            addLog("Tipp: Schauen Sie auf Ihr Handy und bestätigen Sie die USB-Debugging-Anfrage.");
        } else if (errorMsg.includes("null")) {
            addLog("Tipp: Das ausgewählte Gerät scheint kein ADB-fähiges Smartphone zu sein.");
        }
    }
});

// Helper: Run shell command and return output
async function runCommand(cmd) {
    if (!adb) return "";
    try {
        const shell = await adb.shell(cmd);
        let output = "";
        while (true) {
            const msg = await shell.receive();
            if (msg.cmd === "CLSE") break;
            if (msg.cmd === "WRTE") {
                output += new TextDecoder().decode(msg.data);
                await shell.send("OKAY");
            }
        }
        return output;
    } catch (err) {
        console.error("Fehler in runCommand:", err);
        return "";
    }
}

// Helper: Capture screenshot from device and save to downloads
async function captureScreenshot(pkg) {
    if (!adb) return;
    try {
        addLog(`📸 Erstelle Screenshot für ${pkg}...`);
        const stream = await adb.open("exec:screencap -p");
        let chunks = [];
        
        while (true) {
            const msg = await stream.receive();
            if (msg.cmd === "CLSE") break;
            if (msg.cmd === "WRTE") {
                chunks.push(msg.data.buffer.slice(msg.data.byteOffset, msg.data.byteOffset + msg.data.byteLength));
                await stream.send("OKAY");
            }
        }
        
        const blob = new Blob(chunks, { type: 'image/png' });
        const imgUrl = URL.createObjectURL(blob);
        
        // Add Timestamp via Canvas
        const img = new Image();
        img.src = imgUrl;
        await new Promise(resolve => {
            img.onload = resolve;
            img.onerror = () => resolve(); // Avoid getting stuck
        });
        
        const canvas = document.createElement('canvas');
        canvas.width = img.width || 1080; // Fallback
        canvas.height = img.height || 1920; 
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        
        // Timestamp style
        const now = new Date();
        const timestamp = now.toLocaleString();
        ctx.font = `${Math.round(canvas.height / 50)}px sans-serif`;
        ctx.fillStyle = "white";
        ctx.strokeStyle = "black";
        ctx.lineWidth = 4;
        
        const textX = 20;
        const textY = canvas.height - 40;
        ctx.strokeText(`${pkg} - ${timestamp}`, textX, textY);
        ctx.fillText(`${pkg} - ${timestamp}`, textX, textY);
        
        const finalDataUrl = canvas.toDataURL('image/png');
        const folder = document.getElementById('folderName').value.trim();
        const timestampSafe = now.toISOString().replace(/[:.]/g, '-');
        const filename = (folder ? folder + "/" : "") + `screenshot_${pkg}_${timestampSafe}.png`;
        
        chrome.downloads.download({
            url: finalDataUrl,
            filename: filename,
            conflictAction: 'uniquify'
        });
        
        URL.revokeObjectURL(imgUrl);
        addLog(`✅ Screenshot gespeichert: ${filename}`);
    } catch (err) {
        console.error("Screenshot Fehler:", err);
        addLog("❌ Screenshot fehlgeschlagen: " + err.message);
    }
}

// Load Apps from Phone
async function loadApps() {
    if (!adb) return;
    try {
        addLog("Lese App-Liste...");
        const output = await runCommand("pm list packages -3");
        
        const packages = output.split('\n')
            .filter(line => line.startsWith('package:'))
            .map(line => line.replace('package:', '').trim())
            .sort();
            
        allPackages = packages;
        renderApps(allPackages);
        addLog(`${packages.length} Apps gefunden.`);
    } catch (err) {
        addLog("Fehler beim Laden: " + err.message);
    }
}

function renderApps(packages) {
    const searchTerm = document.getElementById('searchApp').value.toLowerCase();
    appListDiv.innerHTML = "";
    
    const filtered = packages.filter(pkg => pkg.toLowerCase().includes(searchTerm));
    
    if (filtered.length === 0) {
        appListDiv.innerHTML = `<div style="padding:2rem; text-align:center; color: var(--text-dim);">Keine Apps gefunden</div>`;
        return;
    }

    filtered.forEach(pkg => {
        const item = document.createElement('div');
        item.className = 'app-item';
        const isChecked = selectedApps.has(pkg);
        item.innerHTML = `
            <input type="checkbox" data-pkg="${pkg}" ${isChecked ? 'checked' : ''}>
            <span>${pkg}</span>
        `;
        item.onclick = (e) => {
            if (e.target.tagName !== 'INPUT') {
                const cb = item.querySelector('input');
                cb.checked = !cb.checked;
                toggleApp(pkg, cb.checked);
            }
        };
        item.querySelector('input').onclick = (e) => toggleApp(pkg, e.target.checked);
        appListDiv.appendChild(item);
    });
}

function toggleApp(pkg, selected) {
    if (selected) selectedApps.add(pkg);
    else selectedApps.delete(pkg);
}

// Sequence Logic
document.getElementById('startBtn').onclick = async () => {
    if (selectedApps.size === 0) return alert("Bitte wählen Sie Apps aus!");
    if (running) return;
    
    running = true;
    document.getElementById('startBtn').disabled = true;
    const apps = Array.from(selectedApps);
    const duration = parseInt(document.getElementById('duration').value) || 10;
    
    addLog(`Starte Sequenz für ${apps.length} Apps...`);
    
    try {
        for (let i = 0; i < apps.length; i++) {
            if (!running) break;
            const pkg = apps[i];
            
            // Progress
            const pct = Math.round((i / apps.length) * 100);
            progressFill.style.width = pct + "%";
            document.getElementById('progressText').innerText = pct + "%";
            statusText.innerText = `Lasse ${pkg} laufen...`;
            
            // Start App
            addLog(`Öffne ${pkg}...`);
            await runCommand(`monkey -p ${pkg} -c android.intent.category.LAUNCHER 1`);
            
            // Screenshot opt-in
            if (document.getElementById('enableScreenshots').checked) {
                await new Promise(r => setTimeout(r, 2000)); // Wait for app load
                await captureScreenshot(pkg);
            }
            
            // Wait
            for (let s = 0; s < duration; s++) {
                if (!running) break;
                await new Promise(r => setTimeout(r, 1000));
            }
            
            if (!running) break;
            
            // Stop App
            addLog(`Schließe ${pkg}...`);
            await runCommand(`am force-stop ${pkg}`);
        }
        
        progressFill.style.width = "100%";
        statusText.innerText = running ? "Fertig!" : "Gestoppt";
        addLog("Sequenz beendet.");
        document.getElementById('progressText').innerText = "100%";
    } catch (err) {
        addLog("Fehler während Sequenz: " + err.message);
    } finally {
        running = false;
        document.getElementById('startBtn').disabled = false;
    }
};

document.getElementById('stopBtn').onclick = () => {
    running = false;
    addLog("Stopp-Signal gesendet...");
};
