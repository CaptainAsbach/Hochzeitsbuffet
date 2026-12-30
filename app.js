// Firebase-Konfiguration des Projekts hochzeitsbuffet-4d665
const firebaseConfig = {
  apiKey: "AIzaSyCa5rrBuXFE33_iAkIxwiZDzOV6fgwxP9w",
  authDomain: "hochzeitsbuffet-4d665.firebaseapp.com",
  projectId: "hochzeitsbuffet-4d665",
  storageBucket: "hochzeitsbuffet-4d665.firebasestorage.app",
  messagingSenderId: "609856948907",
  appId: "1:609856948907:web:321cc9c4206c4155d585ee"
};

const TARGETS = { Herzhaft: 30, Süß: 20, Salat: 15, Nachtisch: 12 };
const CATEGORIES = {
  snacks: ["Herzhaft", "Süß"],
  sides: ["Salat", "Nachtisch"]
};

let currentSection = "snacks";
let currentUser = null;
let contributions = [];
let unsubscribeContributions = null;
let editingEntryId = null;
let editModeActive = false;

const $ = id => document.getElementById(id);
const contributionsRef = () => firebase.firestore().collection("contributions");

function setConnection(message, state = "loading") {
  $("connectionText").textContent = message;
  $("connection").dataset.state = state;
}

function categorySection(category) {
  return ["Herzhaft", "Süß"].includes(category) ? "snacks" : "sides";
}

function countForCategory(category) {
  // Jeder gespeicherte Beitrag zählt exakt als ein Stück.
  return contributions.filter(entry => entry.category === category).length;
}

function fillCategorySelect() {
  const select = $("category");
  select.replaceChildren();

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Bitte Kategorie auswählen";
  placeholder.disabled = true;
  placeholder.selected = true;
  placeholder.hidden = true;
  select.appendChild(placeholder);

  CATEGORIES[currentSection].forEach(category => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    select.appendChild(option);
  });
}

function renderProgress() {
  const container = $("progressCards");
  container.replaceChildren();

  CATEGORIES[currentSection].forEach(category => {
    const target = TARGETS[category];
    const current = countForCategory(category);
    const remaining = Math.max(0, target - current);

    const card = document.createElement("div");
    card.className = "progress-card";

    const top = document.createElement("div");
    top.className = "progress-card-top";

    const label = document.createElement("span");
    label.textContent = category;

    const count = document.createElement("strong");
    count.textContent = `${current} / ${target} Stück`;
    top.append(label, count);

    const track = document.createElement("div");
    track.className = "progress-track";

    const fill = document.createElement("div");
    fill.className = "progress-fill";
    fill.style.width = `${Math.min(100, current / target * 100)}%`;
    track.append(fill);

    const remainingText = document.createElement("p");
    remainingText.className = "remaining";
    remainingText.textContent = remaining
      ? `Noch ${remaining} Stück benötigt`
      : "Ziel erreicht – vielen Dank!";

    card.append(top, track, remainingText);
    container.append(card);
  });
}

function openEditDialog(entry) {
  if (!editModeActive) return;

  editingEntryId = entry.id;
  $("editGuestName").value = entry.guestName || "";
  $("editItem").value = entry.item || "";
  $("editCategory").value = entry.category || "Herzhaft";
  $("editDialog").showModal();
}

function renderEntries() {
  const query = $("search").value.trim().toLocaleLowerCase("de");
  const visibleEntries = contributions
    .filter(entry => entry.section === currentSection)
    .filter(entry => !query || [
      entry.item, entry.category, entry.guestName
    ].join(" ").toLocaleLowerCase("de").includes(query));

  const container = $("entries");
  container.replaceChildren();

  if (!visibleEntries.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = query
      ? "Keine passenden Beiträge gefunden."
      : "Noch keine Beiträge eingetragen.";
    container.append(empty);
  }

  visibleEntries.forEach(entry => {
    const row = document.createElement("article");
    row.className = "entry";

    const left = document.createElement("div");
    const item = document.createElement("div");
    item.className = "entry-name";
    item.textContent = entry.item || "Ohne Bezeichnung";

    const category = document.createElement("div");
    category.className = "entry-meta";
    category.textContent = entry.category || "";
    left.append(item, category);

    const right = document.createElement("div");
    right.className = "entry-right";

    const amount = document.createElement("div");
    amount.className = "entry-amount";
    amount.textContent = "1 Stück";

    const owner = document.createElement("div");
    owner.className = "entry-owner";
    owner.textContent = entry.guestName ? `von ${entry.guestName}` : "Name fehlt";
    right.append(amount, owner);

    row.append(left, right);

    if (editModeActive) {
      row.classList.add("entry-editable");
      row.title = "Klicken, um diese Buchung zu bearbeiten";
      row.addEventListener("click", () => openEditDialog(entry));
    }

    container.append(row);
  });

  renderProgress();
}

function subscribeToContributions() {
  if (unsubscribeContributions) unsubscribeContributions();

  unsubscribeContributions = contributionsRef()
    .orderBy("createdAt", "asc")
    .onSnapshot(snapshot => {
      contributions = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setConnection("Live verbunden", "ok");
      renderEntries();
    }, error => {
      console.error("Firestore lesen:", error);
      setConnection(`Verbindungsfehler: ${error.code || error.message}`, "error");
    });
}

document.querySelectorAll(".tab").forEach(button => {
  button.addEventListener("click", () => {
    currentSection = button.dataset.section;
    document.querySelectorAll(".tab").forEach(tab => {
      tab.classList.toggle("active", tab === button);
    });
    fillCategorySelect();
    renderEntries();
  });
});

$("search").addEventListener("input", renderEntries);

$("editModeToggle").addEventListener("click", () => {
  editModeActive = !editModeActive;
  $("editModeToggle").classList.toggle("active", editModeActive);
  $("editModeToggle").setAttribute("aria-pressed", String(editModeActive));
  $("editModeLabel").textContent = editModeActive
    ? "Bearbeitungsmodus beenden"
    : "Bearbeitungsmodus";
  renderEntries();
});

$("openForm").addEventListener("click", () => {
  if (!currentUser) {
    alert("Die Verbindung wird noch hergestellt. Bitte kurz warten.");
    return;
  }
  $("entryForm").reset();
  fillCategorySelect();
  $("entryDialog").showModal();
});

$("closeForm").addEventListener("click", () => $("entryDialog").close());

$("entryForm").addEventListener("submit", async event => {
  event.preventDefault();

  const guestName = $("guestName").value.trim();
  const item = $("item").value.trim();
  const category = $("category").value;

  if (!currentUser || !guestName || !item) {
    alert("Bitte Name und Beitrag eintragen.");
    return;
  }

  const button = $("saveEntry");
  button.disabled = true;
  button.textContent = "Wird gespeichert …";

  try {
    await contributionsRef().add({
      guestName,
      item,
      amount: 1,
      category,
      section: categorySection(category),
      ownerUid: currentUser.uid,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    $("entryDialog").close();
    $("entryForm").reset();
    fillCategorySelect();
  } catch (error) {
    console.error("Firestore speichern:", error);
    alert(`Speichern fehlgeschlagen (${error.code || "Fehler"}): ${error.message || "Bitte Firestore-Regeln prüfen."}`);
  } finally {
    button.disabled = false;
    button.textContent = "Beitrag eintragen";
  }
});

$("closeEdit").addEventListener("click", () => $("editDialog").close());

$("editForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (!editingEntryId) return;

  const guestName = $("editGuestName").value.trim();
  const item = $("editItem").value.trim();
  const category = $("editCategory").value;

  if (!guestName || !item) {
    alert("Bitte Name und Beitrag eintragen.");
    return;
  }

  const button = $("updateEntry");
  button.disabled = true;
  button.textContent = "Wird gespeichert …";

  try {
    await contributionsRef().doc(editingEntryId).update({
      guestName,
      item,
      category,
      section: categorySection(category)
    });
    $("editDialog").close();
    editingEntryId = null;
  } catch (error) {
    console.error("Firestore aktualisieren:", error);
    alert(`Ändern fehlgeschlagen (${error.code || "Fehler"}): ${error.message || "Bitte Firestore-Regeln prüfen."}`);
  } finally {
    button.disabled = false;
    button.textContent = "Änderungen speichern";
  }
});

$("deleteEntry").addEventListener("click", async () => {
  if (!editingEntryId) return;
  if (!confirm("Möchtest du diese Buchung wirklich endgültig löschen?")) return;

  const button = $("deleteEntry");
  button.disabled = true;
  button.textContent = "Wird gelöscht …";

  try {
    await contributionsRef().doc(editingEntryId).delete();
    $("editDialog").close();
    editingEntryId = null;
  } catch (error) {
    console.error("Firestore löschen:", error);
    alert(`Löschen fehlgeschlagen (${error.code || "Fehler"}): ${error.message || "Bitte Firestore-Regeln prüfen."}`);
  } finally {
    button.disabled = false;
    button.textContent = "Buchung löschen";
  }
});

function exportExcel() {
  if (!window.XLSX) {
    alert("Die Excel-Bibliothek konnte nicht geladen werden. Bitte Internetverbindung prüfen.");
    return;
  }

  const workbook = XLSX.utils.book_new();
  const summaryRows = [
    ["Mitbringbuffet – Übersicht"],
    ["Kategorie", "Ziel", "Eingetragen", "Noch benötigt"],
    ...Object.entries(TARGETS).map(([category, target]) => {
      const current = countForCategory(category);
      return [category, target, current, Math.max(0, target - current)];
    })
  ];

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
  summarySheet["!cols"] = [
    { wch: 22 }, { wch: 12 }, { wch: 15 }, { wch: 17 }
  ];
  XLSX.utils.book_append_sheet(workbook, summarySheet, "Übersicht");

  [
    ["snacks", "Häppchen Sektempfang"],
    ["sides", "Salate & Nachtisch"]
  ].forEach(([section, sheetName]) => {
    const rows = contributions
      .filter(entry => entry.section === section)
      .map(entry => ({
        Kategorie: entry.category || "",
        Beitrag: entry.item || "",
        Menge: 1,
        Name: entry.guestName || ""
      }));

    const sheet = XLSX.utils.json_to_sheet(rows, {
      header: ["Kategorie", "Beitrag", "Menge", "Name"]
    });
    sheet["!cols"] = [
      { wch: 18 }, { wch: 38 }, { wch: 12 }, { wch: 26 }
    ];
    XLSX.utils.book_append_sheet(workbook, sheet, sheetName);
  });

  XLSX.writeFile(workbook, "Mitbringbuffet.xlsx");
}

$("exportExcel").addEventListener("click", exportExcel);

async function startApp() {
  try {
    firebase.initializeApp(firebaseConfig);
    const credential = await firebase.auth().signInAnonymously();
    currentUser = credential.user;
    setConnection("Verbunden – gemeinsame Liste wird geladen …");
    subscribeToContributions();
  } catch (error) {
    console.error("Firebase Anmeldung:", error);
    setConnection(`Anmeldung fehlgeschlagen: ${error.code || error.message}`, "error");
  }
}

fillCategorySelect();
renderProgress();
startApp();
