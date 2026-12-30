"use client";

import { useSiteLanguage, useSiteTranslation as useBaseTranslation } from "@/components/site-language";

// Keep the product's English option values intact for gallery selection and RFQs.
const cm05Labels = {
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
  Black: ["Negro", "Schwarz", "Noir"],
};

export function useSiteTranslation(modelCode) {
  const translate = useBaseTranslation();
  const language = useSiteLanguage();
  if (modelCode !== "CM-05" || language === "en") return translate;
  const index = { es: 0, de: 1, fr: 2 }[language];
  return value => cm05Labels[value]?.[index] ?? translate(value);
}

export function T({ children, modelCode }) {
  return useSiteTranslation(modelCode)(children);
}
