# Android App Manager (Chrome Extension)
[Deutsch unten]
A simple, browser-based tool to automate Android app testing via WebUSB/ADB. Launch and close multiple apps in a sequence and capture screenshots with automated timestamps.
## Features
- **Direct WebUSB connection**: No local ADB server required (ensure `adb kill-server` is run).
- **RSA Authentication**: Automatic key generation for secure connection.
- **Sequence Automation**: Define a list of apps and how long they should stay open.
- **Automated Screenshots**: Opt-in screenshots with app name and timestamp overlay.
- **App Search**: Quickly filter through hundreds of installed apps.
## Installation
Since this is a developer version, it must be loaded manually:
1. Download this repository as a **ZIP** and extract it.
2. Open Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer Mode** (top right corner).
4. Click **Load unpacked** and select the folder you just extracted.
## Requirements
- Android device with **USB Debugging** enabled.
- For Windows users: If the device is not detected, you might need to use [Zadig](https://zadig.akeo.ie/) to install the **WinUSB** driver for the ADB interface.
---
# Android App Manager (Chrome Erweiterung)
Ein einfaches, Browser-basiertes Tool zur Automatisierung von Android-App-Tests via WebUSB/ADB. Starten und schließen Sie mehrere Apps nacheinander und erstellen Sie Screenshots mit automatischen Zeitstempeln.
## Funktionen
- **Direkte WebUSB-Verbindung**: Kein lokaler ADB-Server nötig (ggf. `adb kill-server` ausführen).
- **RSA-Authentifizierung**: Automatische Schlüsselgenerierung für eine sichere Verbindung.
- **Sequenz-Automatisierung**: Definieren Sie eine Liste von Apps und deren Laufzeit.
- **Automatisierte Screenshots**: Screenshots mit App-Name und Zeitstempel-Überlagerung.
- **App-Suche**: Schnelles Filtern durch hunderte installierte Apps.
## Installation
Da dies eine Entwicklerversion ist, muss sie manuell geladen werden:
1. Laden Sie dieses Repository als **ZIP** herunter und entpacken Sie es.
2. Öffnen Sie Chrome und geben Sie `chrome://extensions/` in die Adresszeile ein.
3. Aktivieren Sie den **Entwicklermodus** (oben rechts).
4. Klicken Sie auf **Entpackte Erweiterung laden** und wählen Sie den entpackten Ordner aus.
## Voraussetzungen
- Android-Gerät mit aktiviertem **USB-Debugging**.
- Für Windows-Nutzer: Falls das Gerät nicht erkannt wird, muss eventuell mit [Zadig](https://zadig.akeo.ie/) der **WinUSB**-Treiber für das ADB-Interface installiert werden.
