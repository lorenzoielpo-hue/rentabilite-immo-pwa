import { creerDossier, creerDossierVide, migrerDossier, calculer, calculerAvance, calculerObjectif, tauxIndicatif } from "./calculs.mjs";
import { analyserHTML, analyserTexte } from "./annonce.mjs";
import { lireProjets, enregistrerProjet } from "./projets.mjs";

const key = "immoclair-dossier-v1";
const projectsKey = "immoclair-projets-v1";
const currentProjectOption = " ";
const propertyKeys = ["url", "titre", "ville", "surface", "prix"];
const sections = [
  ["Acquisition", [["negociation", "Négociation (%)"], ["frais", "Frais d’acquisition (%)"], ["agenceTaux", "Frais d’agence (% du net vendeur)"], ["travaux", "Travaux et ameublement (€)"]]],
  ["Location", [["chambres", "Nombre de chambres"], ["loyer", "Loyer mensuel par chambre (€)"], ["vacance", "Vacance locative (%)"]]],
  ["Financement", [["apport", "Apport (€)"], ["duree", "Durée du prêt (années)"], ["taux", "Taux annuel du prêt (%)"], ["assurance", "Assurance annuelle sur capital initial (%)"]]],
  ["Charges annuelles non récupérables", [["taxe", "Taxe foncière (€)"], ["copro", "Copropriété (€)"], ["autres", "Autres charges et entretien (€)"]]]
];
const scenarioKeys = sections.flatMap(([, fields]) => fields.map(([field]) => field));
const advancedKeys = ["typeBien", "pno", "comptable", "partTerrain", "dureeAmortissement", "travauxAmortissables", "dureeTravaux", "tauxReduit"];
const sliderConfig = {
  negociation: { max: 99.9, step: 0.1, fixed: true },
  frais: { max: 20, step: 0.1, limit: 100 },
  agenceTaux: { max: 20, step: 0.1, limit: 100 },
  travaux: { max: 100000, step: 1000, limit: 1e12 },
  chambres: { max: 10, step: 1, limit: 100 },
  loyer: { max: 5000, step: 50, limit: 1e12 },
  vacance: { max: 100, step: 1, fixed: true },
  apport: { max: 200000, step: 1000, limit: 1e12 },
  duree: { max: 50, step: 1, fixed: true },
  taux: { max: 15, step: 0.1, limit: 100 },
  assurance: { max: 5, step: 0.1, limit: 100 }
};
const errorBox = document.querySelector("#storage-error");
let saveAllowed = true;
let dossier = creerDossier();
let activeScenario = 0;
let preview = null;
let importController = null;
let selectedProject = "";
let projectBaseline = JSON.stringify(creerDossier());

function showStorageError(message) {
  errorBox.hidden = false;
  errorBox.textContent = message;
}

function validateSaved(data) {
  return data && typeof data === "object" &&
    propertyKeys.every(field => typeof data[field] === "string") &&
    (data.prixNetConfirme === undefined || typeof data.prixNetConfirme === "boolean") &&
    Array.isArray(data.scenarios) && data.scenarios.length === 3 &&
    data.scenarios.every(s => s && typeof s.nom === "string" && scenarioKeys.every(field =>
      typeof s[field] === "string" || (field === "agenceTaux" && s[field] === undefined)) &&
      (s.agence === undefined || typeof s.agence === "string") &&
      advancedKeys.every(field => s[field] === undefined || typeof s[field] === "string") &&
      (s.typeBien === undefined || ["ancien", "neuf"].includes(s.typeBien)) &&
      (s.tauxReduit === undefined || ["oui", "non"].includes(s.tauxReduit)) &&
      (s.rendementCible === undefined || typeof s.rendementCible === "string") &&
      (s.typeCible === undefined || ["brut", "net"].includes(s.typeCible)));
}

try {
  const stored = localStorage.getItem(key);
  if (stored !== null) {
    const saved = JSON.parse(stored);
    if (!validateSaved(saved)) throw new Error("format de données inconnu");
    dossier = migrerDossier(saved);
  }
} catch (error) {
  saveAllowed = false;
  showStorageError(`Impossible de charger les données locales (${error.message}). Les données existantes sont conservées et les modifications ne seront pas enregistrées.`);
}

function save() {
  if (!saveAllowed) return;
  try {
    localStorage.setItem(key, JSON.stringify(dossier));
    if (selectedProject === "") {
      selectedProject = currentProjectOption;
      document.getElementById("saved-projects").value = selectedProject;
    }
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
    if (field === "prix") {
      updateSlider(document.getElementById("prix-slider"), input.value, { max: 1000000, step: 1000, limit: 1e12 });
      renderResults();
      renderTarget();
    }
  });
}

function updatePriceConfirmation() {
  document.getElementById("legacy-price-label").hidden = dossier.prixNetConfirme;
}
updatePriceConfirmation();
document.getElementById("legacy-price-confirm").addEventListener("change", event => {
  dossier.prixNetConfirme = event.currentTarget.checked;
  updatePriceConfirmation();
  save();
  renderResults();
  renderTarget();
});

function updateSlider(slider, text, config) {
  const parsed = Number(String(text).trim().replace(",", "."));
  const value = Number.isFinite(parsed) ? parsed : 0;
  const max = config.fixed ? config.max : Math.min(config.limit, Math.max(config.max, Math.ceil(value / config.step) * config.step));
  slider.min = String(config.min ?? 0);
  slider.max = String(max);
  slider.step = String(config.step);
  slider.value = String(Math.max(config.min ?? 0, Math.min(max, value)));
}

const priceSlider = document.getElementById("prix-slider");
const priceConfig = { max: 1000000, step: 1000, limit: 1e12 };
updateSlider(priceSlider, dossier.prix, priceConfig);
priceSlider.addEventListener("input", () => {
  document.getElementById("prix").value = priceSlider.value;
  document.getElementById("prix").dispatchEvent(new Event("input", { bubbles: true }));
});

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
      const config = sliderConfig[field];
      let slider;
      if (config) {
        slider = document.createElement("input");
        slider.type = "range";
        slider.dataset.slider = field;
        slider.setAttribute("aria-label", `Ajuster : ${text}`);
        updateSlider(slider, input.value, config);
        slider.addEventListener("input", () => {
          input.value = slider.value;
          input.dispatchEvent(new Event("input", { bubbles: true }));
        });
      }
      input.addEventListener("input", () => {
        dossier.scenarios[activeScenario][field] = input.value;
        if (field === "duree") {
          const taux = tauxIndicatif(input.value);
          if (taux !== null) {
            dossier.scenarios[activeScenario].taux = taux;
            const rateInput = container.querySelector('[data-field="taux"]');
            if (rateInput) {
              rateInput.value = taux;
              updateSlider(container.querySelector('[data-slider="taux"]'), taux, sliderConfig.taux);
            }
          }
        }
        if (slider) updateSlider(slider, input.value, config);
        save();
        renderResults();
        renderTarget();
      });
      label.append(input);
      if (slider) label.append(slider);
      grid.append(label);
    }
    if (title === "Acquisition") {
      const help = document.createElement("p");
      help.className = "help wide";
      help.textContent = "Les frais d’agence sont calculés sur le prix net vendeur après négociation et ajoutés au coût. Vérifiez la base des frais d’acquisition avec votre notaire.";
      grid.append(help);
      const oldFee = dossier.scenarios[activeScenario].agence;
      if (oldFee !== undefined && !/^0+(?:[.,]0+)?$/.test(oldFee.trim())) {
        const warning = document.createElement("p");
        warning.className = "target-warning wide";
        warning.textContent = `Ancien montant fixe saisi : ${oldFee} €. Vérifiez le prix net vendeur et saisissez le taux d’agence correspondant : il n’est pas converti automatiquement.`;
        grid.append(warning);
      }
    }
    fieldset.append(legend, grid);
    container.append(fieldset);
  }
  const scenario = dossier.scenarios[activeScenario];
  document.getElementById("type-bien").value = scenario.typeBien;
  for (const input of document.querySelectorAll("[data-advanced]")) input.value = scenario[input.dataset.advanced];
  document.getElementById("target-value").value = scenario.rendementCible;
  document.getElementById("target-type").value = scenario.typeCible;
  updateSlider(document.getElementById("target-slider"), scenario.rendementCible, { max: 20, step: 0.1, limit: 100 });
  renderTarget();
}

document.getElementById("type-bien").addEventListener("change", event => {
  const scenario = dossier.scenarios[activeScenario];
  scenario.typeBien = event.currentTarget.value;
  scenario.frais = scenario.typeBien === "neuf" ? "2.5" : "8";
  save();
  renderFields();
  renderResults();
});

for (const input of document.querySelectorAll("[data-advanced]")) {
  input.addEventListener(input.tagName === "SELECT" ? "change" : "input", () => {
    dossier.scenarios[activeScenario][input.dataset.advanced] = input.value;
    save();
    renderResults();
  });
}

for (const button of document.querySelectorAll("[data-mode]")) {
  button.addEventListener("click", () => {
    const advanced = button.dataset.mode === "avancee";
    for (const tab of document.querySelectorAll("[data-mode]")) tab.setAttribute("aria-pressed", String(tab === button));
    document.getElementById("advanced-fields").hidden = !advanced;
    document.getElementById("advanced-results-card").hidden = !advanced;
    document.querySelector(".results-card:not(#advanced-results-card)").hidden = advanced;
  });
}

for (const tab of document.querySelectorAll("[data-scenario]")) {
  tab.addEventListener("click", () => {
    activeScenario = Number(tab.dataset.scenario);
    document.getElementById("copy-status").textContent = "";
    for (const button of document.querySelectorAll("[data-scenario]")) {
      button.setAttribute("aria-pressed", String(button === tab));
    }
    renderFields();
  });
}

document.getElementById("copy-scenario").addEventListener("click", () => {
  const source = dossier.scenarios[activeScenario];
  const others = dossier.scenarios.filter((_, index) => index !== activeScenario);
  if (!window.confirm(`Remplacer toutes les hypothèses et l’objectif de ${others.map(s => s.nom).join(" et ")} par ceux de ${source.nom} ? Cette action ne peut pas être annulée.`)) {
    return;
  }
  for (const destination of others) {
    for (const field of [...scenarioKeys, ...advancedKeys, "rendementCible", "typeCible"]) destination[field] = source[field];
    if (source.agence === undefined) delete destination.agence;
    else destination.agence = source.agence;
  }
  save();
  renderResults();
  document.getElementById("copy-status").textContent = `Hypothèses de ${source.nom} copiées dans ${others.map(s => s.nom).join(" et ")}. Vous pouvez maintenant les modifier séparément.`;
});

function replaceCurrentProject(nouveauDossier) {
  localStorage.setItem(key, JSON.stringify(nouveauDossier));
  if (importController) {
    const controller = importController;
    importController = null;
    controller.abort();
  }
  saveAllowed = true;
  errorBox.hidden = true;
  errorBox.textContent = "";
  dossier = nouveauDossier;
  activeScenario = 0;
  preview = null;
  for (const field of propertyKeys) document.getElementById(field).value = dossier[field];
  document.getElementById("listing-text").value = "";
  document.getElementById("preview").hidden = true;
  document.getElementById("preview-text").textContent = "";
  document.getElementById("confirm-net").checked = false;
  document.getElementById("confirm-net-label").hidden = true;
  document.getElementById("legacy-price-confirm").checked = dossier.prixNetConfirme;
  document.getElementById("import-message").textContent = "";
  document.getElementById("copy-status").textContent = "";
  document.getElementById("import-url").disabled = false;
  for (const tab of document.querySelectorAll(".tabs [data-scenario]")) {
    tab.setAttribute("aria-pressed", String(tab.dataset.scenario === "0"));
  }
  updatePriceConfirmation();
  updateSlider(priceSlider, dossier.prix, priceConfig);
  renderFields();
  renderResults();
}

document.getElementById("reset-project").addEventListener("click", () => {
  if (!window.confirm("Réinitialiser le bien et les trois scénarios ? Le bien sera effacé et les hypothèses initiales rétablies. Les sauvegardes nommées seront conservées. Cette action est irréversible.")) return;
  try {
    replaceCurrentProject(creerDossierVide());
  } catch (error) {
    showStorageError(`Réinitialisation impossible : ${error.message}. Le projet existant a été conservé.`);
    return;
  }
  document.getElementById("project-name").value = "";
  document.getElementById("saved-projects").value = "";
  document.getElementById("delete-project").disabled = true;
  selectedProject = "";
  projectBaseline = JSON.stringify(dossier);
  projectsMessage("");
  document.getElementById("reset-status").textContent = "Projet réinitialisé avec les hypothèses indicatives. Renseignez le prix et adaptez les valeurs à votre projet.";
});

function projectsMessage(message, isError = false) {
  const status = document.getElementById("projects-status");
  status.textContent = message;
  status.classList.toggle("error-text", isError);
}

function readProjects() {
  return lireProjets(localStorage, projectsKey, validateSaved);
}

function renderProjects(projects, selected = "") {
  const select = document.getElementById("saved-projects");
  const current = new Option("Projet actuel", currentProjectOption);
  current.hidden = true;
  select.replaceChildren(new Option("Nouveau projet", ""), current);
  for (const project of projects) {
    const date = new Date(project.date).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
    select.add(new Option(`${project.nom} — ${date}`, project.nom));
  }
  select.value = selected === currentProjectOption || projects.some(project => project.nom === selected) ? selected : "";
  document.getElementById("delete-project").disabled = !select.value || select.value === currentProjectOption;
}

try {
  if (JSON.stringify(dossier) !== projectBaseline) selectedProject = currentProjectOption;
  renderProjects(readProjects(), selectedProject);
} catch (error) {
  projectsMessage(`Impossible de lire les sauvegardes (${error.message}). Elles sont conservées et ne seront pas modifiées.`, true);
}

document.getElementById("saved-projects").addEventListener("change", event => {
  const select = event.currentTarget;
  const nom = select.value;
  if (nom === currentProjectOption) return;
  try {
    let nouveauDossier;
    if (nom) {
      const project = readProjects().find(item => item.nom === nom);
      if (!project) throw new Error("projet introuvable");
      nouveauDossier = migrerDossier(JSON.parse(JSON.stringify(project.dossier)));
    } else {
      nouveauDossier = creerDossierVide();
    }
    if (JSON.stringify(dossier) !== projectBaseline &&
      !window.confirm("Les modifications du projet actuel ne sont pas sauvegardées dans un projet nommé. Changer de projet et les remplacer ?")) {
      select.value = selectedProject;
      return;
    }
    replaceCurrentProject(nouveauDossier);
    selectedProject = nom;
    projectBaseline = JSON.stringify(dossier);
    document.getElementById("project-name").value = nom;
    document.getElementById("delete-project").disabled = !nom;
    document.getElementById("reset-status").textContent = "";
    projectsMessage(nom ? `Projet « ${nom} » chargé. Sauvegardez-le à nouveau pour conserver vos modifications.` :
      "Nouveau projet créé avec les hypothèses indicatives.");
  } catch (error) {
    select.value = selectedProject;
    projectsMessage(`Changement de projet impossible (${error.message}). Le projet actuel est conservé.`, true);
  }
});

document.getElementById("save-project").addEventListener("click", () => {
  const nom = document.getElementById("project-name").value.trim();
  if (!nom) {
    projectsMessage("Saisissez un nom pour cette sauvegarde.", true);
    return;
  }
  if (!saveAllowed) {
    projectsMessage("Le projet actuel n’a pas pu être chargé ; sa sauvegarde est impossible.", true);
    return;
  }
  try {
    const projects = readProjects();
    const index = projects.findIndex(project => project.nom === nom);
    if (index !== -1 && !window.confirm(`Remplacer la sauvegarde « ${nom} » par le projet actuel ? Cette action est irréversible.`)) return;
    const updated = enregistrerProjet(projects, nom, dossier, new Date().toISOString());
    localStorage.setItem(projectsKey, JSON.stringify(updated));
    renderProjects(updated, nom);
    selectedProject = nom;
    projectBaseline = JSON.stringify(dossier);
    projectsMessage(`Projet « ${nom} » sauvegardé sur cet appareil.`);
  } catch (error) {
    projectsMessage(`Sauvegarde impossible (${error.message}). Les sauvegardes existantes sont conservées.`, true);
  }
});

document.getElementById("delete-project").addEventListener("click", () => {
  const nom = document.getElementById("saved-projects").value;
  if (!nom) return;
  try {
    const projects = readProjects();
    if (!projects.some(project => project.nom === nom)) throw new Error("projet introuvable");
    if (!window.confirm(`Supprimer la sauvegarde « ${nom} » ? Le projet actuellement affiché ne sera pas modifié.`)) return;
    const remaining = projects.filter(project => project.nom !== nom);
    localStorage.setItem(projectsKey, JSON.stringify(remaining));
    selectedProject = JSON.stringify(dossier) === JSON.stringify(creerDossier()) ? "" : currentProjectOption;
    renderProjects(remaining, selectedProject);
    projectBaseline = JSON.stringify(creerDossier());
    projectsMessage(`Sauvegarde « ${nom} » supprimée.`);
  } catch (error) {
    projectsMessage(`Suppression impossible (${error.message}). Les sauvegardes existantes sont conservées.`, true);
  }
});

const money = value => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);
const percent = value => `${new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)} %`;
const percentPrecise = value => `${new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 8 }).format(value)} %`;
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
    const result = dossier.prixNetConfirme ? calculer(dossier, scenario) :
      { erreur: "Vérifiez et confirmez le prix net vendeur dans la rubrique Le bien." };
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
      detail(list, "Prix net vendeur négocié", money(result.prixNegocie));
      detail(list, "Frais d’agence", money(result.fraisAgence));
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
  renderAdvancedResults();
}

function renderAdvancedResults() {
  const container = document.getElementById("advanced-results");
  const open = new Set([...container.querySelectorAll("details[open]")].map(item => item.dataset.scenario));
  container.replaceChildren();
  dossier.scenarios.forEach((scenario, index) => {
    const result = dossier.prixNetConfirme ? calculerAvance(dossier, scenario) :
      { erreur: "Vérifiez et confirmez le prix net vendeur dans la rubrique Le bien." };
    const article = element("article", "result-item");
    article.append(element("div", "result-name", scenario.nom));
    if (result.erreur) {
      article.append(element("p", "result-error", result.erreur));
    } else {
      const metrics = element("div", "metrics");
      metrics.append(metric("Cash-flow mensuel après IS", money(result.cashflow)), metric("IS estimé annuel", money(result.impot)));
      const details = element("details", "result-details");
      details.dataset.scenario = String(index);
      details.open = open.has(String(index));
      details.append(element("summary", "", "Voir le détail annuel"));
      const list = element("dl");
      detail(list, "Loyers après vacance", money(result.loyers));
      detail(list, "Charges dont PNO et comptable", money(result.charges));
      detail(list, "Intérêts du prêt", money(result.interets));
      detail(list, "Assurance emprunteur", money(result.assuranceEmprunt));
      detail(list, "Amortissement estimé", money(result.amortissement));
      detail(list, "Résultat fiscal estimé", money(result.resultatFiscal));
      detail(list, "IS estimé", money(result.impot));
      details.append(list);
      article.append(metrics, details);
    }
    container.append(article);
  });
}

function renderTarget() {
  const scenario = dossier.scenarios[activeScenario];
  const result = dossier.prixNetConfirme ? calculerObjectif(dossier, scenario) :
    { erreur: "Vérifiez et confirmez le prix net vendeur dans la rubrique Le bien." };
  const output = document.getElementById("target-result");
  const button = document.getElementById("apply-target");
  const message = document.getElementById("negotiation-message");
  output.replaceChildren();
  button.hidden = true;
  message.hidden = true;
  if (result.erreur) {
    output.append(element("p", "target-warning", result.erreur));
    return;
  }
  const list = element("dl", "target-details");
  detail(list, "Prix net vendeur maximum théorique", money(Math.floor(result.prixMaximum)));
  detail(list, "Prix net vendeur à viser", money(result.prixOffre));
  detail(list, "Négociation à appliquer", percentPrecise(result.tauxNegociation));
  output.append(list);
  output.append(element("p", "help", result.cibleDejaAtteinte ?
    "L’objectif est déjà atteint au prix net vendeur saisi avec ces hypothèses." :
    "Prix calculé à partir de vos hypothèses, sans garantie d’acceptation par le vendeur."));
  if (result.apportTropEleve) {
    output.append(element("p", "target-warning", "L’apport dépasse le coût total à ce prix. Réduisez-le avant d’appliquer la négociation."));
  } else {
    button.hidden = false;
  }
  if (!result.cibleDejaAtteinte) {
    const works = Number(scenario.travaux.replace(",", "."));
    const budget = works > 0 ? `, y compris les travaux et l’ameublement que j’estime à ${money(works)}` : "";
    document.getElementById("message-text").textContent =
      `Bonjour, après étude de mon budget prévisionnel${budget}, je souhaiterais vous proposer ${money(result.prixOffre)} net vendeur pour ce bien, hors frais d’agence. Cette proposition reste à discuter et sous réserve de vérification des informations. Qu’en pensez-vous ?`;
    message.hidden = false;
  }
}

const targetValue = document.getElementById("target-value");
const targetSlider = document.getElementById("target-slider");
const targetType = document.getElementById("target-type");
targetValue.addEventListener("input", () => {
  dossier.scenarios[activeScenario].rendementCible = targetValue.value;
  updateSlider(targetSlider, targetValue.value, { max: 20, step: 0.1, limit: 100 });
  save();
  renderTarget();
});
targetSlider.addEventListener("input", () => {
  targetValue.value = targetSlider.value;
  targetValue.dispatchEvent(new Event("input", { bubbles: true }));
});
targetType.addEventListener("change", () => {
  dossier.scenarios[activeScenario].typeCible = targetType.value;
  save();
  renderTarget();
});
document.getElementById("apply-target").addEventListener("click", () => {
  const scenario = dossier.scenarios[activeScenario];
  if (!dossier.prixNetConfirme) return;
  const result = calculerObjectif(dossier, scenario);
  if (result.erreur || result.apportTropEleve) return;
  scenario.negociation = String(result.tauxNegociation);
  save();
  renderFields();
  renderResults();
});

function proposeImport(data, warning = "") {
  const labels = { titre: "Titre", ville: "Ville", surface: "Surface (m²)", prix: "Prix détecté (€ ; net vendeur à vérifier)" };
  const fields = Object.keys(labels).filter(field => data[field] !== null && data[field] !== undefined && data[field] !== "");
  const message = document.getElementById("import-message");
  if (!fields.length) {
    preview = null;
    document.getElementById("preview").hidden = true;
    message.textContent = warning || "Aucune donnée exploitable trouvée. Renseignez les champs manuellement.";
    return;
  }
  preview = Object.fromEntries(fields.map(field => [field, String(data[field])]));
  const confirmation = document.getElementById("confirm-net");
  confirmation.checked = false;
  document.getElementById("confirm-net-label").hidden = !("prix" in preview);
  document.getElementById("apply-import").disabled = "prix" in preview;
  document.getElementById("preview-text").textContent =
    fields.map(field => `${labels[field]} : ${preview[field]}`).join("\n") +
    "\nCes champs remplaceront les valeurs existantes. Vérifiez-les avant d’appliquer.";
  message.textContent = warning;
  document.getElementById("preview").hidden = false;
}

document.getElementById("confirm-net").addEventListener("change", event => {
  document.getElementById("apply-import").disabled = !event.currentTarget.checked;
});
document.getElementById("apply-import").addEventListener("click", () => {
  if (!preview || ("prix" in preview && !document.getElementById("confirm-net").checked)) return;
  for (const [field, value] of Object.entries(preview)) {
    dossier[field] = value;
    document.getElementById(field).value = value;
  }
  if ("prix" in preview) {
    dossier.prixNetConfirme = true;
    document.getElementById("legacy-price-confirm").checked = true;
    updatePriceConfirmation();
  }
  preview = null;
  document.getElementById("preview").hidden = true;
  document.getElementById("import-message").textContent = "Données appliquées. Vérifiez et complétez les champs.";
  save();
  renderResults();
  updateSlider(priceSlider, dossier.prix, priceConfig);
  renderTarget();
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
  importController = controller;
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
    if (importController !== controller) return;
    if (dossier.url.trim() !== address) throw new Error("Le lien a changé pendant la lecture. Relancez l’import.");
    proposeImport(analyserHTML(html));
  } catch (error) {
    if (importController !== controller) return;
    message.textContent = error.name === "TypeError" ?
      "Lecture bloquée ou indisponible : ce site peut interdire l’accès depuis un navigateur. Collez le texte de l’annonce ou saisissez les données." :
      error.name === "AbortError" ? "La lecture a expiré. Essayez de coller le texte de l’annonce." : error.message;
  } finally {
    clearTimeout(timer);
    if (importController === controller) {
      importController = null;
      button.disabled = false;
    }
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
