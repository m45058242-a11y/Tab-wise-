
const saveCurrentButton = document.getElementById("saveCurrentTab");
const saveAllButton = document.getElementById("saveAllTabs");
const searchInput = document.getElementById("searchInput");
const savedTabsContainer = document.getElementById("savedTabs");
const savedCount = document.getElementById("savedCount");
const tabCount = document.getElementById("tabCount");
const clearAllButton = document.getElementById("clearAll");

let savedTabs = [];

function getWebsiteTitle(tab) {
  return tab.title || tab.url || "Untitled website";
}

async function loadSavedTabs() {
  const result = await chrome.storage.local.get("savedTabs");
  savedTabs = result.savedTabs || [];
  renderSavedTabs();
}

async function updateTabCount() {
  const tabs = await chrome.tabs.query({});
  tabCount.textContent = tabs.length;
}

async function saveWebsite(tab) {
  if (!tab || !tab.url ||
      (!tab.url.startsWith("http://") &&
       !tab.url.startsWith("https://"))) {
    alert("This type of page cannot be saved.");
    return;
  }

  const alreadySaved = savedTabs.some(
    item => item.url === tab.url
  );

  if (alreadySaved) {
    alert("This website is already saved!");
    return;
  }

  savedTabs.unshift({
    title: getWebsiteTitle(tab),
    url: tab.url,
    savedAt: Date.now()
  });

  await chrome.storage.local.set({ savedTabs });

  renderSavedTabs();
}

saveCurrentButton.addEventListener("click", async () => {
  const tabs = await chrome.tabs.query({
    active: true,
    currentWindow: true
  });

  if (tabs.length > 0) {
    await saveWebsite(tabs[0]);
  }
});

saveAllButton.addEventListener("click", async () => {
  const tabs = await chrome.tabs.query({
    currentWindow: true
  });

  let added = 0;

  for (const tab of tabs) {
    if (
      tab.url &&
      (tab.url.startsWith("http://") ||
       tab.url.startsWith("https://")) &&
      !savedTabs.some(item => item.url === tab.url)
    ) {
      savedTabs.unshift({
        title: getWebsiteTitle(tab),
        url: tab.url,
        savedAt: Date.now()
      });

      added++;
    }
  }

  await chrome.storage.local.set({ savedTabs });

  renderSavedTabs();

  alert(added + " website(s) saved!");
});

function renderSavedTabs() {
  const search = searchInput.value.toLowerCase().trim();

  savedTabsContainer.replaceChildren();

  const filteredTabs = savedTabs.filter(tab =>
    tab.title.toLowerCase().includes(search) ||
    tab.url.toLowerCase().includes(search)
  );

  savedCount.textContent = savedTabs.length;

  if (filteredTabs.length === 0) {
    const message = document.createElement("p");
    message.className = "empty";
    message.textContent = savedTabs.length === 0
      ? "Your saved websites will appear here."
      : "No matching websites found.";

    savedTabsContainer.appendChild(message);
    return;
  }

  filteredTabs.forEach(tab => {
    const item = document.createElement("div");
    item.className = "saved-item";

    const info = document.createElement("div");
    info.className = "saved-info";

    const title = document.createElement("strong");
    title.textContent = tab.title;

    const url = document.createElement("small");
    url.textContent = tab.url;

    info.appendChild(title);
    info.appendChild(url);

    const openButton = document.createElement("button");
    openButton.textContent = "Open";

    openButton.addEventListener("click", () => {
      chrome.tabs.create({ url: tab.url });
    });

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "Delete";
    deleteButton.className = "delete";

    deleteButton.addEventListener("click", async () => {
      savedTabs = savedTabs.filter(
        saved => saved.url !== tab.url
      );

      await chrome.storage.local.set({ savedTabs });
      renderSavedTabs();
    });

    item.appendChild(info);
    item.appendChild(openButton);
    item.appendChild(deleteButton);

    savedTabsContainer.appendChild(item);
  });
}

searchInput.addEventListener("input", renderSavedTabs);

clearAllButton.addEventListener("click", async () => {
  if (savedTabs.length === 0) return;

  const confirmed = confirm(
    "Are you sure you want to delete all saved websites?"
  );

  if (!confirmed) return;

  savedTabs = [];

  await chrome.storage.local.set({ savedTabs });

  renderSavedTabs();
});

loadSavedTabs();
updateTabCount();
