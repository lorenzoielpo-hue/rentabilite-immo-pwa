import test from "node:test";
import assert from "node:assert/strict";
import { creerDossier, calculer, calculerObjectif } from "../calculs.mjs";
import { analyserTexte } from "../annonce.mjs";

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 0.01, `${actual} != ${expected}`);
}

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

test("les frais d’agence en supplément augmentent le coût, le prêt et réduisent le rendement", () => {
  const dossier = creerDossier();
  dossier.prix = "200000";
  const scenario = Object.assign(dossier.scenarios[0], {
    agence: "10000", loyer: "1500", apport: "20000", frais: "8"
  });
  const result = calculer(dossier, scenario);
  close(result.coutTotal, 226000);
  close(result.emprunt, 206000);
  close(result.rendementBrut, 18000 / 226000 * 100);
  assert.ok(result.mensualite > calculer(dossier, { ...scenario, agence: "0" }).mensualite);
  assert.ok(calculer(dossier, { ...scenario, agence: "-1" }).erreur);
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
    loyer: "1500", travaux: "10000", agence: "5000", rendementCible: "8", apport: "230000"
  });
  const objectif = calculerObjectif(dossier, scenario);
  close(objectif.prixMaximum, 210000 / 1.08);
  assert.equal(objectif.apportTropEleve, true);
  scenario.apport = "0";
  scenario.negociation = String(objectif.tauxNegociation);
  assert.ok(calculer(dossier, scenario).rendementBrut >= 8);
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
