export function tauxIndicatif(duree) {
  const annees = nombre(duree);
  if (!Number.isInteger(annees) || annees < 1 || annees > 50) return null;
  return annees <= 15 ? "3.55" : annees <= 20 ? "3.8" : "3.9";
}

const hypothesesAvancees = () => ({
  typeBien: "ancien", pno: "150", comptable: "1200", partTerrain: "15",
  dureeAmortissement: "30", travauxAmortissables: "0", dureeTravaux: "10", tauxReduit: "oui"
});

export function creerDossier() {
  const scenario = (nom, negociation, vacance) => ({
    nom, negociation: String(negociation), vacance: String(vacance),
    chambres: "1", loyer: "0", travaux: "0", frais: "8", agenceTaux: "0", apport: "0",
    duree: "20", taux: tauxIndicatif("20"), assurance: "0.3", taxe: "0", copro: "0", autres: "0",
    rendementCible: "8", typeCible: "brut", ...hypothesesAvancees()
  });
  return {
    url: "", titre: "", ville: "", surface: "", prix: "", prixNetConfirme: true,
    scenarios: [scenario("Prudent", 0, 10), scenario("Central", 5, 5), scenario("Optimiste", 10, 2)]
  };
}

export function creerDossierVide() {
  return creerDossier();
}

export function migrerDossier(dossier) {
  dossier.prixNetConfirme ??= !dossier.prix.trim();
  for (const scenario of dossier.scenarios) {
    for (const [field, value] of Object.entries(hypothesesAvancees())) scenario[field] ??= value;
    if (scenario.agenceTaux === undefined) {
      const oldFee = scenario.agence?.trim().replace(",", ".");
      scenario.agenceTaux = oldFee === undefined || /^0+(?:\.0+)?$/.test(oldFee) ? "0" : "";
    }
    scenario.rendementCible ??= "8";
    scenario.typeCible ??= "brut";
  }
  return dossier;
}

export function calculerAvance(dossier, scenario) {
  const base = calculer(dossier, scenario);
  if (base.erreur) return base;
  const fields = ["pno", "comptable", "partTerrain", "dureeAmortissement", "travauxAmortissables", "dureeTravaux"];
  const values = Object.fromEntries(fields.map(field => [field, nombre(scenario[field])]));
  if (fields.some(field => !Number.isFinite(values[field]) || values[field] < 0 || values[field] > 1e12)) {
    return { erreur: "Renseignez les hypothèses avancées avec des nombres positifs ou nuls (1 000 milliards maximum)." };
  }
  const { pno, comptable, partTerrain, dureeAmortissement, travauxAmortissables, dureeTravaux } = values;
  if (partTerrain > 100) return { erreur: "La part du terrain ne peut pas dépasser 100 %." };
  if (![dureeAmortissement, dureeTravaux].every(value => Number.isInteger(value) && value >= 0 && value <= 100) ||
      (partTerrain < 100 && dureeAmortissement === 0) || (travauxAmortissables > 0 && dureeTravaux === 0)) {
    return { erreur: "Chaque durée d’amortissement doit être entière, de 0 à 100 ans, et positive si sa base est amortissable." };
  }
  if (travauxAmortissables > nombre(scenario.travaux)) {
    return { erreur: "La base amortissable des travaux ne peut pas dépasser le montant des travaux et de l’ameublement saisi." };
  }
  if (!["oui", "non"].includes(scenario.tauxReduit)) return { erreur: "Précisez l’éligibilité au taux réduit d’IS." };
  const amortissement = (dureeAmortissement ? base.prixNegocie * (1 - partTerrain / 100) / dureeAmortissement : 0) +
    (dureeTravaux ? travauxAmortissables / dureeTravaux : 0);
  const interets = Math.max(0, base.mensualiteHorsAssurance * 12 - (base.emprunt - base.capitalRestant(1)));
  const assuranceEmprunt = base.assuranceMensuelle * 12;
  const charges = nombre(scenario.taxe) + nombre(scenario.copro) + nombre(scenario.autres) + pno + comptable;
  const loyers = nombre(scenario.loyer) * nombre(scenario.chambres) * 12 * (1 - nombre(scenario.vacance) / 100);
  const resultatFiscal = loyers - charges - interets - assuranceEmprunt - amortissement;
  const benefice = Math.max(0, resultatFiscal);
  const impot = scenario.tauxReduit === "oui" ?
    Math.min(benefice, 42500) * 0.15 + Math.max(0, benefice - 42500) * 0.25 : benefice * 0.25;
  return {
    loyers, charges, amortissement, interets, assuranceEmprunt, resultatFiscal, impot,
    cashflow: base.cashflow - (pno + comptable + impot) / 12
  };
}

export function calculerObjectif(dossier, scenario) {
  const resultat = calculer(dossier, scenario);
  if (resultat.erreur) return { erreur: resultat.erreur };
  const cible = nombre(scenario.rendementCible);
  if (!Number.isFinite(cible) || cible <= 0 || cible > 100) {
    return { erreur: "Le rendement cible doit être supérieur à 0 % et inférieur ou égal à 100 %." };
  }
  if (!["brut", "net"].includes(scenario.typeCible)) return { erreur: "Choisissez un type de rendement valide." };
  const revenuBrut = nombre(scenario.loyer) * nombre(scenario.chambres) * 12;
  const revenu = scenario.typeCible === "brut" ? revenuBrut :
    revenuBrut * (1 - nombre(scenario.vacance) / 100) -
      nombre(scenario.taxe) - nombre(scenario.copro) - nombre(scenario.autres);
  if (revenu <= 0) return { erreur: "Le revenu annuel retenu doit être positif pour atteindre cet objectif." };
  const budgetTotal = revenu / (cible / 100);
  const coefficient = 1 + (nombre(scenario.frais) + nombre(scenario.agenceTaux)) / 100;
  const prixMaximum = (budgetTotal - nombre(scenario.travaux)) / coefficient;
  if (!Number.isFinite(prixMaximum)) return { erreur: "Le rendement cible est trop proche de zéro pour être calculé." };
  if (prixMaximum < 1) {
    return { erreur: "Objectif inaccessible avec ces loyers, travaux et frais d’agence, même à un prix d’achat proche de zéro." };
  }
  const prixAnnonce = nombre(dossier.prix);
  const prixOffre = prixMaximum >= prixAnnonce ? prixAnnonce : Math.floor(prixMaximum);
  const tauxNegociation = prixOffre >= prixAnnonce ? 0 :
    Math.ceil((1 - prixOffre / prixAnnonce) * 100 * 1e8) / 1e8;
  if (tauxNegociation >= 100) return { erreur: "L’objectif exige un prix d’achat trop proche de zéro." };
  const coutOffre = prixAnnonce * (1 - tauxNegociation / 100) * coefficient + nombre(scenario.travaux);
  return {
    prixMaximum, prixOffre: prixAnnonce * (1 - tauxNegociation / 100),
    tauxNegociation, cibleDejaAtteinte: prixMaximum >= prixAnnonce,
    apportTropEleve: nombre(scenario.apport) > coutOffre
  };
}

function nombre(value) {
  const text = String(value).trim().replace(",", ".");
  if (text === "") return 0;
  if (!/^\d+(?:\.\d+)?$/.test(text)) return NaN;
  return Number(text);
}

export function calculer(dossier, scenario) {
  const fields = ["prix", "negociation", "vacance", "chambres", "loyer", "travaux",
    "frais", "agenceTaux", "apport", "duree", "taux", "assurance", "taxe", "copro", "autres"];
  const values = Object.fromEntries(fields.map(key => [key, nombre(key === "prix" ? dossier.prix : scenario[key])]));
  if (scenario.agence !== undefined && !/^0+(?:[.,]0+)?$/.test(scenario.agence.trim()) && !String(scenario.agenceTaux ?? "").trim()) {
    return { erreur: "Renseignez le taux correspondant aux anciens frais d’agence en euros, ou saisissez explicitement 0." };
  }
  if (fields.some(key => !Number.isFinite(values[key]) || values[key] < 0)) {
    return { erreur: "Renseignez tous les montants et taux avec des nombres positifs ou nuls." };
  }
  const { prix, negociation, vacance, chambres, loyer, travaux, frais, agenceTaux, apport, duree, taux, assurance, taxe, copro, autres } = values;
  if (prix <= 0) return { erreur: "Renseignez un prix net vendeur supérieur à zéro." };
  if (negociation >= 100 || vacance > 100 || frais > 100 || agenceTaux > 100 || taux > 100 || assurance > 100) {
    return { erreur: "Vérifiez les pourcentages : la négociation doit être inférieure à 100 %, les autres taux à 100 % maximum." };
  }
  if (!Number.isInteger(chambres) || chambres < 0 || chambres > 100) {
    return { erreur: "Le nombre de chambres doit être entier, entre 0 et 100." };
  }
  if (!Number.isInteger(duree) || duree < 0 || duree > 50) {
    return { erreur: "La durée du prêt doit être entière, entre 0 et 50 ans." };
  }
  if ([prix, loyer, travaux, apport, taxe, copro, autres].some(value => value > 1e12)) {
    return { erreur: "Chaque montant doit être inférieur ou égal à 1 000 milliards d’euros." };
  }
  const prixNegocie = prix * (1 - negociation / 100);
  const fraisAgence = prixNegocie * agenceTaux / 100;
  const coutTotal = prixNegocie * (1 + frais / 100) + travaux + fraisAgence;
  if (!Number.isFinite(coutTotal) || coutTotal <= 0) return { erreur: "Le coût total doit être supérieur à zéro." };
  if (apport > coutTotal) return { erreur: "L’apport ne peut pas dépasser le coût total." };
  const emprunt = coutTotal - apport;
  if (emprunt > 0 && duree === 0) return { erreur: "Renseignez une durée positive pour calculer le prêt." };
  const mois = duree * 12;
  const tauxMensuel = taux / 1200;
  const mensualite = emprunt === 0 ? 0 : tauxMensuel === 0 ? emprunt / mois :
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
    prixNegocie, fraisAgence, coutTotal, emprunt,
    rendementBrut: loyerAnnuel / coutTotal * 100,
    rendementNet: revenuNet / coutTotal * 100,
    mensualite: mensualite + assuranceMensuelle, mensualiteHorsAssurance: mensualite, assuranceMensuelle,
    cashflow: revenuNet / 12 - mensualite - assuranceMensuelle,
    cumule: annees => revenuNet * annees - (mensualite + assuranceMensuelle) * Math.min(annees * 12, mois),
    capitalRestant
  };
}
