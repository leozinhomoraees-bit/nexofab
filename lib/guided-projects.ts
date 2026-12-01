import type { SpecialProjectKind } from "./special-project-engine";

export type GuidedProjectCategory =
  | "Placas & Sinalização"
  | "Fachadas, Letras & Luminosos"
  | "Lonas & Banners"
  | "Adesivos, Vitrines & Envelopamento"
  | "Laser, CNC, Acrílico, 3D & Papel";

export const guidedProjectCategories: GuidedProjectCategory[] = [
  "Placas & Sinalização",
  "Fachadas, Letras & Luminosos",
  "Lonas & Banners",
  "Adesivos, Vitrines & Envelopamento",
  "Laser, CNC, Acrílico, 3D & Papel",
];

export type GuidedProjectOption = {
  kind: SpecialProjectKind;
  label: string;
  shortLabel: string;
  category: GuidedProjectCategory;
};

export const guidedProjectOptions: GuidedProjectOption[] = [
  // Placas & Sinalização
  { kind: "placa_simples", label: "Placa simples / chapa cortada (acrílico, PVC, ACM, MDF — sem adesivo)", shortLabel: "Placa simples (sem adesivo)", category: "Placas & Sinalização" },
  { kind: "placa_adesivada", label: "Placa adesivada — chapa + adesivo", shortLabel: "Placa adesivada", category: "Placas & Sinalização" },
  { kind: "placa_aplique", label: "Placa com aplique — base + uma ou mais camadas", shortLabel: "Placa com aplique", category: "Placas & Sinalização" },
  { kind: "placa_acm_letra_caixa", label: "Placa de ACM com letras em PVC ou 3D", shortLabel: "ACM + letra caixa", category: "Placas & Sinalização" },
  { kind: "cavalete", label: "Cavalete dupla face — estrutura, chapas e adesivo", shortLabel: "Cavalete dupla face", category: "Placas & Sinalização" },

  // Fachadas, Letras & Luminosos
  { kind: "letra_caixa", label: "Letra-caixa (maciça, com retorno ou LED)", shortLabel: "Letra-caixa", category: "Fachadas, Letras & Luminosos" },
  { kind: "estrutura_lona", label: "Estrutura revestida — lona, ACM ou galvanizado", shortLabel: "Estrutura revestida", category: "Fachadas, Letras & Luminosos" },
  { kind: "luminoso_backlight", label: "Luminoso / caixa de luz — backlight, acrílico ou ACM vazado", shortLabel: "Luminoso / Backlight", category: "Fachadas, Letras & Luminosos" },
  { kind: "totem", label: "Totem — estrutura, faces, base e elétrica", shortLabel: "Totem", category: "Fachadas, Letras & Luminosos" },
  { kind: "neon_led", label: "Neon LED 2ª geração — base, mangueira e fonte", shortLabel: "Neon LED", category: "Fachadas, Letras & Luminosos" },

  // Lonas & Banners
  { kind: "banner", label: "Banner — lona + acabamento completo", shortLabel: "Banner", category: "Lonas & Banners" },
  { kind: "faixa", label: "Faixa — lona + acabamento completo", shortLabel: "Faixa", category: "Lonas & Banners" },
  { kind: "lona_backdrop", label: "Lona backdrop — ilhós ou outro acabamento", shortLabel: "Lona backdrop", category: "Lonas & Banners" },
  { kind: "wind_banner", label: "Wind banner / flag — tecido, haste e base", shortLabel: "Wind banner", category: "Lonas & Banners" },

  // Adesivos, Vitrines & Envelopamento
  { kind: "adesivo_impresso", label: "Adesivo impresso", shortLabel: "Adesivo impresso", category: "Adesivos, Vitrines & Envelopamento" },
  { kind: "adesivo_impresso_recorte", label: "Adesivo impresso com recorte", shortLabel: "Adesivo c/ recorte", category: "Adesivos, Vitrines & Envelopamento" },
  { kind: "adesivo_cor", label: "Adesivo na cor — liso ou com recorte", shortLabel: "Adesivo de cor", category: "Adesivos, Vitrines & Envelopamento" },
  { kind: "vitrine_vidro", label: "Vitrine / vidro — perfurado, jateado ou recorte", shortLabel: "Vitrine / vidro", category: "Adesivos, Vitrines & Envelopamento" },
  { kind: "envelopamento", label: "Plotagem / envelopamento de veículo", shortLabel: "Envelopamento", category: "Adesivos, Vitrines & Envelopamento" },

  // Laser, CNC, Acrílico, 3D & Papel
  { kind: "caixa_expositor", label: "Caixas e expositores — MDF, acrílico ou PVC", shortLabel: "Caixas e expositores", category: "Laser, CNC, Acrílico, 3D & Papel" },
  { kind: "trofeu", label: "Troféu personalizado — corpo, base e gravação/aplique", shortLabel: "Troféu personalizado", category: "Laser, CNC, Acrílico, 3D & Papel" },
  { kind: "medalha", label: "Medalhas personalizadas", shortLabel: "Medalhas", category: "Laser, CNC, Acrílico, 3D & Papel" },
  { kind: "gravacao_laser", label: "Gravação a laser — copos e objetos", shortLabel: "Gravação a laser", category: "Laser, CNC, Acrílico, 3D & Papel" },
  { kind: "impressao_3d", label: "Impressão 3D — peso, filamento e tempo", shortLabel: "Impressão 3D", category: "Laser, CNC, Acrílico, 3D & Papel" },
  { kind: "impressao_rapida", label: "Impressão rápida em papel", shortLabel: "Impressão em papel", category: "Laser, CNC, Acrílico, 3D & Papel" },
];

export const guidedProjectKindsSet = new Set<string>(guidedProjectOptions.map((item) => item.kind));

export const guidedProjectPresets: Array<{ id: string; label: string; enabled: SpecialProjectKind[] }> = [
  {
    id: "all",
    label: "Mostrar todos (25)",
    enabled: guidedProjectOptions.map((item) => item.kind),
  },
  {
    id: "comunicacao_visual",
    label: "Comunicação Visual",
    enabled: [
      "placa_simples",
      "placa_adesivada",
      "placa_aplique",
      "placa_acm_letra_caixa",
      "cavalete",
      "letra_caixa",
      "estrutura_lona",
      "luminoso_backlight",
      "totem",
      "neon_led",
      "banner",
      "faixa",
      "lona_backdrop",
      "wind_banner",
      "adesivo_impresso",
      "adesivo_impresso_recorte",
      "adesivo_cor",
      "vitrine_vidro",
    ],
  },
  {
    id: "laser_cnc",
    label: "Laser, Acrílico & Troféus",
    enabled: [
      "placa_simples",
      "placa_aplique",
      "caixa_expositor",
      "letra_caixa",
      "neon_led",
      "trofeu",
      "medalha",
      "gravacao_laser",
      "impressao_3d",
    ],
  },
  {
    id: "grafica_rapida",
    label: "Gráfica Rápida & Adesivos",
    enabled: [
      "placa_simples",
      "placa_adesivada",
      "cavalete",
      "banner",
      "faixa",
      "wind_banner",
      "adesivo_impresso",
      "adesivo_impresso_recorte",
      "adesivo_cor",
      "vitrine_vidro",
      "impressao_rapida",
    ],
  },
];
