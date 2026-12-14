const searchInput = document.getElementById("search");
const refreshButton = document.getElementById("refresh");
const clearAllButton = document.getElementById("clearAll");
const storageTableBody = document.querySelector("#storageTable tbody");
const emptyState = document.getElementById("emptyState");
const summary = document.getElementById("summary");
const tabButtons = Array.from(document.querySelectorAll(".tab"));

let allItems = [];
let activeFilter = "all";

function computeSize(value) {
  return new Blob([value]).size;
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function renderRows(items) {
  storageTableBody.replaceChildren();
  if (!items.length) {
    emptyState.textContent = "No storage items found.";
    emptyState.style.display = "block";
    return;
  }

  emptyState.style.display = "none";
  const fragment = document.createDocumentFragment();

  items.forEach((item) => {
    const row = document.createElement("tr");

    const typeCell = document.createElement("td");
    typeCell.textContent = item.type;

    const keyCell = document.createElement("td");
    keyCell.textContent = item.key;

    const valueCell = document.createElement("td");
    const pre = document.createElement("pre");
    pre.textContent = item.value;
    valueCell.appendChild(pre);

    const sizeCell = document.createElement("td");
    sizeCell.textContent = formatBytes(item.size);

    const actionCell = document.createElement("td");
    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", () => removeItem({ type: item.type, key: item.key }));
    actionCell.appendChild(removeBtn);

    row.append(typeCell, keyCell, valueCell, sizeCell, actionCell);
    fragment.appendChild(row);
  });

  storageTableBody.appendChild(fragment);
}

function updateSummary(items) {
  const count = items.length;
  const totalBytes = items.reduce((sum, item) => sum + item.size, 0);
  summary.textContent = `${count} item${count === 1 ? "" : "s"} · ${formatBytes(totalBytes)} total`;
}

function getActiveItems() {
  const filter = activeFilter;
  const query = searchInput.value.trim().toLowerCase();

  return allItems
    .filter((item) => filter === "all" || item.type === filter)
    .filter((item) => {
      if (!query) return true;
      return item.key.toLowerCase().includes(query) || item.value.toLowerCase().includes(query);
    });
}

function refreshUI() {
  const items = getActiveItems();
  renderRows(items);
  updateSummary(items);
}

function isInspectableUrl(url) {
  return typeof url === "string" && /^https?:\/\//i.test(url);
}

function fetchPageStorage(tabId) {
  return chrome.scripting
    .executeScript({
      target: { tabId },
      func: () => {
        const local = [];
        const session = [];

        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          local.push({ type: "localStorage", key: String(key), value: String(localStorage.getItem(key) ?? "") });
        }

        for (let i = 0; i < sessionStorage.length; i++) {
          const key = sessionStorage.key(i);
          session.push({ type: "sessionStorage", key: String(key), value: String(sessionStorage.getItem(key) ?? "") });
        }

        return { local, session };
      },
    })
    .then((results) => results?.[0]?.result || { local: [], session: [] });
}

function fetchCookies(url) {
  return new Promise((resolve) => {
    chrome.cookies.getAll({ url }, (cookies = []) => {
      const list = cookies.map((cookie) => ({
        type: "cookies",
        key: cookie.name,
        value: `${cookie.value}`,
      }));
      resolve(list);
    });
  });
}

function loadStorage() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    if (!tab || !isInspectableUrl(tab.url)) {
      storageTableBody.replaceChildren();
      emptyState.textContent = "Open an HTTP/HTTPS webpage to inspect storage.";
      emptyState.style.display = "block";
      summary.textContent = "";
      return;
    }

    Promise.all([fetchPageStorage(tab.id), fetchCookies(tab.url)])
      .then(([pageStorage, cookieList]) => {
        const localItems = pageStorage.local.map((item) => ({
          ...item,
          size: computeSize(item.key + item.value),
        }));

        const sessionItems = pageStorage.session.map((item) => ({
          ...item,
          size: computeSize(item.key + item.value),
        }));

        const cookieItems = cookieList.map((item) => ({
          ...item,
          size: computeSize(item.key + item.value),
        }));

        allItems = [...localItems, ...sessionItems, ...cookieItems];
        refreshUI();
      })
      .catch((err) => {
        storageTableBody.replaceChildren();
        emptyState.textContent = `Unable to inspect storage: ${err.message || err}`;
        emptyState.style.display = "block";
        summary.textContent = "";
      });
  });
}

function removeItem({ type, key }) {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    if (!tab || !isInspectableUrl(tab.url)) return;

    if (type === "cookies") {
      chrome.cookies.remove({ url: tab.url, name: key }, () => loadStorage());
    } else {
      chrome.scripting.executeScript(
        {
          target: { tabId: tab.id },
          func: (storageType, storageKey) => {
            if (storageType === "localStorage") localStorage.removeItem(storageKey);
            if (storageType === "sessionStorage") sessionStorage.removeItem(storageKey);
          },
          args: [type, key],
        },
        loadStorage
      );
    }
  });
}

async function clearAll() {
  if (!confirm("Clear all localStorage, sessionStorage, and non-HttpOnly cookies for this page?")) {
    return;
  }

  chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
    const tab = tabs[0];
    if (!tab || !isInspectableUrl(tab.url)) return;

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        localStorage.clear();
        sessionStorage.clear();
      },
    });

    const cookies = await chrome.cookies.getAll({ url: tab.url });
    await Promise.all(
      cookies.map((cookie) => chrome.cookies.remove({ url: tab.url, name: cookie.name }))
    );

    loadStorage();
  });
}

searchInput.addEventListener("input", refreshUI);
refreshButton.addEventListener("click", loadStorage);
clearAllButton.addEventListener("click", clearAll);

tabButtons.forEach((button) => {
  button.addEventListener("click", () => {
    tabButtons.forEach((tab) => tab.classList.remove("active"));
    button.classList.add("active");
    activeFilter = button.dataset.type;
    refreshUI();
  });
});

loadStorage();
