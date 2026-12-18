export function creerDossier() {
  const scenario = (nom, negociation, vacance) => ({
    nom, negociation: String(negociation), vacance: String(vacance),
    chambres: "1", loyer: "0", travaux: "0", frais: "8", apport: "0",
    duree: "20", taux: "3.5", assurance: "0.3", taxe: "0", copro: "0", autres: "0"
  });
  return {
    url: "", titre: "", ville: "", surface: "", prix: "",
    scenarios: [scenario("Prudent", 0, 10), scenario("Central", 5, 5), scenario("Optimiste", 10, 2)]
  };
}

function nombre(value) {
  const text = String(value).trim().replace(",", ".");
  if (!/^\d+(?:\.\d+)?$/.test(text)) return NaN;
  return Number(text);
}

export function calculer(dossier, scenario) {
  const fields = ["prix", "negociation", "vacance", "chambres", "loyer", "travaux",
    "frais", "apport", "duree", "taux", "assurance", "taxe", "copro", "autres"];
  const values = Object.fromEntries(fields.map(key => [key, nombre(key === "prix" ? dossier.prix : scenario[key])]));
  if (fields.some(key => !Number.isFinite(values[key]) || values[key] < 0)) {
    return { erreur: "Renseignez tous les montants et taux avec des nombres positifs ou nuls." };
  }
  const { prix, negociation, vacance, chambres, loyer, travaux, frais, apport, duree, taux, assurance, taxe, copro, autres } = values;
  if (prix <= 0) return { erreur: "Renseignez un prix d’annonce supérieur à zéro." };
  if (negociation >= 100 || vacance > 100 || frais > 100 || taux > 100 || assurance > 100) {
    return { erreur: "Vérifiez les pourcentages : la négociation doit être inférieure à 100 %, les autres taux à 100 % maximum." };
  }
  if (!Number.isInteger(chambres) || chambres < 1 || chambres > 100) {
    return { erreur: "Le nombre de chambres doit être entier, entre 1 et 100." };
  }
  if (!Number.isInteger(duree) || duree < 1 || duree > 50) {
    return { erreur: "La durée du prêt doit être entière, entre 1 et 50 ans." };
  }
  if ([prix, loyer, travaux, apport, taxe, copro, autres].some(value => value > 1e12)) {
    return { erreur: "Chaque montant doit être inférieur ou égal à 1 000 milliards d’euros." };
  }
  const prixNegocie = prix * (1 - negociation / 100);
  const coutTotal = prixNegocie * (1 + frais / 100) + travaux;
  if (!Number.isFinite(coutTotal) || coutTotal <= 0) return { erreur: "Le coût total doit être supérieur à zéro." };
  if (apport > coutTotal) return { erreur: "L’apport ne peut pas dépasser le coût total." };
  const emprunt = coutTotal - apport;
  const mois = duree * 12;
  const tauxMensuel = taux / 1200;
  const mensualite = tauxMensuel === 0 ? emprunt / mois :
    emprunt * tauxMensuel / -Math.expm1(-mois * Math.log1p(tauxMensuel));
  const assuranceMensuelle = emprunt * assurance / 1200;
  const loyerAnnuel = loyer * chambres * 12;
  const revenuNet = loyerAnnuel * (1 - vacance / 100) - taxe - copro - autres;
  const capitalRestant = annees => {
    let capital = emprunt;
    for (let i = 0; i < Math.min(annees * 12, mois); i++) {
      capital = Math.max(0, capital * (1 + tauxMensuel) - mensualite);
    }
    return capital;
  };
  return {
    prixNegocie, coutTotal, emprunt,
    rendementBrut: loyerAnnuel / coutTotal * 100,
    rendementNet: revenuNet / coutTotal * 100,
    mensualite: mensualite + assuranceMensuelle,
    cashflow: revenuNet / 12 - mensualite - assuranceMensuelle,
    cumule: annees => revenuNet * annees - (mensualite + assuranceMensuelle) * Math.min(annees * 12, mois),
    capitalRestant
  };
}
