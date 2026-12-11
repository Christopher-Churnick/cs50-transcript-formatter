```markdown
# CS50 Transcript Formatter (Hardened)

A lightweight, Manifest V3 browser extension that formats raw `.txt` lecture transcripts on `cdn.cs50.net` into a readable, searchable layout with light/dark themes and a raw-text toggle.

## Features

* **Clean Typography:** Normalizes transcription artifacts and groups sentences into scannable paragraphs.
* **Live Paragraph Filtering:** Instant local text search across the loaded lecture transcript.
* **Theme & View Toggles:** Switch between light and dark modes or toggle back to the original unformatted text.
* **Scoped Execution:** Runs exclusively on `https://cdn.cs50.net/*/*/lectures/*/lang/*/*.txt`.

---

## Security Architecture & Considerations

Browser extensions run with elevated privileges inside your browser, so you should understand both how this extension limits risk and what inherent risks exist when installing any local extension.

### How This Extension Protects You
* **Zero Browser API Permissions:** Both `permissions` and `host_permissions` in `manifest.json` are empty (`[]`). The extension cannot access your browsing history, tabs, cookies, bookmarks, clipboard, or other websites.
* **Strict URL & Protocol Scoping:** Execution is restricted at both the manifest level (`matches`) and runtime level (`window.location` check) to HTTPS `.txt` lecture transcripts on `cdn.cs50.net`.
* **XSS-Safe DOM Construction:** All UI elements are created via `document.createElement()` and populated with `.textContent` (zero `innerHTML` usage), preventing arbitrary script execution even if upstream transcript text contains HTML characters.
* **Bounded Input & ReDoS Protection:** Transcript processing is capped at 2 MB, search queries are limited to 100 characters using literal substring matching (`.includes()`), and regular expressions avoid unbounded backtracking.
* **No External Network Activity:** All text processing happens locally in memory. Zero telemetry, analytics, or external `fetch` requests are made.
* **Closed Shadow DOM Isolation:** Encapsulates the reader's styles and controls inside a closed shadow root to prevent CSS or DOM collisions with other browser extensions.

### Inherent Risks to Keep in Mind
* **Unpacked Extension Trust:** Loading an unpacked extension in Developer Mode bypasses automated browser web store reviews. Only load extensions from sources you trust—or after auditing the files yourself.
* **Upstream Host Dependency:** Because the content script reads text directly from `cdn.cs50.net`, its behavior depends on the structure and availability of CS50's CDN transcript pages (`body > pre`).
* **Local File Tampering:** Any program or user with write access to your local extension folder could modify `content.js` or `manifest.json` while Developer Mode is active. Keep the extension directory in a standard user-owned folder with normal file permissions.

---

## Verify Before Installing

Before loading this extension into your browser, inspect both files in the repository to verify their safety:

1. **Check `manifest.json`:** Confirm `permissions` and `host_permissions` remain `[]` and that `content_scripts[0].matches` is strictly limited to `https://cdn.cs50.net/*/*/lectures/*/lang/*/*.txt`.
2. **Audit `content.js`:** Verify there are no network calls (`fetch`, `XMLHttpRequest`, `WebSocket`), no `eval()` or `innerHTML` assignments, and no access to `document.cookie` or `localStorage`.

---

## Installation (Chromium Browsers)

Once you have reviewed and verified the code:

1. Download or clone this repository into a permanent local folder.
2. Open your browser and navigate to `chrome://extensions` (or `edge://extensions` / `brave://extensions`).
3. Enable **Developer mode** using the toggle in the top-right corner.
4. Click **Load unpacked** and select the folder containing `manifest.json` and `content.js`.
5. Navigate to any CS50 `.txt` transcript URL on `cdn.cs50.net` to use the formatted reader.

```
