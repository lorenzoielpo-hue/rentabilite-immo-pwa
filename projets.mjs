export function lireProjets(storage, key, validateSaved) {
  const raw = storage.getItem(key);
  if (raw === null) return [];
  const projects = JSON.parse(raw);
  if (!Array.isArray(projects) || projects.some(project => !project ||
    typeof project.nom !== "string" || !project.nom.trim() || project.nom.length > 80 ||
    typeof project.date !== "string" || !Number.isFinite(Date.parse(project.date)) ||
    !validateSaved(project.dossier)) || new Set(projects.map(project => project.nom)).size !== projects.length) {
    throw new Error("format de sauvegarde inconnu");
  }
  return projects;
}

export function enregistrerProjet(projects, nom, dossier, date) {
  const saved = { nom, date, dossier: JSON.parse(JSON.stringify(dossier)) };
  const index = projects.findIndex(project => project.nom === nom);
  if (index === -1) return [...projects, saved];
  return projects.map((project, i) => i === index ? saved : project);
}
