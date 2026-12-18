const nombre = value => {
  const cleaned = String(value ?? "").replace(/[\s\u00a0\u202f]/g, "").replace(",", ".");
  if (!/^\d+(?:\.\d+)?$/.test(cleaned)) return null;
  const result = Number(cleaned);
  return Number.isFinite(result) && result > 0 && result <= 1e12 ? result : null;
};

export function analyserTexte(text) {
  const prices = [...text.matchAll(/(?:^|[^\d])(\d[\d \u00a0\u202f]*(?:[.,]\d{1,2})?)[ \u00a0\u202f]*(?:€|EUR\b)/gi)]
    .map(match => nombre(match[1])).filter(value => value !== null);
  const surfaces = [...text.matchAll(/(?:^|[^\d])(\d+(?:[.,]\d+)?)\s*m(?:²|2)(?!\w)/gi)]
    .map(match => nombre(match[1])).filter(value => value !== null);
  const uniquePrices = [...new Set(prices)];
  const uniqueSurfaces = [...new Set(surfaces)];
  return {
    prix: uniquePrices.length === 1 ? uniquePrices[0] : null,
    surface: uniqueSurfaces.length === 1 ? uniqueSurfaces[0] : null,
    prixAmbigu: uniquePrices.length > 1,
    surfaceAmbigue: uniqueSurfaces.length > 1
  };
}

export function analyserHTML(html) {
  const template = document.createElement("template");
  template.innerHTML = html;
  const doc = template.content;
  const result = { titre: null, ville: null, surface: null, prix: null };
  function visit(value) {
    if (Array.isArray(value)) { value.forEach(visit); return; }
    if (!value || typeof value !== "object") return;
    const types = Array.isArray(value["@type"]) ? value["@type"] : [value["@type"]];
    if (types.some(type => ["Product", "House", "Apartment", "SingleFamilyResidence", "RealEstateListing"].includes(type))) {
      if (!result.titre && typeof value.name === "string") result.titre = value.name;
      if (!result.ville && typeof value.address?.addressLocality === "string") result.ville = value.address.addressLocality;
      if (!result.surface && (!value.floorSize?.unitCode || value.floorSize.unitCode === "MTK")) result.surface = nombre(value.floorSize?.value);
      const currency = value.offers?.priceCurrency;
      if (!result.prix && (currency == null || (typeof currency === "string" && currency.toUpperCase() === "EUR"))) result.prix = nombre(value.offers?.price);
    }
    Object.values(value).forEach(visit);
  }
  for (const script of doc.querySelectorAll('script[type="application/ld+json"]')) {
    try { visit(JSON.parse(script.textContent)); } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
  }
  const metadata = {};
  for (const meta of doc.querySelectorAll("meta[content]")) {
    const name = (meta.getAttribute("property") || meta.getAttribute("name") || "").toLowerCase();
    metadata[name] = meta.content;
  }
  if (!result.titre) result.titre = metadata["og:title"] || null;
  if (!result.prix && (!metadata["product:price:currency"] || metadata["product:price:currency"].toUpperCase() === "EUR")) {
    result.prix = nombre(metadata["product:price:amount"]);
  }
  return result;
}
