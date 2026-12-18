import { creerDossier, calculer } from "./calculs.mjs";
import { analyserHTML, analyserTexte } from "./annonce.mjs";

const key = "immoclair-dossier-v1";
const propertyKeys = ["url", "titre", "ville", "surface", "prix"];
const sections = [
  ["Acquisition", [["negociation", "Négociation (%)"], ["frais", "Frais d’acquisition (%)"], ["travaux", "Travaux et ameublement (€)"]]],
  ["Location", [["chambres", "Nombre de chambres"], ["loyer", "Loyer mensuel par chambre (€)"], ["vacance", "Vacance locative (%)"]]],
  ["Financement", [["apport", "Apport (€)"], ["duree", "Durée du prêt (années)"], ["taux", "Taux annuel du prêt (%)"], ["assurance", "Assurance annuelle sur capital initial (%)"]]],
  ["Charges annuelles non récupérables", [["taxe", "Taxe foncière (€)"], ["copro", "Copropriété (€)"], ["autres", "Autres charges et entretien (€)"]]]
];
const scenarioKeys = sections.flatMap(([, fields]) => fields.map(([field]) => field));
const errorBox = document.querySelector("#storage-error");
let saveAllowed = true;
let dossier = creerDossier();
let activeScenario = 0;
let preview = null;

function showStorageError(message) {
  errorBox.hidden = false;
  errorBox.textContent = message;
}

function validateSaved(data) {
  return data && typeof data === "object" &&
    propertyKeys.every(field => typeof data[field] === "string") &&
    Array.isArray(data.scenarios) && data.scenarios.length === 3 &&
    data.scenarios.every(s => s && typeof s.nom === "string" && scenarioKeys.every(field => typeof s[field] === "string"));
}

try {
  const stored = localStorage.getItem(key);
  if (stored !== null) {
    const saved = JSON.parse(stored);
    if (!validateSaved(saved)) throw new Error("format de données inconnu");
    dossier = saved;
  }
} catch (error) {
  saveAllowed = false;
  showStorageError(`Impossible de charger les données locales (${error.message}). Les données existantes sont conservées et les modifications ne seront pas enregistrées.`);
}

function save() {
  if (!saveAllowed) return;
  try {
    localStorage.setItem(key, JSON.stringify(dossier));
    errorBox.hidden = true;
    errorBox.textContent = "";
  } catch (error) {
    showStorageError(`Enregistrement impossible (${error.message}). Vos dernières modifications ne sont pas sauvegardées.`);
  }
}

for (const field of propertyKeys) {
  const input = document.getElementById(field);
  input.value = dossier[field];
  input.addEventListener("input", () => {
    dossier[field] = input.value;
    save();
    if (field === "prix") renderResults();
  });
}

function renderFields() {
  const container = document.getElementById("scenario-fields");
  container.replaceChildren();
  for (const [title, fields] of sections) {
    const fieldset = document.createElement("fieldset");
    const legend = document.createElement("legend");
    legend.textContent = title;
    const grid = document.createElement("div");
    grid.className = "field-grid";
    for (const [field, text] of fields) {
      const label = document.createElement("label");
      label.textContent = text;
      const input = document.createElement("input");
      input.type = "text";
      input.inputMode = ["chambres", "duree"].includes(field) ? "numeric" : "decimal";
      input.value = dossier.scenarios[activeScenario][field];
      input.dataset.field = field;
      input.addEventListener("input", () => {
        dossier.scenarios[activeScenario][field] = input.value;
        save();
        renderResults();
      });
      label.append(input);
      grid.append(label);
    }
    fieldset.append(legend, grid);
    container.append(fieldset);
  }
}

for (const tab of document.querySelectorAll("[data-scenario]")) {
  tab.addEventListener("click", () => {
    activeScenario = Number(tab.dataset.scenario);
    for (const button of document.querySelectorAll("[data-scenario]")) {
      button.setAttribute("aria-pressed", String(button === tab));
    }
    renderFields();
  });
}

const money = value => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);
const percent = value => `${new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)} %`;
function element(tag, className, text) {
  const result = document.createElement(tag);
  if (className) result.className = className;
  if (text !== undefined) result.textContent = text;
  return result;
}
function metric(label, value) {
  const box = element("div", "metric");
  box.append(element("span", "", label), element("strong", "", value));
  return box;
}
function detail(list, label, value) {
  const row = element("div");
  row.append(element("dt", "", label), element("dd", "", value));
  list.append(row);
}

function renderResults() {
  const container = document.getElementById("results");
  const open = new Set([...container.querySelectorAll("details[open]")].map(item => item.dataset.scenario));
  container.replaceChildren();
  dossier.scenarios.forEach((scenario, index) => {
    const result = calculer(dossier, scenario);
    const article = element("article", "result-item");
    const header = element("div", "result-head");
    header.append(element("span", "result-name", scenario.nom), element("span", "badge", `${scenario.negociation || "0"} % négocié`));
    article.append(header);
    if (result.erreur) {
      article.append(element("p", "result-error", result.erreur));
    } else {
      const metrics = element("div", "metrics");
      metrics.append(metric("Rendement brut", percent(result.rendementBrut)),
        metric("Cash-flow mensuel avant impôts", money(result.cashflow)));
      const details = element("details", "result-details");
      details.dataset.scenario = String(index);
      details.open = open.has(String(index));
      details.append(element("summary", "", "Voir le détail et les projections"));
      const list = element("dl");
      detail(list, "Prix négocié", money(result.prixNegocie));
      detail(list, "Coût total", money(result.coutTotal));
      detail(list, "Montant emprunté", money(result.emprunt));
      detail(list, "Rendement net avant impôts", percent(result.rendementNet));
      detail(list, "Mensualité avec assurance", money(result.mensualite));
      for (const years of [1, 5, 10]) {
        detail(list, `Cash-flow cumulé à ${years} an${years > 1 ? "s" : ""}`, money(result.cumule(years)));
        detail(list, `Capital restant à ${years} an${years > 1 ? "s" : ""}`, money(result.capitalRestant(years)));
      }
      details.append(list);
      article.append(metrics, details);
    }
    container.append(article);
  });
}

function proposeImport(data, warning = "") {
  const labels = { titre: "Titre", ville: "Ville", surface: "Surface (m²)", prix: "Prix (€)" };
  const fields = Object.keys(labels).filter(field => data[field] !== null && data[field] !== undefined && data[field] !== "");
  const message = document.getElementById("import-message");
  if (!fields.length) {
    preview = null;
    document.getElementById("preview").hidden = true;
    message.textContent = warning || "Aucune donnée exploitable trouvée. Renseignez les champs manuellement.";
    return;
  }
  preview = Object.fromEntries(fields.map(field => [field, String(data[field])]));
  document.getElementById("preview-text").textContent =
    fields.map(field => `${labels[field]} : ${preview[field]}`).join("\n") +
    "\nCes champs remplaceront les valeurs existantes. Vérifiez-les avant d’appliquer.";
  message.textContent = warning;
  document.getElementById("preview").hidden = false;
}

document.getElementById("apply-import").addEventListener("click", () => {
  if (!preview) return;
  for (const [field, value] of Object.entries(preview)) {
    dossier[field] = value;
    document.getElementById(field).value = value;
  }
  preview = null;
  document.getElementById("preview").hidden = true;
  document.getElementById("import-message").textContent = "Données appliquées. Vérifiez et complétez les champs.";
  save();
  renderResults();
});
document.getElementById("cancel-import").addEventListener("click", () => {
  preview = null;
  document.getElementById("preview").hidden = true;
  document.getElementById("import-message").textContent = "Import annulé.";
});
document.getElementById("import-text").addEventListener("click", () => {
  const result = analyserTexte(document.getElementById("listing-text").value);
  const warning = result.prixAmbigu || result.surfaceAmbigue ?
    "Plusieurs prix ou surfaces détectés : les valeurs ambiguës ne sont pas importées. Saisissez-les manuellement." : "";
  proposeImport(result, warning);
});
document.getElementById("import-url").addEventListener("click", async event => {
  const message = document.getElementById("import-message");
  const address = dossier.url.trim();
  let url;
  try {
    url = new URL(address);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("protocole invalide");
  } catch {
    message.textContent = "Saisissez une adresse http ou https valide.";
    return;
  }
  const button = event.currentTarget;
  button.disabled = true;
  message.textContent = "Lecture de l’annonce…";
  document.getElementById("preview").hidden = true;
  preview = null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url.href, { mode: "cors", credentials: "omit", signal: controller.signal });
    if (!response.ok) throw new Error(`Le site a renvoyé une erreur HTTP ${response.status}.`);
    if (!/^(text\/html|application\/xhtml\+xml)(;|$)/i.test(response.headers.get("content-type") || "")) {
      throw new Error("La réponse du site n’est pas une page HTML.");
    }
    if (Number(response.headers.get("content-length")) > 5_000_000) throw new Error("La page est trop volumineuse.");
    const html = await response.text();
    if (html.length > 5_000_000) throw new Error("La page est trop volumineuse.");
    if (dossier.url.trim() !== address) throw new Error("Le lien a changé pendant la lecture. Relancez l’import.");
    proposeImport(analyserHTML(html));
  } catch (error) {
    message.textContent = error.name === "TypeError" ?
      "Lecture bloquée ou indisponible : ce site peut interdire l’accès depuis un navigateur. Collez le texte de l’annonce ou saisissez les données." :
      error.name === "AbortError" ? "La lecture a expiré. Essayez de coller le texte de l’annonce." : error.message;
  } finally {
    clearTimeout(timer);
    button.disabled = false;
  }
});

renderFields();
renderResults();

const offlineStatus = document.getElementById("offline-status");
if ("serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker.register("./service-worker.js").then(() => navigator.serviceWorker.ready).then(() => {
    offlineStatus.textContent = "Mode hors ligne prêt pour les calculs sur cet appareil.";
  }).catch(() => {
    offlineStatus.textContent = "Mode hors ligne indisponible. Une connexion peut être nécessaire.";
  });
} else {
  offlineStatus.textContent = "Mode hors ligne indisponible dans ce navigateur ou hors connexion sécurisée.";
}
