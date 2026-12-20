import test from "node:test";
import assert from "node:assert/strict";
import { creerDossier } from "../calculs.mjs";
import { lireProjets, enregistrerProjet } from "../projets.mjs";

test("les sauvegardes sont indépendantes du projet actif et peuvent être remplacées", () => {
  const dossier = creerDossier();
  dossier.prix = "200000";
  dossier.scenarios[0].loyer = "900";
  const first = enregistrerProjet([], "Lyon", dossier, "2026-01-01T10:00:00.000Z");
  dossier.prix = "300000";
  dossier.scenarios[0].loyer = "1200";
  assert.equal(first[0].dossier.prix, "200000");
  assert.equal(first[0].dossier.scenarios[0].loyer, "900");
  const updated = enregistrerProjet(first, "Lyon", dossier, "2026-01-02T10:00:00.000Z");
  assert.equal(updated.length, 1);
  assert.equal(updated[0].dossier.prix, "300000");
  assert.equal(first[0].dossier.prix, "200000");
  const two = enregistrerProjet(updated, "Paris", dossier, "2026-01-03T10:00:00.000Z");
  assert.deepEqual(two.map(project => project.nom), ["Lyon", "Paris"]);
});

test("la lecture signale les sauvegardes corrompues sans les modifier", () => {
  const stored = new Map();
  const storage = { getItem: key => stored.get(key) ?? null };
  const validate = dossier => dossier && typeof dossier.prix === "string";
  assert.deepEqual(lireProjets(storage, "projets", validate), []);
  stored.set("projets", "{");
  assert.throws(() => lireProjets(storage, "projets", validate), SyntaxError);
  assert.equal(stored.get("projets"), "{");
  const valid = { nom: "Lyon", date: "2026-01-01T10:00:00.000Z", dossier: { prix: "100000" } };
  stored.set("projets", JSON.stringify([valid]));
  assert.deepEqual(lireProjets(storage, "projets", validate), [valid]);
  stored.set("projets", JSON.stringify([valid, valid]));
  assert.throws(() => lireProjets(storage, "projets", validate), /format/);
  stored.set("projets", JSON.stringify([{ ...valid, dossier: {} }]));
  assert.throws(() => lireProjets(storage, "projets", validate), /format/);
});
