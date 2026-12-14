# Browser Storage Explorer

Chrome Manifest V3 browser extension for inspecting, searching, filtering, and clearing `localStorage`, `sessionStorage`, and cookies on the active HTTP/HTTPS browser tab.

## Implemented Features

- **Unified Storage Inspector:** Reads `localStorage` (`chrome.scripting.executeScript`), `sessionStorage`, and cookies (`chrome.cookies.getAll`) for the active tab.
- **Filter & Live Search:** Filter by storage type (`All`, `Local`, `Session`, `Cookies`) and search keys/values in real time.
- **Byte-Size Metrics:** Displays per-entry UTF-8 byte sizes (`Blob`) alongside total item count and size summary.
- **Selective & Bulk Removal:** Remove individual entries or clear page storage and cookies with a confirmation prompt.
- **Safe Rendering:** Renders all keys and values using DOM `textContent` nodes to prevent markup injection from stored values.

## Technology Stack

- **Platform:** Chrome Extensions Manifest V3 (`activeTab`, `scripting`, `cookies`, `<all_urls>`)
- **UI:** Vanilla HTML5, CSS3, JavaScript

## Installation (Load Unpacked in Chrome)

1. Clone the repository:
   ```bash
   git clone https://github.com/rishav-raj-genx/Browser-Storage-Explorer.git
   ```
2. Open `chrome://extensions` in Chrome or any Chromium browser.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the `Browser-Storage-Explorer` folder.
5. Open any standard HTTP/HTTPS webpage and click the **Browser Storage Explorer** toolbar icon.

## Project Structure

```text
├── manifest.json # Chrome Manifest V3 permissions & popup config
├── popup.html    # Extension popup markup
├── popup.css     # Extension popup styles
├── popup.js      # Storage inspection, filtering, and removal logic
└── LICENSE       # MIT License
```

## Notes & Limitations

- Only inspects standard `http://` and `https://` tabs (restricted browser schemes such as `chrome://` cannot be scripted).
- Chrome extension project — not applicable for GitHub Pages web hosting.
- Verified via `node --check popup.js` and `manifest.json` JSON validation; no automated extension test harness is included.

## License

Licensed under the [MIT License](LICENSE).
