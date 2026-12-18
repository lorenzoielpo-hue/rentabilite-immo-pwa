import test from "node:test";
import assert from "node:assert/strict";
import { creerDossier, calculer } from "../calculs.mjs";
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
