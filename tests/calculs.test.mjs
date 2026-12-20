import test from "node:test";
import assert from "node:assert/strict";
import { creerDossier, creerDossierVide, migrerDossier, calculer, calculerAvance, calculerObjectif, tauxIndicatif } from "../calculs.mjs";
import { analyserTexte } from "../annonce.mjs";

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 0.01, `${actual} != ${expected}`);
}

test("un projet réinitialisé efface le bien et rétablit les hypothèses initiales", () => {
  const dossier = creerDossierVide();
  assert.equal(dossier.prix, "");
  assert.equal(dossier.surface, "");
  assert.equal(dossier.url, "");
  assert.equal(dossier.titre, "");
  assert.equal(dossier.ville, "");
  assert.deepEqual(dossier.scenarios.map(s => s.nom), ["Prudent", "Central", "Optimiste"]);
  for (const scenario of dossier.scenarios) {
    assert.equal(scenario.frais, "8");
    assert.equal(scenario.duree, "20");
    assert.equal(scenario.taux, "3.8");
    assert.equal(scenario.typeCible, "brut");
    assert.ok(calculer(dossier, scenario).erreur);
  }
});

test("les taux indicatifs suivent les paliers et refusent les durées invalides", () => {
  for (const [duree, attendu] of [["1", "3.55"], ["15", "3.55"], ["16", "3.8"], ["20", "3.8"], ["21", "3.9"], ["50", "3.9"], ["0", null], ["1.5", null], ["51", null], ["", null]]) {
    assert.equal(tauxIndicatif(duree), attendu);
  }
});

test("les hypothèses avancées se migrent sans modifier les taux et frais enregistrés", () => {
  const dossier = creerDossier();
  const scenario = dossier.scenarios[0];
  scenario.taux = "1.2";
  scenario.frais = "6.7";
  delete scenario.pno;
  delete scenario.tauxReduit;
  migrerDossier(dossier);
  assert.equal(scenario.taux, "1.2");
  assert.equal(scenario.frais, "6.7");
  assert.equal(scenario.pno, "150");
  assert.equal(scenario.tauxReduit, "oui");
});

test("simulation à l'IS : amortissement, intérêts, assurance et cash-flow de première année", () => {
  const dossier = creerDossier();
  dossier.prix = "200000";
  const scenario = Object.assign(dossier.scenarios[0], {
    frais: "0", travaux: "20000", travauxAmortissables: "10000", dureeTravaux: "10",
    apport: "20000", duree: "20", taux: "12", assurance: "1.2", loyer: "6000",
    vacance: "0", taxe: "1000", copro: "500", autres: "300",
    pno: "200", comptable: "1000", partTerrain: "10", dureeAmortissement: "30"
  });
  const simple = calculer(dossier, scenario);
  const result = calculerAvance(dossier, scenario);
  close(result.loyers, 72000);
  close(result.charges, 3000);
  close(result.amortissement, 7000);
  close(result.interets, simple.mensualiteHorsAssurance * 12 - (simple.emprunt - simple.capitalRestant(1)));
  close(result.assuranceEmprunt, 2400);
  close(result.resultatFiscal, 72000 - 3000 - 7000 - result.interets - 2400);
  close(result.impot, Math.min(42500, result.resultatFiscal) * 0.15 + Math.max(0, result.resultatFiscal - 42500) * 0.25);
  close(result.cashflow, simple.cashflow - (1200 + result.impot) / 12);
});

test("barème IS, déficit et validations des hypothèses avancées", () => {
  const dossier = creerDossier();
  dossier.prix = "120000";
  const scenario = Object.assign(dossier.scenarios[0], {
    frais: "0", apport: "120000", partTerrain: "100", pno: "0", comptable: "0",
    loyer: "5000", vacance: "0"
  });
  close(calculerAvance(dossier, scenario).impot, 42500 * 0.15 + 17500 * 0.25);
  scenario.tauxReduit = "non";
  close(calculerAvance(dossier, scenario).impot, 60000 * 0.25);
  scenario.loyer = "0";
  scenario.comptable = "1000";
  assert.equal(calculerAvance(dossier, scenario).impot, 0);
  for (const [field, value] of [["partTerrain", "101"], ["pno", "-1"], ["travauxAmortissables", "1"], ["tauxReduit", "inconnu"]]) {
    assert.ok(calculerAvance(dossier, { ...scenario, [field]: value }).erreur, field);
  }
});

test("les champs numériques vides ou ne contenant que des espaces valent zéro", () => {
  const dossier = creerDossier();
  dossier.prix = "120000";
  const scenario = Object.assign(dossier.scenarios[0], {
    frais: "", agenceTaux: " ", taux: "", assurance: "", negociation: "", vacance: "",
    travaux: "", taxe: "", copro: "", autres: "", apport: "", loyer: "1000",
    pno: "", comptable: "", travauxAmortissables: "", dureeTravaux: ""
  });
  const result = calculer(dossier, scenario);
  close(result.coutTotal, 120000);
  close(result.mensualite, 500);
  close(calculerAvance(dossier, scenario).charges, 0);
  assert.equal(calculerObjectif(dossier, { ...scenario, rendementCible: "" }).erreur.includes("cible"), true);
  close(calculer(dossier, { ...scenario, chambres: "" }).rendementBrut, 0);
  assert.ok(calculer(dossier, { ...scenario, taux: "abc" }).erreur);
});

test("zéro reste invalide pour un diviseur nécessaire mais pas pour un financement comptant", () => {
  const dossier = creerDossier();
  dossier.prix = "120000";
  const scenario = Object.assign(dossier.scenarios[0], { frais: "0", apport: "120000", duree: "" });
  close(calculer(dossier, scenario).mensualite, 0);
  assert.ok(calculer(dossier, { ...scenario, apport: "0" }).erreur);
  assert.ok(calculer({ ...dossier, prix: "" }, scenario).erreur);
  assert.ok(calculerAvance(dossier, { ...scenario, dureeAmortissement: "" }).erreur);
  close(calculerAvance(dossier, { ...scenario, partTerrain: "100", dureeAmortissement: "", dureeTravaux: "" }).amortissement, 0);
  assert.ok(calculerAvance(dossier, { ...scenario, travaux: "100", travauxAmortissables: "100", dureeTravaux: "" }).erreur);
});

test("les anciennes simulations demandent confirmation et conservent les montants d’agence", () => {
  const dossier = creerDossier();
  dossier.prix = "200000";
  delete dossier.prixNetConfirme;
  for (const scenario of dossier.scenarios) delete scenario.agenceTaux;
  dossier.scenarios[0].agence = "10000";
  dossier.scenarios[1].agence = "0,00";
  migrerDossier(dossier);
  assert.equal(dossier.prixNetConfirme, false);
  assert.equal(dossier.scenarios[0].agence, "10000");
  assert.equal(dossier.scenarios[0].agenceTaux, "");
  assert.ok(calculer(dossier, dossier.scenarios[0]).erreur);
  assert.equal(dossier.scenarios[1].agenceTaux, "0");
  assert.equal(dossier.scenarios[2].agenceTaux, "0");
  dossier.prixNetConfirme = true;
  dossier.scenarios[0].agenceTaux = "5";
  migrerDossier(dossier);
  assert.equal(dossier.prixNetConfirme, true);
  assert.equal(dossier.scenarios[0].agenceTaux, "5");
});

test("négociation, vacance, charges et financement comptant", () => {
  const dossier = creerDossier();
  dossier.prix = "200000";
  const scenario = Object.assign(dossier.scenarios[1], {
    chambres: "3", loyer: "500", travaux: "10000", apport: "215200", vacance: "10",
    taxe: "1200", copro: "1000", autres: "1000"
  });
  const result = calculer(dossier, scenario);
  close(result.prixNegocie, 190000);
  close(result.coutTotal, 215200);
  close(result.rendementBrut, 18000 / 215200 * 100);
  close(result.cashflow, 13000 / 12);
  close(result.cumule(5), 65000);
});

test("prêt à taux zéro et échéance avant la fin de la projection", () => {
  const dossier = creerDossier();
  dossier.prix = "120000";
  const scenario = Object.assign(dossier.scenarios[0], {
    frais: "0", taux: "0", assurance: "0", duree: "5", loyer: "1000", vacance: "0"
  });
  const result = calculer(dossier, scenario);
  close(result.mensualite, 2000);
  close(result.capitalRestant(1), 96000);
  close(result.capitalRestant(10), 0);
  close(result.cumule(10), 0);
});

test("prêt avec intérêts et assurance sur capital initial", () => {
  const dossier = creerDossier();
  dossier.prix = "100000";
  const scenario = Object.assign(dossier.scenarios[0], { frais: "0", taux: "12", assurance: "1,2", duree: "1" });
  const result = calculer(dossier, scenario);
  close(result.mensualite, 8984.88);
  close(result.capitalRestant(1), 0);
});

test("les frais d’agence sont calculés sur le prix net vendeur négocié", () => {
  const dossier = creerDossier();
  dossier.prix = "200000";
  const scenario = Object.assign(dossier.scenarios[0], {
    agenceTaux: "5", negociation: "10", loyer: "1500", apport: "20000", frais: "8"
  });
  const result = calculer(dossier, scenario);
  close(result.prixNegocie, 180000);
  close(result.fraisAgence, 9000);
  close(result.coutTotal, 203400);
  close(result.emprunt, 183400);
  close(result.rendementBrut, 18000 / 203400 * 100);
  assert.ok(result.mensualite > calculer(dossier, { ...scenario, agenceTaux: "0" }).mensualite);
  for (const taux of ["-1", "101"]) assert.ok(calculer(dossier, { ...scenario, agenceTaux: taux }).erreur);
});

test("les hypothèses incohérentes ne produisent pas de calcul", () => {
  const dossier = creerDossier();
  dossier.prix = "100000";
  const scenario = dossier.scenarios[0];
  for (const [field, value] of [["negociation", "100"], ["apport", "200000"], ["vacance", "101"], ["chambres", "1.5"], ["taux", "-1"]]) {
    const changed = { ...scenario, [field]: value };
    assert.ok(calculer(dossier, changed).erreur, field);
  }
});

test("détecte prix et surface sans confondre deux lignes numériques", () => {
  const result = analyserTexte("3 chambres\n200 000 €\n65 m²");
  assert.equal(result.prix, 200000);
  assert.equal(result.surface, 65);
});

test("refuse les prix et surfaces ambigus", () => {
  const result = analyserTexte("Prix 200 000 €\nLoyer 800 €\n65 m² et terrasse 12 m²");
  assert.equal(result.prix, null);
  assert.equal(result.surface, null);
  assert.equal(result.prixAmbigu, true);
  assert.equal(result.surfaceAmbigue, true);
});

test("calcule et applique une négociation atteignant le rendement brut visé", () => {
  const dossier = creerDossier();
  dossier.prix = "220000";
  const scenario = Object.assign(dossier.scenarios[0], {
    loyer: "1500", travaux: "10000", rendementCible: "8"
  });
  const objectif = calculerObjectif(dossier, scenario);
  close(objectif.prixMaximum, 215000 / 1.08);
  close(objectif.prixOffre, 199074);
  assert.ok(objectif.tauxNegociation > 9);
  scenario.negociation = String(objectif.tauxNegociation);
  assert.ok(calculer(dossier, scenario).rendementBrut >= 8);
});

test("le prix cible et l’apport tiennent compte des frais d’agence supplémentaires", () => {
  const dossier = creerDossier();
  dossier.prix = "220000";
  const scenario = Object.assign(dossier.scenarios[0], {
    loyer: "1500", travaux: "10000", agenceTaux: "5", rendementCible: "8", apport: "230000"
  });
  const objectif = calculerObjectif(dossier, scenario);
  close(objectif.prixMaximum, 215000 / 1.13);
  assert.equal(objectif.apportTropEleve, true);
  scenario.apport = "0";
  scenario.negociation = String(objectif.tauxNegociation);
  assert.ok(calculer(dossier, scenario).rendementBrut >= 8);
});

test("le prix cible net atteint le rendement demandé avec des frais d’agence proportionnels", () => {
  const dossier = creerDossier();
  dossier.prix = "200000";
  const scenario = Object.assign(dossier.scenarios[0], {
    chambres: "3", loyer: "500", vacance: "10", taxe: "1200", copro: "1000",
    autres: "1000", agenceTaux: "4,5", rendementCible: "8", typeCible: "net"
  });
  const objectif = calculerObjectif(dossier, scenario);
  close(objectif.prixMaximum, 162500 / 1.125);
  scenario.negociation = String(objectif.tauxNegociation);
  const result = calculer(dossier, scenario);
  assert.ok(result.rendementNet >= 8);
  close(result.fraisAgence, result.prixNegocie * 0.045);
});

test("rendement net inclut vacance et charges et peut être déjà atteint", () => {
  const dossier = creerDossier();
  dossier.prix = "100000";
  const scenario = Object.assign(dossier.scenarios[0], {
    loyer: "1000", vacance: "10", taxe: "1200", copro: "600", autres: "0",
    rendementCible: "6", typeCible: "net"
  });
  const objectif = calculerObjectif(dossier, scenario);
  close(objectif.prixMaximum, 150000 / 1.08);
  assert.equal(objectif.tauxNegociation, 0);
  assert.equal(objectif.cibleDejaAtteinte, true);
  assert.ok(calculer(dossier, scenario).rendementNet >= 6);
});

test("la négociation calculée atteint aussi le rendement net visé", () => {
  const dossier = creerDossier();
  dossier.prix = "200000";
  const scenario = Object.assign(dossier.scenarios[0], {
    chambres: "3", loyer: "500", vacance: "10", taxe: "1200",
    copro: "1000", autres: "1000", rendementCible: "8", typeCible: "net"
  });
  const objectif = calculerObjectif(dossier, scenario);
  close(objectif.prixMaximum, 162500 / 1.08);
  scenario.negociation = String(objectif.tauxNegociation);
  assert.ok(calculer(dossier, scenario).rendementNet >= 8);
});

test("signale cible impossible, cible invalide et apport incompatible", () => {
  const dossier = creerDossier();
  dossier.prix = "200000";
  const scenario = Object.assign(dossier.scenarios[0], {
    loyer: "500", rendementCible: "8", travaux: "100000"
  });
  assert.match(calculerObjectif(dossier, scenario).erreur, /inaccessible/);
  scenario.rendementCible = "0";
  assert.match(calculerObjectif(dossier, scenario).erreur, /cible/);
  Object.assign(scenario, { rendementCible: "8", travaux: "0", apport: "150000" });
  assert.equal(calculerObjectif(dossier, scenario).apportTropEleve, true);
});

test("ne recommande aucune négociation si le prix affiché fractionnaire atteint la cible", () => {
  const dossier = creerDossier();
  dossier.prix = "100.50";
  const scenario = Object.assign(dossier.scenarios[0], {
    loyer: "1", frais: "0", rendementCible: "11.94"
  });
  const objectif = calculerObjectif(dossier, scenario);
  assert.equal(objectif.cibleDejaAtteinte, true);
  assert.equal(objectif.tauxNegociation, 0);
});
