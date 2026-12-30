"use client";

import { usesColourSwatches } from "@/coffee/lib/catalog";
import { useSiteLanguage, useSiteTranslation as useBaseTranslation } from "@/components/site-language";

// Keep the product's English option values intact for gallery selection and RFQs.
const swatchLabels = {
  "Insulated Tumblers": ["Vasos térmicos", "Isolierbecher", "Gobelets isothermes"],
  Lid: ["Tapa", "Deckel", "Couvercle"],
  Insulated: ["Aislado", "Isoliert", "Isotherme"],
  "Forest Green": ["Verde bosque", "Waldgrün", "Vert forêt"],
  Cream: ["Crema", "Creme", "Crème"],
  Navy: ["Azul marino", "Marineblau", "Bleu marine"],
  White: ["Blanco", "Weiß", "Blanc"],
  Pink: ["Rosa", "Rosa", "Rose"],
  "Light Blue": ["Azul claro", "Hellblau", "Bleu clair"],
  Avocado: ["Verde aguacate", "Avocadogrün", "Vert avocat"],
  Lemon: ["Amarillo limón", "Zitronengelb", "Jaune citron"],
  Red: ["Rojo", "Rot", "Rouge"],
  Purple: ["Morado", "Violett", "Violet"],
  Grey: ["Gris", "Grau", "Gris"],
  Blush: ["Rosa pastel", "Altrosa", "Rose poudré"],
  Lilac: ["Lila", "Flieder", "Lilas"],
  Mint: ["Verde menta", "Mintgrün", "Vert menthe"],
  "Sky Blue": ["Azul cielo", "Himmelblau", "Bleu ciel"],
  Yellow: ["Amarillo", "Gelb", "Jaune"],
  "Deep Teal": ["Verde azulado oscuro", "Dunkles Petrol", "Bleu canard foncé"],
  "Royal Blue": ["Azul real", "Königsblau", "Bleu roi"],
  Black: ["Negro", "Schwarz", "Noir"],
};

export function useSiteTranslation(modelCode) {
  const translate = useBaseTranslation();
  const language = useSiteLanguage();
  if (!usesColourSwatches(modelCode) || language === "en") return translate;
  const index = { es: 0, de: 1, fr: 2 }[language];
  return value => swatchLabels[value]?.[index] ?? translate(value);
}

export function T({ children, modelCode }) {
  return useSiteTranslation(modelCode)(children);
}
