// Hochzeitsbuffet: Firebase-Anbindung mit unsichtbarer anonymer Anmeldung.
// Hinweis: Jeder Besucher mit Zugriff auf den Link kann Beiträge lesen und hinzufügen.

const firebaseConfig = {
  apiKey: "AIzaSyCa5rrBuXFE33_iAkIxwiZDzOV6fgwxP9w",
  authDomain: "hochzeitsbuffet-4d665.firebaseapp.com",
  projectId: "hochzeitsbuffet-4d665",
  storageBucket: "hochzeitsbuffet-4d665.firebasestorage.app",
  messagingSenderId: "609856948907",
  appId: "1:609856948907:web:321cc9c4206c4155d585ee"
};

const dbCollection = "contributions";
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

function categoriesForSection() {
  return activeSection === "snacks" ? ["Herzhaft", "Süß"] : ["Salat", "Nachtisch"];
}

function refreshCategories() {
  categoryEl.replaceChildren();
  categoriesForSection().forEach(name => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    categoryEl.append(option);
  });
}

function renderEntries() {
  const query = searchEl.value.trim().toLocaleLowerCase("de");
  const visible = allEntries
    .filter(entry => entry.section === activeSection)
    .filter(entry => !query || [entry.item, entry.category, entry.amount]
      .filter(Boolean).join(" ").toLocaleLowerCase("de").includes(query));

  entriesEl.replaceChildren();
  if (!visible.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = query ? "Keine passenden Beiträge gefunden." : "Noch keine Beiträge eingetragen.";
    entriesEl.append(empty);
    return;
  }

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

    const amount = document.createElement("div");
    amount.className = "entry-amount";
    amount.textContent = entry.amount || "";

    row.append(details, amount);
    entriesEl.append(row);
  });
}

function subscribeToEntries() {
  if (unsubscribe) unsubscribe();

  unsubscribe = firebase.firestore()
    .collection(dbCollection)
    .orderBy("createdAt", "asc")
    .onSnapshot(snapshot => {
      allEntries = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setConnection("Live verbunden – Änderungen erscheinen automatisch.", "ok");
      renderEntries();
    }, error => {
      console.error("Firestore konnte nicht gelesen werden:", error);
      setConnection("Die Liste konnte nicht geladen werden. Firebase-Regeln prüfen.", "error");
      entriesEl.innerHTML = '<p class="empty">Die gemeinsame Liste ist momentan nicht erreichbar.</p>';
    });
}

document.querySelectorAll(".tab").forEach(button => {
  button.addEventListener("click", () => {
    activeSection = button.dataset.section;
    document.querySelectorAll(".tab").forEach(tab => tab.classList.toggle("active", tab === button));
    refreshCategories();
    renderEntries();
  });
});

searchEl.addEventListener("input", renderEntries);

document.getElementById("openForm").addEventListener("click", () => {
  if (!signedInUser) {
    alert("Die Verbindung wird noch hergestellt. Bitte kurz warten.");
    return;
  }
  refreshCategories();
  form.reset();
  dialog.showModal();
});

document.getElementById("closeForm").addEventListener("click", () => dialog.close());

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!signedInUser) return;

  const item = document.getElementById("item").value.trim();
  const amount = document.getElementById("amount").value.trim();
  const category = categoryEl.value;
  if (!item) return;

  saveButton.disabled = true;
  saveButton.textContent = "Wird gespeichert …";

  try {
    await firebase.firestore().collection(dbCollection).add({
      item,
      amount,
      category,
      section: activeSection,
      ownerUid: signedInUser.uid,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    dialog.close();
    form.reset();
    refreshCategories();
  } catch (error) {
    console.error("Beitrag konnte nicht gespeichert werden:", error);
    alert("Der Beitrag konnte nicht gespeichert werden. Bitte erneut versuchen.");
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = "Beitrag eintragen";
  }
});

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
startApp();
