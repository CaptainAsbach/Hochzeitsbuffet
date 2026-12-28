// Hochzeitsbuffet – Firebase Live-Liste, Mengenfortschritt und Excel-Export.
// Anonyme Firebase-Anmeldung: Gäste müssen kein Konto erstellen.
// Bitte passende Firestore-Sicherheitsregeln veröffentlichen (siehe Anleitung im Chat).

const firebaseConfig = {
  apiKey: "AIzaSyCa5rrBuXFE33_iAkIxwiZDzOV6fgwxP9w",
  authDomain: "hochzeitsbuffet-4d665.firebaseapp.com",
  projectId: "hochzeitsbuffet-4d665",
  storageBucket: "hochzeitsbuffet-4d665.firebasestorage.app",
  messagingSenderId: "609856948907",
  appId: "1:609856948907:web:321cc9c4206c4155d585ee"
};

const TARGETS = { "Herzhaft": 30, "Süß": 20, "Salat": 15, "Nachtisch": 12 };
const SECTION_CATEGORIES = {
  snacks: ["Herzhaft", "Süß"],
  sides: ["Salat", "Nachtisch"]
};

let activeSection = "snacks";
let signedInUser = null;
let allEntries = [];
let unsubscribe = null;

const entriesEl = document.getElementById("entries");
const searchEl = document.getElementById("search");
const connectionEl = document.getElementById("connection");
const connectionText = document.getElementById("connectionText");
const dialog = document.getElementById("entryDialog");
const form = document.getElementById("entryForm");
const categoryEl = document.getElementById("category");
const saveButton = document.getElementById("saveEntry");

function setConnection(message, state) {
  connectionText.textContent = message;
  connectionEl.dataset.state = state || "loading";
}
function categoriesForSection() { return SECTION_CATEGORIES[activeSection]; }
function quantity(entry) {
  const value = Number(entry.amount);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}
function totalFor(category) {
  return allEntries.filter(e => e.category === category).reduce((sum, e) => sum + quantity(e), 0);
}
function refreshCategories() {
  categoryEl.replaceChildren();
  categoriesForSection().forEach(name => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    categoryEl.append(option);
  });
  updateAmountLabel();
}
function updateAmountLabel() {
  const category = categoryEl.value;
  const unit = category === "Herzhaft" || category === "Süß" ? "Teile" : "Portionen";
  document.getElementById("amountLabel").firstChild.textContent = `Wie viele ${unit.toLowerCase()}?`;
}
function renderProgress() {
  const categories = categoriesForSection();
  const activeCategory = categories[0];
  const target = TARGETS[activeCategory];
  const total = totalFor(activeCategory);
  const remaining = Math.max(0, target - total);
  document.getElementById("progressTitle").textContent = activeCategory;
  document.getElementById("progressCount").textContent = `${total} / ${target} ${activeCategory === "Herzhaft" || activeCategory === "Süß" ? "Teile" : "Portionen"}`;
  document.getElementById("progressFill").style.width = `${Math.min(100, total / target * 100)}%`;
  document.getElementById("remainingText").textContent = remaining
    ? `Noch ${remaining} ${activeCategory === "Herzhaft" || activeCategory === "Süß" ? "Teile" : "Portionen"} benötigt`
    : `Ziel für ${activeCategory} erreicht – vielen Dank!`;

  const summary = document.getElementById("categorySummary");
  summary.replaceChildren();
  categories.forEach(category => {
    const amount = totalFor(category);
    const left = Math.max(0, TARGETS[category] - amount);
    const chip = document.createElement("div");
    chip.className = "summary-chip";
    const label = document.createElement("span");
    label.textContent = `${category} · ${amount}/${TARGETS[category]}`;
    const value = document.createElement("strong");
    value.textContent = left ? `noch ${left}` : "erreicht ✓";
    chip.append(label, value);
    summary.append(chip);
  });
}
function renderEntries() {
  const query = searchEl.value.trim().toLocaleLowerCase("de");
  const visible = allEntries
    .filter(entry => entry.section === activeSection)
    .filter(entry => !query || [entry.item, entry.category, entry.amount, entry.guestName]
      .filter(Boolean).join(" ").toLocaleLowerCase("de").includes(query))
    .sort((a,b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0));

  entriesEl.replaceChildren();
  if (!visible.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = query ? "Keine passenden Beiträge gefunden." : "Noch keine Beiträge eingetragen.";
    entriesEl.append(empty);
  } else {
    visible.forEach(entry => {
      const row = document.createElement("article");
      row.className = "entry";
      const details = document.createElement("div");
      const name = document.createElement("div");
      name.className = "entry-name";
      name.textContent = entry.item || "Ohne Bezeichnung";
      const meta = document.createElement("div");
      meta.className = "entry-meta";
      meta.textContent = entry.category || "";
      details.append(name, meta);

      const right = document.createElement("div");
      right.className = "entry-right";
      const amount = document.createElement("div");
      amount.className = "entry-amount";
      amount.textContent = `${quantity(entry)} ${entry.category === "Herzhaft" || entry.category === "Süß" ? "Teile" : "Portionen"}`;
      const owner = document.createElement("div");
      owner.className = "entry-owner";
      owner.textContent = entry.guestName || "Name fehlt";
      right.append(amount, owner);
      row.append(details, right);
      entriesEl.append(row);
    });
  }
  renderProgress();
}
function subscribeToEntries() {
  if (unsubscribe) unsubscribe();
  unsubscribe = firebase.firestore().collection("contributions")
    .orderBy("createdAt", "asc")
    .onSnapshot(snapshot => {
      allEntries = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setConnection("Live verbunden – Änderungen erscheinen automatisch.", "ok");
      renderEntries();
    }, error => {
      console.error("Firestore-Lesefehler:", error);
      setConnection("Die Liste konnte nicht geladen werden. Bitte Sicherheitsregeln prüfen.", "error");
    });
}

document.querySelectorAll(".tab").forEach(button => button.addEventListener("click", () => {
  activeSection = button.dataset.section;
  document.querySelectorAll(".tab").forEach(tab => tab.classList.toggle("active", tab === button));
  refreshCategories();
  renderEntries();
}));
searchEl.addEventListener("input", renderEntries);
categoryEl.addEventListener("change", updateAmountLabel);

document.getElementById("openForm").addEventListener("click", () => {
  if (!signedInUser) {
    alert("Die Verbindung wird noch hergestellt. Bitte kurz warten.");
    return;
  }
  form.reset();
  refreshCategories();
  dialog.showModal();
});
document.getElementById("closeForm").addEventListener("click", () => dialog.close());

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!signedInUser) return;
  const guestName = document.getElementById("guestName").value.trim();
  const item = document.getElementById("item").value.trim();
  const amount = Number(document.getElementById("amount").value);
  const category = categoryEl.value;
  if (!guestName || !item || !Number.isInteger(amount) || amount < 1 || amount > 500) {
    alert("Bitte Name, Beitrag und eine gültige Menge eintragen.");
    return;
  }

  saveButton.disabled = true;
  saveButton.textContent = "Wird gespeichert …";
  try {
    await firebase.firestore().collection("contributions").add({
      guestName, item, amount, category, section: activeSection,
      ownerUid: signedInUser.uid,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    dialog.close();
    form.reset();
    refreshCategories();
  } catch (error) {
    console.error("Speicherfehler:", error);
    alert("Der Beitrag konnte nicht gespeichert werden. Bitte Firestore-Regeln prüfen und erneut versuchen.");
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = "Beitrag eintragen";
  }
});

function exportExcel() {
  if (!window.XLSX) {
    alert("Der Excel-Export konnte nicht geladen werden. Bitte Internetverbindung prüfen.");
    return;
  }
  const rowsFor = section => allEntries
    .filter(entry => entry.section === section)
    .map(entry => ({
      "Kategorie": entry.category || "",
      "Beitrag": entry.item || "",
      "Menge": quantity(entry),
      "Name": entry.guestName || ""
    }));

  const workbook = XLSX.utils.book_new();
  const overview = [
    ["Mitbringbuffet – Übersicht"],
    ["Kategorie", "Ziel", "Eingetragen", "Noch benötigt"],
    ...Object.entries(TARGETS).map(([category, target]) => {
      const total = totalFor(category);
      return [category, target, total, Math.max(0, target - total)];
    })
  ];
  const overviewSheet = XLSX.utils.aoa_to_sheet(overview);
  overviewSheet["!cols"] = [{wch:22},{wch:12},{wch:15},{wch:17}];
  XLSX.utils.book_append_sheet(workbook, overviewSheet, "Übersicht");

  const snacksSheet = XLSX.utils.json_to_sheet(rowsFor("snacks"), {header:["Kategorie","Beitrag","Menge","Name"]});
  snacksSheet["!cols"] = [{wch:18},{wch:38},{wch:12},{wch:24}];
  XLSX.utils.book_append_sheet(workbook, snacksSheet, "Häppchen");

  const sidesSheet = XLSX.utils.json_to_sheet(rowsFor("sides"), {header:["Kategorie","Beitrag","Menge","Name"]});
  sidesSheet["!cols"] = [{wch:18},{wch:38},{wch:12},{wch:24}];
  XLSX.utils.book_append_sheet(workbook, sidesSheet, "Salate & Nachtisch");

  XLSX.writeFile(workbook, "Mitbringbuffet.xlsx");
}
document.getElementById("exportExcel").addEventListener("click", exportExcel);

async function startApp() {
  try {
    firebase.initializeApp(firebaseConfig);
    const credential = await firebase.auth().signInAnonymously();
    signedInUser = credential.user;
    setConnection("Verbunden – gemeinsame Liste wird geladen …", "loading");
    subscribeToEntries();
  } catch (error) {
    console.error("Firebase-Anmeldung fehlgeschlagen:", error);
    setConnection("Verbindung fehlgeschlagen. Firebase Authentication prüfen.", "error");
    entriesEl.innerHTML = '<p class="empty">Die Buffetliste ist momentan nicht erreichbar.</p>';
  }
}

refreshCategories();
renderProgress();
startApp();
