"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Calculator, CheckCircle2, ExternalLink, FileUp, Layers3, Plus, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { calculateSpecialProject, type LetterConstruction, type SpecialProjectInput, type SpecialProjectKind, type SpecialProjectResult, type VectorPiece } from "@/lib/special-project-engine";
import { analyzeSvgVectorInBrowser, type SvgPreviewBox } from "@/lib/svg-vector-analyzer";
import { estimateLabor } from "@/lib/labor-estimator";
import { materialDisplayName } from "@/lib/material-label";
import type { PricingCatalog } from "./pricing-panel";

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const labels: Record<SpecialProjectKind, { title: string; description: string }> = {
  banner: { title: "Banner com acabamento", description: "Lona impressa, aproveitamento do rolo, duas madeirinhas, cordinha superior, quatro ponteiras e impressão." },
  faixa: { title: "Faixa com acabamento", description: "Lona impressa, aproveitamento do rolo, madeirinhas laterais, cordas laterais, quatro ponteiras e impressão." },
  lona_backdrop: { title: "Lona backdrop", description: "Painel fotográfico em lona impressa, com acabamento à escolha e sem madeirinha ou cordinha." },
  adesivo_impresso: { title: "Adesivo impresso", description: "Vinil para impressão, aproveitamento do rolo, tinta, máquina, laminação ou verniz e acabamento." },
  adesivo_impresso_recorte: { title: "Adesivo impresso com recorte", description: "Impressão digital, recorte eletrônico, depilação, máscara de transferência e proteção opcional." },
  adesivo_cor: { title: "Adesivo na cor", description: "Vinil pronto na cor, liso ou com recorte eletrônico, combinação de cores, depilação e máscara opcional." },
  gravacao_laser: { title: "Gravação a laser", description: "Copo térmico ou outro objeto, custo do insumo, área gravada, tempo por unidade, eixo rotativo, mão de obra e acabamento." },
  estrutura_lona: { title: "Estrutura metálica revestida", description: "Metalon, travessas, solda e revestimento em lona, ACM ou chapa galvanizada." },
  placa_simples: { title: "Placa simples / chapa cortada", description: "Chapa de acrílico, PVC, PS, ACM ou MDF sem adesivo, com aproveitamento, corte opcional e fixação." },
  placa_adesivada: { title: "Placa adesivada", description: "Chapa rígida, adesivo impresso ou de cor, aproveitamento, impressão, aplicação e acabamento." },
  placa_aplique: { title: "Placa com aplique", description: "Placa principal com uma ou mais camadas em MDF, acrílico, espelhado ou outro material rígido." },
  placa_acm_letra_caixa: { title: "Placa de ACM com letras", description: "Base em ACM com letras recortadas em PVC ou produzidas em impressão 3D, iluminação, máquinas e montagem." },
  caixa_expositor: { title: "Caixas e expositores", description: "MDF, acrílico ou PVC com plano de corte, tampa, divisórias, prateleiras, máquina, ferragens e montagem." },
  envelopamento: { title: "Plotagem / envelopamento", description: "Vinil, laminação, complexidade, remoção, arte e aplicação." },
  impressao_rapida: { title: "Impressão rápida em papel", description: "Aproveitamento por folha, cliques, acerto e acabamentos." },
  letra_caixa: { title: "Letra-caixa", description: "Maciça, caixa fechada, LED frontal, retroiluminada (halo) ou 3D — com texto automático, fundo, pintura, gabarito e fixação." },
  medalha: { title: "Medalhas personalizadas", description: "Aproveitamento da chapa, corte e gravação a laser, fita, adesivo e montagem." },
  neon_led: { title: "Neon LED 2ª geração", description: "Base em PVC ou acrílico, metragem da mangueira, potência, fontes, elétrica, corte e instalação." },
  impressao_3d: { title: "Impressão 3D", description: "Filamento por quilo, peso do fatiador, suportes, tempo de máquina, modelagem e pós-processamento." },
  totem: { title: "Totem personalizado", description: "Estrutura, faces simples ou duplas, pintura, fixação, base, fundação, elétrica e acabamento gráfico." },
  luminoso_backlight: { title: "Luminoso / caixa de luz", description: "Estrutura metálica, face em lona backlight, acrílico leitoso ou ACM vazado, módulos LED, fonte 12V e elétrica." },
  trofeu: { title: "Troféu personalizado", description: "Corpo e base em acrílico ou MDF, gravação a laser, aplique espelhado ou UV, corte e montagem." },
  cavalete: { title: "Cavalete dupla face", description: "Estrutura fabricada ou pronta, 2 chapas rígidas, 2 faces de adesivo, ferragens e aplicação." },
  wind_banner: { title: "Wind banner / flag banner", description: "Tecido dupla ou simples face, haste, base de água/ferro/estaca, costura e sublimação." },
  vitrine_vidro: { title: "Aplicação em vidro / vitrine", description: "Perfurado, jateado, impresso ou recorte com remoção de adesivo antigo, trabalho em altura e deslocamento." },
};

type LetterPreset = {
  id: string;
  label: string;
  hint: string;
  patch: Record<string, string | boolean>;
};

const LETTER_PRESETS: LetterPreset[] = [
  {
    id: "acrilico_led_frontal",
    label: "Acrílico + LED frontal",
    hint: "Face translúcida, retorno 60 mm, LED 55% e pinos",
    patch: { letterConstruction: "iluminada_frontal", depthMm: "60", letterPerimeterFactor: "1.75", letterFillFactor: "0.55", illuminated: true, paintIncluded: false, fixingType: "Pinos + gabarito", pinsPerLetter: "3", templateIncluded: true },
  },
  {
    id: "inox_halo",
    label: "Inox / ACM retroiluminado (Halo)",
    hint: "Face opaca, retorno 50 mm, LED traseiro e afastadores",
    patch: { letterConstruction: "retroiluminada_halo", depthMm: "50", letterPerimeterFactor: "1.75", letterFillFactor: "0.55", illuminated: true, paintIncluded: false, fixingType: "Espaçadores", pinsPerLetter: "3", templateIncluded: true },
  },
  {
    id: "galvanizado_pintado",
    label: "Galvanizado pintado sem luz",
    hint: "Caixa fechada 40 mm com pintura PU e pinos",
    patch: { letterConstruction: "face_retorno", depthMm: "40", letterPerimeterFactor: "1.75", illuminated: false, paintIncluded: true, fixingType: "Pinos + gabarito", pinsPerLetter: "3", templateIncluded: true },
  },
  {
    id: "pvc_macico",
    label: "PVC / Acrílico maciço",
    hint: "Recorte sem lateral, fita VHB e gabarito",
    patch: { letterConstruction: "solida", depthMm: "0", illuminated: false, paintIncluded: false, fixingType: "Fita dupla face", templateIncluded: true },
  },
  {
    id: "letra_3d_led",
    label: "Letra 3D c/ LED",
    hint: "Impressão 3D 40 mm, LED e fita dupla face",
    patch: { letterConstruction: "impressao_3d", depthMm: "40", letterPerimeterFactor: "1.75", letterFillFactor: "0.55", illuminated: true, paintIncluded: false, fixingType: "Fita dupla face", templateIncluded: false },
  },
];

type Common = { quantity: string; laborMinutes: string; machineMinutes: string; installationCost: string; installationEquipmentType?: "nenhum" | "escada" | "andaime" | "plataforma" | "munck"; installationEquipmentCost?: string; installationTravelCost?: string; installationMarginPercent?: string; desiredMarginPercent: string; invoiceIncluded: boolean; invoicePercent: string; commissionIncluded: boolean; commissionPercent: string };
type AppliqueDraft = { id: string; label: string; materialId: string; widthMm: string; heightMm: string; quantity: string };
type VinylDraft = { id: string; materialId: string; lengthM: string };
type InitialSpecialProject = { totalCost?: number; projectInput?: Partial<SpecialProjectInput>; projectMetrics?: Record<string, string | number | boolean>; specialProjectKind?: SpecialProjectKind; stockUsages?: Array<{ materialId: string; materialName: string; quantity: number; unit: string; source: string }>; [key: string]: unknown };

function vinylPurpose(item: PricingCatalog["materials"][number]) {
  if (item.vinyl_type) return item.vinyl_type;
  const name = item.name.toLocaleLowerCase("pt-BR");
  if (/m[aá]scara|transfer|application\s*tape/.test(name)) return "mascara";
  if (/lamina[cç][aã]o|laminado|transparente|clear/.test(name)) return "laminacao";
  if (/preto|vermelh|azul|amarel|verde|laranja|rosa|roxo|violeta|cinza|grafite|dourad|prat|cromad|cobre|marrom|bege/.test(name)) return "cor";
  return "imprimivel";
}

function settingsWithCostCenter(catalog: PricingCatalog, machineId: string) {
  if (!catalog.settings) return null;
  const settings = { ...catalog.settings };
  const centers = catalog.costCenters ?? [];
  const machine = catalog.machines.find((item) => item.id === machineId);
  const selectedCenter = centers.find((item) => item.id === machine?.cost_center_id) ?? centers.find((item) => item.is_default);
  if (centers.length && selectedCenter) {
    const totalHours = centers.reduce((sum, item) => sum + Number(item.productive_hours_month), 0);
    const generalMonthly = catalog.fixedCosts.filter((item) => !item.cost_center_id).reduce((sum, item) => sum + Number(item.monthly_amount), 0);
    const specificMonthly = catalog.fixedCosts.filter((item) => item.cost_center_id === selectedCenter.id).reduce((sum, item) => sum + Number(item.monthly_amount), 0);
    settings.overhead_hour = Number(settings.overhead_hour) + generalMonthly / Math.max(totalHours, 1) + specificMonthly / Math.max(Number(selectedCenter.productive_hours_month), 1);
  } else {
    settings.overhead_hour = Number(settings.overhead_hour) + Number(catalog.fixedCostsMonthly || 0) / Math.max(Number(settings.productive_hours_month || 160), 1);
  }
  return settings;
}

const emptySpecialForm = (kind: SpecialProjectKind): Record<string, string | boolean> => ({
  widthMm: kind === "cavalete" ? "600" : kind === "wind_banner" ? "700" : "",
  heightMm: kind === "cavalete" ? "900" : kind === "wind_banner" ? "2500" : "",
  depthMm: kind === "luminoso_backlight" ? "140" : kind === "letra_caixa" ? "40" : "",
  primaryMaterialId: "", secondaryMaterialId: "", tertiaryMaterialId: "", structureMaterialId: "", woodMaterialId: "", ropeMaterialId: "", endCapMaterialId: "", machineId: "", secondaryMachineId: "", machineMinutes: "0", secondaryMachineMinutes: "0", reinforcementSpacingMm: "1000", doubleFrame: false, allowanceMm: kind === "wind_banner" ? "30" : "50", weldingCostPerMeter: "0", paintIncluded: false, paintCost: "0", paintRatePerM2: "0", fixingType: kind === "lona_backdrop" ? "Ilhós em todo o perímetro" : "", fixingMaterialId: "", fixingSpacingMm: "300", fixingQuantity: "", fixingCost: "0", pinsPerLetter: "3", templateIncluded: false, templateCost: "0", complexityFactor: "1.2", wastePercent: kind === "envelopamento" ? "25" : kind === "vitrine_vidro" ? "10" : kind === "placa_aplique" ? "0" : "5", removalHours: "0", designHours: "0", printed: true, vinylCutIncluded: true, transferMaskIncluded: true, batchProduction: ["banner", "faixa", "lona_backdrop", "adesivo_impresso", "adesivo_impresso_recorte", "adesivo_cor", "placa_adesivada"].includes(kind), weedingCost: "0", adhesiveLengthM: "", linearMeterCost: "", printSides: "1", setupSheets: "5", clickCost: "0", finishingCost: "0", applicationCostPerM2: "0", adhesiveSides: "1", letterProduction: "pvc", letterConstruction: "face_retorno", letterText: "", letterFontProportion: "normal", letterCount: "1", letterWidthMm: "", letterHeightMm: "", letterSpacingMm: "3", letterPerimeterFactor: "1.75", letterFillFactor: "0.55", letterBackMaterialId: "", letterLogoIncluded: false, letterLogoWidthMm: "", letterLogoHeightMm: "", vectorTotalPerimeterMm: "", filamentWeightGrams: "", filamentCostPerKg: "", printTimeHours: "", supportWastePercent: "10", modelingHours: "0", perimeterMm: "", illuminated: kind === "luminoso_backlight", plateLightingType: "modules", ledModulesPerM2: "60", ledModuleWatts: "0.72", powerSupplyWatts: "100", powerSupplyUnitCost: "0", neonLengthM: "", neonCostPerMeter: "", neonWattsPerMeter: "8", wiringCost: "0", totemFaces: kind === "luminoso_backlight" ? "1" : "2", foundationCost: "0", basePlateCost: "0", accessDoorCost: "0", electricalCost: "0", dimensionBasis: "externa", boxStyle: "aberta", lidType: "solta", jointType: "sobreposta", verticalDividers: "0", shelves: "0", panelSpacingMm: "4", hardwareCost: "0", extraCost: "0", varnishIncluded: false, varnishRateM2: "10", artIncluded: false, artCost: "0", medalShape: "circular", medalSpacingMm: kind === "trofeu" ? "4" : "3", customPerimeterMm: "", ribbonType: "sem_fita", ribbonLengthM: "0.8", ribbonPrintCostPerMeter: "0", medalPersonalization: "gravacao", engravingCoveragePercent: kind === "trofeu" ? "30" : "35", cutSpeedMmMin: kind === "trofeu" ? "500" : "600", engravingSpeedM2Hour: "0.25", assemblyCostPerUnit: "0", holeDiameterMm: "4",
  luminosoType: "lona_backlight", backPanelCost: "0",
  baseWidthMm: "120", baseDepthMm: "60", trophyBaseLayers: "1", trophyPersonalization: "gravacao",
  cavaleteStructureMode: "fabricar",
  windBannerSides: "2", windBannerBaseType: "agua",
  glassFilmType: "perfurado", heightWorkType: "terreo", travelCost: "0",
});

function restoredSpecialForm(kind: SpecialProjectKind, initial?: InitialSpecialProject | null, dimensions?: { widthMm: string; heightMm: string; depthMm: string }) {
  const restored = emptySpecialForm(kind);
  const input = initial?.projectInput;
  if (input) Object.entries(input).forEach(([key, value]) => {
    if (value === undefined || value === null || Array.isArray(value) || typeof value === "object" || key === "kind" || key === "quantity") return;
    restored[key] = typeof value === "boolean" ? value : String(value);
  });
  if (["banner", "faixa", "lona_backdrop", "adesivo_impresso", "adesivo_impresso_recorte", "adesivo_cor", "placa_adesivada"].includes(kind) && input?.batchProductionConfigured !== true) restored.batchProduction = true;
  if (!restored.widthMm && dimensions?.widthMm) restored.widthMm = dimensions.widthMm;
  if (!restored.heightMm && dimensions?.heightMm) restored.heightMm = dimensions.heightMm;
  if (!restored.depthMm && dimensions?.depthMm) restored.depthMm = dimensions.depthMm;
  const metrics = initial?.projectMetrics ?? {};
  if (!input?.letterCount && (metrics.lettersPerSign || metrics.letters)) restored.letterCount = String(metrics.lettersPerSign || metrics.letters);
  if (!input?.letterConstruction && typeof metrics.construction === "string") {
    const desc = metrics.construction.toLowerCase();
    restored.letterConstruction = desc.includes("sem lateral") || desc.includes("maciça") ? "solida" : desc.includes("halo") || desc.includes("retroiluminada") ? "retroiluminada_halo" : desc.includes("frontal") ? "iluminada_frontal" : desc.includes("3d") ? "impressao_3d" : "face_retorno";
  }
  if (input?.paintIncluded === undefined && typeof metrics.painted === "boolean") restored.paintIncluded = metrics.painted;
  if (!input?.fixingType && typeof metrics.fixing === "string" && metrics.fixing !== "não informado") restored.fixingType = metrics.fixing;
  if (!input?.totemFaces && metrics.faces) restored.totemFaces = String(metrics.faces);
  const usages = initial?.stockUsages ?? [];
  const source = (...names: string[]) => usages.find((usage) => names.includes(usage.source))?.materialId ?? "";
  if (!restored.primaryMaterialId) restored.primaryMaterialId = source("lona-backdrop", "estrutura", "chapa-placa-simples", "base-da-placa", "placa-base", "base-acm", "caixa-paineis", "revestimento", "papel", "faces", "medalhas", "base-neon", "impressao-3d", "estrutura-totem", "estrutura-luminoso", "trofeu-corpo", "cavalete-chapas", "tecido-wind-banner", "vitrine-adesivo");
  if (!restored.secondaryMaterialId) restored.secondaryMaterialId = source("revestimento", "adesivo", "letras-pvc", "letras-3d", "laterais", "fitas", "neon-flex", "faces-totem", "face-luminoso", "trofeu-base", "haste-wind-banner");
  if (!restored.tertiaryMaterialId) restored.tertiaryMaterialId = source("laminacao", "mascara-transferencia", "iluminacao", "iluminacao-letras", "personalizacao", "trofeu-aplique", "base-wind-banner");
  if (!restored.letterBackMaterialId) restored.letterBackMaterialId = source("fundo-letra");
  if (!restored.structureMaterialId) restored.structureMaterialId = source("estrutura-cavalete");
  return restored;
}

export function SpecialProjectConfigurator({ kind, catalog, common, initial, initialDimensions, showInitialResult = true, onChanged, onCalculated, onLaborSuggested }: { kind: SpecialProjectKind; catalog: PricingCatalog; common: Common; initial?: InitialSpecialProject | null; initialDimensions?: { widthMm: string; heightMm: string; depthMm: string }; showInitialResult?: boolean; onChanged?: () => void; onCalculated: (result: SpecialProjectResult, summary: { description: string; material: string; widthMm: string; heightMm: string; depthMm: string; productionNotes: string }) => void; onLaborSuggested: (minutes: number) => void }) {
  const [liveCatalog, setLiveCatalog] = useState(catalog);
  const [catalogRefreshing, setCatalogRefreshing] = useState(false);
  const [form, setForm] = useState<Record<string, string | boolean>>(() => restoredSpecialForm(kind, initial, initialDimensions));
  const [appliques, setAppliques] = useState<AppliqueDraft[]>(() => initial?.projectInput?.appliques?.length ? initial.projectInput.appliques.map((item, index) => ({ id: item.id ?? `aplique-${index + 1}`, label: item.label ?? `Aplique ${index + 1}`, materialId: item.materialId, widthMm: String(item.widthMm), heightMm: String(item.heightMm), quantity: String(item.quantity) })) : [{ id: "aplique-principal", label: "Aplique principal", materialId: "", widthMm: "", heightMm: "", quantity: "1" }]);
  const [additionalVinyls, setAdditionalVinyls] = useState<VinylDraft[]>(() => initial?.projectInput?.additionalVinyls?.map((item, index) => ({ id: item.id ?? `vinyl-${index + 1}`, materialId: item.materialId, lengthM: String(item.lengthM) })) ?? []);
  const [result, setResult] = useState<SpecialProjectResult | null>(() => showInitialResult && initial?.totalCost !== undefined ? initial as unknown as SpecialProjectResult : null);
  const [message, setMessage] = useState("");
  const [vectorPieces, setVectorPieces] = useState<VectorPiece[]>(() => initial?.projectInput?.vectorPieces ?? []);
  const [vectorFileName, setVectorFileName] = useState("");
  const [vectorMeta, setVectorMeta] = useState<{ totalWidthMm: number; totalHeightMm: number; usedPhysicalUnits: boolean; isSingleJoinedBlock: boolean; previewBoxes: SvgPreviewBox[] } | null>(null);
  const set = (key: string, value: string | boolean) => { setForm((current) => ({ ...current, [key]: value })); setResult(null); onChanged?.(); };
  const updateApplique = (id: string, changes: Partial<AppliqueDraft>) => { setAppliques((current) => current.map((item) => item.id === id ? { ...item, ...changes } : item)); setResult(null); onChanged?.(); };
  const addApplique = () => { setAppliques((current) => [...current, { id: `aplique-${Date.now()}`, label: `Aplique ${current.length + 1}`, materialId: "", widthMm: "", heightMm: "", quantity: "1" }]); setResult(null); onChanged?.(); };
  const removeApplique = (id: string) => { setAppliques((current) => current.filter((item) => item.id !== id)); setResult(null); onChanged?.(); };
  const addVinyl = () => { setAdditionalVinyls((current) => [...current, { id: `vinyl-${Date.now()}`, materialId: "", lengthM: "" }]); setResult(null); onChanged?.(); };
  const updateVinyl = (id: string, changes: Partial<VinylDraft>) => { setAdditionalVinyls((current) => current.map((item) => item.id === id ? { ...item, ...changes } : item)); setResult(null); onChanged?.(); };
  const removeVinyl = (id: string) => { setAdditionalVinyls((current) => current.filter((item) => item.id !== id)); setResult(null); onChanged?.(); };
  useEffect(() => setLiveCatalog(catalog), [catalog]);
  const materials = liveCatalog.materials;
  const machines = liveCatalog.machines;
  const material = (id: string) => materials.find((item) => item.id === id);
  const vinyls = useMemo(() => materials.filter((item) => ["rolo", "metro"].includes(item.format) && (item.category === "vinil" || /adesivo|vinil/i.test(item.name))), [materials]);
  const transferMasks = useMemo(() => materials.filter((item) => ["rolo", "metro"].includes(item.format) && vinylPurpose(item) === "mascara"), [materials]);
  const laminates = useMemo(() => materials.filter((item) => ["rolo", "metro"].includes(item.format) && vinylPurpose(item) === "laminacao"), [materials]);
  const printedVinyls = useMemo(() => vinyls.filter((item) => ["imprimivel", "ambos"].includes(vinylPurpose(item))), [vinyls]);
  const colorVinyls = useMemo(() => vinyls.filter((item) => ["imprimivel", "cor", "ambos"].includes(vinylPurpose(item))), [vinyls]);
  const canvases = useMemo(() => materials.filter((item) => ["rolo", "metro"].includes(item.format) && (item.category === "lona" || /lona/i.test(item.name))), [materials]);
  const bannerWoods = useMemo(() => materials.filter((item) => ["barra", "rolo", "metro", "unidade"].includes(item.format) && /madeira|madeirinha|sarrafo|bast[aã]o/i.test(item.name)), [materials]);
  const bannerRopes = useMemo(() => materials.filter((item) => ["rolo", "metro"].includes(item.format) && /corda|cordinha|cord[aã]o/i.test(item.name)), [materials]);
  const bannerEndCaps = useMemo(() => materials.filter((item) => item.format === "unidade" && /ponteira|terminal|acabamento.*madeira/i.test(item.name)), [materials]);
  const engravingObjects = useMemo(() => {
    const type = String(form.engravingItemType || "copo_termico");
    const patterns: Record<string, RegExp> = { copo_termico: /copo|tumbler|t[ée]rmic/i, caneca: /caneca/i, garrafa: /garrafa|squeeze/i, caneta: /caneta/i, chaveiro: /chaveiro/i };
    return materials.filter((item) => item.format === "unidade" && (patterns[type] ? patterns[type].test(item.name) : !["led", "fixacao", "eletrica"].includes(item.category)));
  }, [form.engravingItemType, materials]);
  const sheets = useMemo(() => materials.filter((item) => item.format === "chapa" && ["chapa", "acrilico", "metal", "estrutura"].includes(item.category)), [materials]);
  const structures = useMemo(() => materials.filter((item) => item.format === "barra" && ["estrutura", "metal"].includes(item.category)), [materials]);
  const coatings = useMemo(() => materials.filter((item) => ["rolo", "metro"].includes(item.format) && item.category === "lona" || item.format === "chapa" && ["chapa", "metal", "estrutura", "acrilico"].includes(item.category)), [materials]);
  const returnMaterials = useMemo(() => materials.filter((item) => ["chapa", "rolo", "metro", "barra"].includes(item.format) && ["chapa", "metal", "estrutura", "acrilico"].includes(item.category) && item.category !== "lona"), [materials]);
  const papers = useMemo(() => materials.filter((item) => item.category === "papel" && item.format === "chapa"), [materials]);
  const leds = useMemo(() => materials.filter((item) => item.category === "led" && item.format === "unidade"), [materials]);
  const medalMaterials = useMemo(() => materials.filter((item) => item.format === "chapa" && item.category !== "papel"), [materials]);
  const ribbons = useMemo(() => materials.filter((item) => ["rolo", "metro"].includes(item.format) && (item.category === "tecido" || /fita|cetim|gorgur/i.test(item.name))), [materials]);
  const medalStickers = useMemo(() => materials.filter((item) => ["rolo", "metro"].includes(item.format) && item.category === "vinil"), [materials]);
  const acmSheets = useMemo(() => materials.filter((item) => item.format === "chapa" && /acm/i.test(item.name)), [materials]);
  const pvcSheets = useMemo(() => materials.filter((item) => item.format === "chapa" && /pvc/i.test(item.name)), [materials]);
  const filaments = useMemo(() => materials.filter((item) => item.category === "filamento"), [materials]);
  const neonMaterials = useMemo(() => materials.filter((item) => item.category === "led" && (["rolo", "metro"].includes(item.format) || /neon|mangueira|flex/i.test(item.name))), [materials]);
  const fixingMaterials = useMemo(() => materials.filter((item) => item.category === "fixacao"), [materials]);
  const backdropEyelets = useMemo(() => materials.filter((item) => item.category === "fixacao" || item.category === "acabamento" && /ilh[oó]s/i.test(item.name)), [materials]);
  const windBannerFabrics = useMemo(() => materials.filter((item) => (["rolo", "metro"].includes(item.format) && (["tecido", "lona"].includes(item.category) || /tecido|flag|bandeira|oxford|tactel|microfibra/i.test(item.name))) || (item.format === "unidade" && /wind|bandeira|flag/i.test(item.name))), [materials]);
  const windBannerAccessories = useMemo(() => materials.filter((item) => item.format === "unidade" && !["led", "eletrica", "tinta", "filamento"].includes(item.category)), [materials]);
  const letterMode = String(form.letterConstruction || "face_retorno") as LetterConstruction;
  const letterIsSolid = letterMode === "solida";
  const letterIs3d = letterMode === "impressao_3d";
  const letterHasReturn = !letterIsSolid && !letterIs3d;
  const letterIsIlluminated = letterMode === "iluminada_frontal" || letterMode === "retroiluminada_halo" || (!letterIsSolid && Boolean(form.illuminated));
  const laborEstimate = useMemo(() => estimateLabor({
    kind,
    widthMm: Number(form.widthMm), heightMm: Number(form.heightMm), depthMm: Number(form.depthMm), quantity: Number(common.quantity),
    letterCount: Number(form.letterCount), letterConstruction: letterMode, hasLogo: Boolean(form.letterLogoIncluded), hasBackplate: Boolean(form.letterBackMaterialId), neonLengthM: Number(form.neonLengthM), printTimeHours: Number(form.printTimeHours),
    faces: kind === "wind_banner" ? Number(form.windBannerSides) : Number(form.totemFaces),
    doubleFrame: Boolean(form.doubleFrame), painted: Boolean(form.paintIncluded), illuminated: kind === "letra_caixa" ? letterIsIlluminated : Boolean(form.illuminated), installationIncluded: Number(common.installationCost) > 0, complexityFactor: Number(form.complexityFactor),
    cutIncluded: Boolean(form.vinylCutIncluded),
    removalHours: Number(form.removalHours),
    heightWorkType: String(form.heightWorkType),
    cavaleteStructureMode: String(form.cavaleteStructureMode),
    trophyBaseLayers: Number(form.trophyBaseLayers),
    glassFilmType: String(form.glassFilmType),
  }), [common.installationCost, common.quantity, form, kind, letterIsIlluminated, letterMode]);
  const letterPreview = useMemo(() => {
    if (kind !== "letra_caixa") return null;
    const quantity = Math.max(1, Number(common.quantity) || 1);
    const letters = Math.max(1, Math.round(Number(form.letterCount) || 1));
    const lw = Number(form.letterWidthMm) || Number(form.widthMm) / letters || 0;
    const lh = Number(form.letterHeightMm) || Number(form.heightMm) || 0;
    const hasLogo = Boolean(form.letterLogoIncluded) && Number(form.letterLogoWidthMm) > 0 && Number(form.letterLogoHeightMm) > 0;
    const logoW = hasLogo ? Number(form.letterLogoWidthMm) : 0;
    const logoH = hasLogo ? Number(form.letterLogoHeightMm) : 0;
    const pFactor = Math.max(1, Number(form.letterPerimeterFactor) || 1.75);
    const fill = Math.min(1, Math.max(0.2, Number(form.letterFillFactor) || 0.55));
    const logoPerimMm = hasLogo ? 2 * (logoW + logoH) * 1.45 : 0;
    const vecPerim = Number(form.vectorTotalPerimeterMm) || 0;
    const manualPerim = Number(form.perimeterMm) || 0;
    const perimeterM = vecPerim > 0
      ? (vecPerim + logoPerimMm) / 1000 * quantity
      : manualPerim > 0
        ? (manualPerim * letters + logoPerimMm) / 1000 * quantity
        : (2 * (lw + lh) * pFactor * letters + logoPerimMm) / 1000 * quantity;
    const rectAreaM2 = (lw * lh * letters + (hasLogo ? logoW * logoH : 0)) * quantity / 1e6;
    const litAreaM2 = rectAreaM2 * fill;
    const depthM = (letterIsSolid ? Number(materials.find((m) => m.id === String(form.primaryMaterialId))?.thickness_mm || 10) : Number(form.depthMm) || 0) / 1000;
    const paintedAreaM2 = litAreaM2 + perimeterM * depthM;
    const modules = letterIsIlluminated ? Math.max(letters * quantity + (hasLogo ? quantity : 0), Math.ceil(litAreaM2 * Math.max(Number(form.ledModulesPerM2) || 60, 1))) : 0;
    const watts = modules * (Number(form.ledModuleWatts) || 0.72);
    const psuWatts = Math.max(Number(form.powerSupplyWatts) || 100, 1);
    const supplies = letterIsIlluminated ? Math.max(1, Math.ceil(watts / Math.max(psuWatts * 0.8, 1))) : 0;
    const pinsEach = Math.max(1, Math.round(Number(form.pinsPerLetter) || 3));
    const totalPins = (letters * pinsEach + (hasLogo ? Math.max(4, pinsEach) : 0)) * quantity;
    return { perimeterM, paintedAreaM2, litAreaM2, modules, watts, supplies, totalPins, hasExactSvgPerimeter: vecPerim > 0 };
  }, [common.quantity, form.depthMm, form.heightMm, form.ledModuleWatts, form.ledModulesPerM2, form.letterCount, form.letterFillFactor, form.letterHeightMm, form.letterLogoHeightMm, form.letterLogoIncluded, form.letterLogoWidthMm, form.letterPerimeterFactor, form.letterWidthMm, form.perimeterMm, form.pinsPerLetter, form.powerSupplyWatts, form.primaryMaterialId, form.vectorTotalPerimeterMm, form.widthMm, kind, letterIsIlluminated, letterIsSolid, materials]);

  function applyLetterTextEstimate(overrideText?: string, overrideHeight?: string, overrideProportion?: string) {
    const rawText = (overrideText ?? String(form.letterText || "")).trim();
    const chars = rawText.replace(/\s+/g, "");
    if (!chars.length) {
      setMessage("Digite o texto do letreiro para calcular a quantidade de letras e a largura estimada.");
      return;
    }
    const letterCount = chars.length;
    const spaces = (rawText.match(/\s+/g) ?? []).length;
    const heightMm = Number(overrideHeight ?? (form.letterHeightMm || form.heightMm || 300)) || 300;
    const prop = overrideProportion ?? String(form.letterFontProportion || "normal");
    const ratio = prop === "condensada" ? 0.5 : prop === "larga" ? 0.8 : 0.65;
    const avgLetterW = Math.round(heightMm * ratio);
    const gapBetween = Math.round(avgLetterW * 0.16);
    const spaceWidth = Math.round(avgLetterW * 0.55);
    const logoExtra = Boolean(form.letterLogoIncluded) && Number(form.letterLogoWidthMm) > 0 ? Number(form.letterLogoWidthMm) + Math.round(avgLetterW * 0.5) : 0;
    const estimatedTotalW = Math.round(letterCount * avgLetterW + Math.max(0, letterCount - 1) * gapBetween + spaces * spaceWidth + logoExtra);
    const estimatedTotalH = Math.max(heightMm, Boolean(form.letterLogoIncluded) ? Number(form.letterLogoHeightMm) || 0 : 0);
    setForm((current) => ({
      ...current,
      letterCount: String(letterCount),
      letterHeightMm: String(heightMm),
      letterWidthMm: String(avgLetterW),
      widthMm: String(estimatedTotalW),
      heightMm: String(estimatedTotalH),
    }));
    setMessage("");
    setResult(null);
    onChanged?.();
  }

  function applyLetterPreset(preset: LetterPreset) {
    const nextMode = String(preset.patch.letterConstruction || "face_retorno") as LetterConstruction;
    setForm((current) => ({
      ...current,
      ...preset.patch,
      primaryMaterialId: (nextMode === "impressao_3d") !== (letterMode === "impressao_3d") ? "" : current.primaryMaterialId,
      secondaryMaterialId: nextMode === "solida" || nextMode === "impressao_3d" ? "" : current.secondaryMaterialId,
      machineId: (nextMode === "impressao_3d") !== (letterMode === "impressao_3d") ? "" : current.machineId,
    }));
    setMessage("");
    setResult(null);
    onChanged?.();
  }

  function clearVector() {
    setVectorPieces([]);
    setVectorFileName("");
    setVectorMeta(null);
    setForm((current) => ({ ...current, vectorTotalPerimeterMm: "" }));
    setResult(null);
    onChanged?.();
  }

  function rescaleVectorToForm() {
    if (!vectorPieces.length || !vectorMeta) return;
    const targetW = Number(form.widthMm) || 0;
    const targetH = Number(form.heightMm) || 0;
    if (targetW <= 0 && targetH <= 0) {
      setMessage("Informe a largura ou altura final para reescalar o SVG.");
      return;
    }
    const sx = targetW > 0 && vectorMeta.totalWidthMm > 0 ? targetW / vectorMeta.totalWidthMm : 0;
    const sy = targetH > 0 && vectorMeta.totalHeightMm > 0 ? targetH / vectorMeta.totalHeightMm : 0;
    const factorX = sx || sy;
    const factorY = sy && sx && Math.abs(sx - sy) / Math.max(sx, sy) <= 0.15 ? sy : factorX;
    const meanFactor = (factorX + factorY) / 2;
    const nextPieces = vectorPieces.map((p) => ({
      ...p,
      widthMm: Number((p.widthMm * factorX).toFixed(1)),
      heightMm: Number((p.heightMm * factorY).toFixed(1)),
    }));
    const nextTotalW = Number((vectorMeta.totalWidthMm * factorX).toFixed(1));
    const nextTotalH = Number((vectorMeta.totalHeightMm * factorY).toFixed(1));
    const avgW = Number((nextPieces.reduce((sum, item) => sum + item.widthMm, 0) / nextPieces.length).toFixed(1));
    const avgH = Number((nextPieces.reduce((sum, item) => sum + item.heightMm, 0) / nextPieces.length).toFixed(1));
    const prevPerim = Number(form.vectorTotalPerimeterMm) || 0;
    const nextBoxes = (vectorMeta.previewBoxes ?? []).map((b) => ({
      ...b,
      left: Number((b.left * factorX).toFixed(1)),
      top: Number((b.top * factorY).toFixed(1)),
      width: Number((b.width * factorX).toFixed(1)),
      height: Number((b.height * factorY).toFixed(1)),
    }));
    setVectorPieces(nextPieces);
    setVectorMeta({ ...vectorMeta, totalWidthMm: nextTotalW, totalHeightMm: nextTotalH, previewBoxes: nextBoxes });
    setForm((current) => ({
      ...current,
      widthMm: String(nextTotalW),
      heightMm: String(nextTotalH),
      letterWidthMm: String(avgW),
      letterHeightMm: String(avgH),
      vectorTotalPerimeterMm: prevPerim > 0 ? String(Number((prevPerim * meanFactor).toFixed(1))) : current.vectorTotalPerimeterMm,
    }));
    setMessage("");
    setResult(null);
    onChanged?.();
  }
  const costPerMeter = (item: PricingCatalog["materials"][number]) => item.format === "rolo" && Number(item.length_m) > 0 ? Number(item.package_cost) / Number(item.length_m) : item.format === "metro" ? Number(item.package_cost) / Math.max(Number(item.purchase_quantity), .000001) : null;
  const rollAllowanceAlert = useMemo(() => {
    if (!(["banner", "faixa", "lona_backdrop"] as SpecialProjectKind[]).includes(kind)) return null;
    const item = materials.find((entry) => entry.id === String(form.primaryMaterialId));
    if (!item || !["rolo", "metro"].includes(item.format)) return null;
    const rollW = Number(item.usable_width_mm || item.width_mm || 0);
    const w = Number(form.widthMm || 0);
    const h = Number(form.heightMm || 0);
    const allow = Number(form.allowanceMm || 0);
    if (!rollW || !w || !h || allow <= 0) return null;
    const prodW = kind === "banner" ? w : w + allow * 2;
    const prodH = kind === "faixa" ? h : h + allow * 2;
    const fitRawDirect = w <= rollW && h <= rollW ? (w >= h ? { across: w, advance: h } : { across: h, advance: w }) : w <= rollW ? { across: w, advance: h } : h <= rollW ? { across: h, advance: w } : null;
    const fitProdOptions = [
      { across: prodW, advance: prodH },
      { across: prodH, advance: prodW },
    ].filter((opt) => opt.across <= rollW).sort((a, b) => a.advance - b.advance);
    const fitProd = fitProdOptions[0];
    if (!fitRawDirect || !fitProd) return null;
    if (fitProd.advance > fitRawDirect.advance * 1.35) {
      return {
        rollW,
        allow,
        prodW,
        prodH,
        rawAdvanceM: fitRawDirect.advance / 1000,
        prodAdvanceM: fitProd.advance / 1000,
      };
    }
    return null;
  }, [form.allowanceMm, form.heightMm, form.primaryMaterialId, form.widthMm, kind, materials]);
  const fixingPreview = useMemo(() => {
    const item = materials.find((entry) => entry.id === String(form.fixingMaterialId));
    if (!item || !["rolo", "metro"].includes(item.format)) return null;
    const quantity = Math.max(1, Number(common.quantity) || 1);
    const widthM = Number(form.widthMm) / 1000, heightM = Number(form.heightMm) / 1000;
    if (!widthM || !heightM) return null;
    const multiplier = kind === "estrutura_lona" && Boolean(form.doubleFrame) ? 2 : kind === "totem" || kind === "luminoso_backlight" ? Math.max(1, Math.min(2, Number(form.totemFaces) || (kind === "totem" ? 2 : 1))) : 1;
    const meters = 2 * (widthM + heightM) * quantity * multiplier;
    const rate = item.format === "rolo" && Number(item.length_m) > 0 ? Number(item.package_cost) / Number(item.length_m) : Number(item.package_cost) / Math.max(Number(item.purchase_quantity), .000001);
    return { meters, total: meters * rate, formula: `${multiplier > 1 ? `${multiplier} × ` : ""}2 × (${widthM.toLocaleString("pt-BR")} + ${heightM.toLocaleString("pt-BR")}) × ${quantity}` };
  }, [common.quantity, form.doubleFrame, form.fixingMaterialId, form.heightMm, form.totemFaces, form.widthMm, kind, materials]);
  const select = (name: string, title: string, options: PricingCatalog["materials"], optional = false) => <label>{title}<select value={String(form[name] ?? "")} onChange={(event) => set(name, event.target.value)}><option value="">{optional ? "Não incluir" : "Selecione..."}</option>{options.map((item) => { const meterCost = costPerMeter(item); return <option key={item.id} value={item.id}>{item.name}{["rolo", "metro"].includes(item.format) && (item.usable_width_mm || item.width_mm) ? ` · ${Number(item.usable_width_mm || item.width_mm) / 1000} m` : item.format === "barra" && item.length_m ? ` · barra ${item.length_m} m` : item.format === "chapa" && item.thickness_mm ? ` · ${item.thickness_mm} mm` : ""}{meterCost !== null ? ` · ${currency.format(meterCost)}/m` : ""}</option>; })}</select></label>;
  const number = (name: string, title: string, step = "0.01", suffix = "") => <label>{title}<Input type="number" min="0" step={step} value={String(form[name] ?? "")} onChange={(event) => set(name, event.target.value)}/>{suffix && <small>{suffix}</small>}</label>;
  const help = (text: string) => <div className="special-material-help"><AlertTriangle/><span>{text} <a href="/gestao?secao=precificacao" target="_blank" rel="noreferrer">Abrir Precificação em nova aba <ExternalLink/></a></span></div>;

  async function refreshCatalog(silent = false) {
    setCatalogRefreshing(true); setMessage("");
    try {
      const response = await fetch("/api/gestao/precificacao", { cache: "no-store" });
      const updated = await response.json();
      if (!response.ok) throw new Error(updated.error ?? "Não foi possível atualizar os insumos.");
      setLiveCatalog(updated);
      if (!silent) setMessage(`Cadastro atualizado: ${updated.materials?.length ?? 0} insumo(s) disponível(is).`);
    } catch (error) { setMessage((error as Error).message); }
    finally { setCatalogRefreshing(false); }
  }

  useEffect(() => { void refreshCatalog(true); }, [kind]);

  async function analyzeVector(file?: File) {
    setMessage("");
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".svg")) { setMessage("Envie o vetor no formato SVG. Converta textos em curvas antes de exportar."); return; }
    if (file.size > 5 * 1024 * 1024) { setMessage("O SVG deve ter no máximo 5 MB."); return; }
    try {
      const analyzed = analyzeSvgVectorInBrowser(
        await file.text(),
        Number(form.widthMm) || 0,
        Number(form.heightMm) || 0,
      );
      setVectorPieces(analyzed.pieces);
      setVectorFileName(file.name);
      setVectorMeta({
        totalWidthMm: analyzed.totalWidthMm,
        totalHeightMm: analyzed.totalHeightMm,
        usedPhysicalUnits: analyzed.usedPhysicalUnits,
        isSingleJoinedBlock: analyzed.isSingleJoinedBlock,
        previewBoxes: analyzed.previewBoxes,
      });
      setForm((current) => ({
        ...current,
        widthMm: String(analyzed.totalWidthMm),
        heightMm: String(analyzed.totalHeightMm),
        letterCount: String(analyzed.pieces.length),
        letterWidthMm: String(analyzed.averagePieceWidthMm),
        letterHeightMm: String(analyzed.averagePieceHeightMm),
        vectorTotalPerimeterMm: analyzed.totalPerimeterMm > 0 ? String(analyzed.totalPerimeterMm) : "",
      }));
      setResult(null);
      onChanged?.();
    } catch (error) {
      setMessage((error as Error).message);
      setVectorPieces([]);
      setVectorFileName("");
      setVectorMeta(null);
    }
  }

  function validationIssues() {
    const issues: string[] = [];
    const primary = material(String(form.primaryMaterialId)), secondary = material(String(form.secondaryMaterialId)), tertiary = material(String(form.tertiaryMaterialId)), fixingMaterial = material(String(form.fixingMaterialId));
    const finishingMaterials = [material(String(form.woodMaterialId)), material(String(form.ropeMaterialId)), material(String(form.endCapMaterialId))].filter(Boolean);
    if (Number(form.widthMm) <= 0) issues.push("informe a largura final");
    if (Number(form.heightMm) <= 0) issues.push("informe a altura final");
    if (Number(common.quantity) <= 0) issues.push("informe uma quantidade válida");
    if (!primary && !(kind === "gravacao_laser" && Boolean(form.customerSuppliesMaterial)) && !(kind === "wind_banner" && (Number(form.finishingCost) > 0 || Number(form.hardwareCost) > 0 || Number(form.basePlateCost) > 0))) issues.push(kind === "gravacao_laser" ? "selecione o objeto que será gravado ou marque material fornecido pelo cliente" : kind === "banner" || kind === "faixa" || kind === "lona_backdrop" ? "selecione a lona" : kind === "estrutura_lona" || kind === "totem" || kind === "luminoso_backlight" ? "selecione o metalon/perfil" : kind === "placa_acm_letra_caixa" ? "selecione a chapa de ACM da base" : kind === "caixa_expositor" ? "selecione a chapa da caixa ou expositor" : kind === "placa_simples" || kind === "placa_adesivada" || kind === "placa_aplique" ? "selecione a chapa principal da placa" : kind === "cavalete" ? "selecione a chapa das duas faces do cavalete" : kind === "trofeu" ? "selecione a chapa do corpo do troféu" : kind === "wind_banner" ? "selecione o tecido/kit ou informe os custos diretos de terceirização/haste/base" : kind === "impressao_rapida" ? "selecione o papel" : kind === "letra_caixa" ? "selecione o material das letras" : kind === "medalha" ? "selecione o material da medalha" : kind === "neon_led" ? "selecione a placa-base de PVC ou acrílico" : kind === "impressao_3d" ? "selecione o filamento" : "selecione o vinil/adesivo");
    if (primary && Number(primary.package_cost) <= 0 && !(kind === "gravacao_laser" && Boolean(form.customerSuppliesMaterial)) && !(kind === "envelopamento" && Number(form.linearMeterCost) > 0) && !((kind === "impressao_3d" || (kind === "letra_caixa" && letterIs3d)) && Number(form.filamentCostPerKg) > 0)) issues.push(`informe o custo de “${primary.name}” no cadastro do insumo`);
    if (kind === "envelopamento" && primary && (primary.format === "rolo" && !Number(primary.length_m) || !Number(primary.usable_width_mm || primary.width_mm))) issues.push(`complete a largura útil${primary.format === "rolo" ? " e o comprimento do rolo" : ""} de “${primary.name}”`);
    if (kind === "banner" || kind === "faixa") {
      if (primary && (!canvases.some((item) => item.id === primary.id))) issues.push("o material principal precisa ser uma lona em rolo ou metro linear");
      if (!String(form.woodMaterialId)) issues.push("selecione a madeirinha do acabamento");
      if (!String(form.ropeMaterialId)) issues.push("selecione a cordinha do acabamento");
      if (!String(form.endCapMaterialId)) issues.push("selecione a ponteira do acabamento");
      if (!String(form.machineId)) issues.push("selecione a impressora para calcular tinta, cabeça, energia e depreciação");
    }
    if (kind === "lona_backdrop") {
      if (primary && !canvases.some((item) => item.id === primary.id)) issues.push("o material principal precisa ser uma lona em rolo ou metro linear");
      if (!String(form.fixingType)) issues.push("escolha o acabamento do backdrop");
      if (!String(form.machineId)) issues.push("selecione a impressora para calcular tinta, cabeça, energia e depreciação");
    }
    if (kind === "adesivo_impresso" || kind === "adesivo_impresso_recorte") {
      if (primary && !printedVinyls.some((item) => item.id === primary.id)) issues.push("selecione um vinil compatível com impressão");
      if (!String(form.machineId)) issues.push("selecione a impressora para calcular tinta, cabeça, energia e depreciação");
      if (kind === "adesivo_impresso_recorte" && !String(form.secondaryMachineId)) issues.push("selecione a plotter para calcular o recorte eletrônico");
      if (kind === "adesivo_impresso_recorte" && Boolean(form.transferMaskIncluded) && !tertiary) issues.push("selecione a máscara de transferência");
    }
    if (kind === "adesivo_cor") {
      if (primary && !colorVinyls.some((item) => item.id === primary.id)) issues.push("selecione um vinil compatível com adesivo na cor");
      if (Boolean(form.vinylCutIncluded) && !String(form.machineId)) issues.push("selecione a plotter para calcular o recorte eletrônico");
      if (Boolean(form.vinylCutIncluded) && Boolean(form.transferMaskIncluded) && !tertiary) issues.push("selecione a máscara de transferência");
      additionalVinyls.forEach((entry, index) => {
        const vinyl = material(entry.materialId);
        if (!vinyl) issues.push(`selecione o adesivo da cor adicional ${index + 1}`);
        if (Number(entry.lengthM) <= 0) issues.push(`informe o consumo em metros da cor adicional ${index + 1}`);
      });
    }
    if (kind === "gravacao_laser") {
      if (primary && primary.format !== "unidade") issues.push("o objeto para gravação precisa estar cadastrado no formato Unidade");
      if (!String(form.machineId)) issues.push("selecione a máquina laser");
      if (String(form.machineId) && machines.find((item) => item.id === String(form.machineId))?.machine_type !== "laser") issues.push("a máquina selecionada precisa ser do tipo Laser");
      if (Number(form.machineMinutes) <= 0) issues.push("informe o tempo de gravação por unidade");
    }
    if (kind === "estrutura_lona") {
      if (!secondary) issues.push("selecione o revestimento: lona, ACM ou chapa galvanizada");
      if (primary && !Number(primary.length_m)) issues.push(`informe o comprimento da barra “${primary.name}”`);
    }
    if (kind === "placa_simples") {
      if (primary && primary.format !== "chapa") issues.push("a chapa da placa precisa estar cadastrada com formato Chapa");
      if (String(form.machineId) && Number(form.machineMinutes) <= 0) issues.push("informe o tempo de corte/acabamento da chapa");
    }
    if (kind === "placa_adesivada") {
      if (primary && primary.format !== "chapa") issues.push("a base da placa precisa estar cadastrada como chapa");
      if (!secondary) issues.push("selecione o adesivo que será aplicado na chapa");
      if (secondary && (!(["rolo", "metro"].includes(secondary.format)) || secondary.category !== "vinil")) issues.push("o adesivo precisa estar cadastrado como Vinil em formato Rolo ou Metro linear");
      if (secondary && !Number(secondary.usable_width_mm || secondary.width_mm)) issues.push(`informe a largura útil do adesivo “${secondary.name}”`);
      if (Boolean(form.printed) && !String(form.machineId)) issues.push("selecione a impressora para incluir tinta, cabeça, energia e depreciação");
      if (!Boolean(form.printed) && Boolean(form.vinylCutIncluded) && !String(form.machineId)) issues.push("selecione a plotter para calcular o recorte do adesivo de cor");
      if (!Boolean(form.printed) && Boolean(form.vinylCutIncluded) && Boolean(form.transferMaskIncluded) && !tertiary) issues.push("selecione a máscara de transferência usada no adesivo recortado");
      if (tertiary && !Number(tertiary.usable_width_mm || tertiary.width_mm)) issues.push(`informe a largura útil de “${tertiary.name}”`);
      if (!Boolean(form.printed)) additionalVinyls.forEach((entry, index) => {
        const vinyl = material(entry.materialId);
        if (!vinyl) issues.push(`selecione o adesivo da cor adicional ${index + 1}`);
        if (Number(entry.lengthM) <= 0) issues.push(`informe o consumo em metros da cor adicional ${index + 1}`);
        if (vinyl && Number(vinyl.package_cost) <= 0) issues.push(`informe o custo de “${vinyl.name}” no cadastro do insumo`);
      });
      if (String(form.secondaryMachineId) && Number(form.secondaryMachineMinutes) <= 0) issues.push("informe o tempo de corte/acabamento da chapa");
    }
    if (kind === "placa_aplique") {
      if (primary && primary.format !== "chapa") issues.push("a placa principal precisa estar cadastrada como chapa");
      if (!appliques.length) issues.push("adicione ao menos um aplique");
      appliques.forEach((applique, index) => {
        const appliqueMaterial = material(applique.materialId);
        if (!appliqueMaterial) issues.push(`selecione o material do aplique ${index + 1}`);
        if (appliqueMaterial && appliqueMaterial.format !== "chapa") issues.push(`o material do aplique ${index + 1} precisa estar cadastrado como chapa`);
        if (appliqueMaterial && Number(appliqueMaterial.package_cost) <= 0) issues.push(`informe o custo de “${appliqueMaterial.name}” no cadastro do insumo`);
        if (Number(applique.widthMm) <= 0 || Number(applique.heightMm) <= 0) issues.push(`informe largura e altura do aplique ${index + 1}`);
        if (Number(applique.quantity) <= 0) issues.push(`informe a quantidade do aplique ${index + 1}`);
      });
      if (String(form.machineId) && Number(form.machineMinutes) <= 0) issues.push("informe o tempo de corte da placa e dos apliques");
      if (Boolean(form.illuminated) && !tertiary) issues.push(String(form.plateLightingType) === "linear" ? "selecione a fita ou mangueira LED usada atrás da placa principal" : "selecione o módulo LED usado atrás da placa principal");
      if (Boolean(form.illuminated) && String(form.plateLightingType) === "linear" && Number(form.neonLengthM) <= 0) issues.push("informe quantos metros de fita ou mangueira LED serão usados atrás da placa");
      if (Boolean(form.illuminated) && String(form.plateLightingType) === "linear" && tertiary && !["rolo", "metro"].includes(tertiary.format) && Number(form.neonCostPerMeter) <= 0) issues.push(`“${tertiary.name}” não está cadastrado por metro; informe seu custo direto em R$/m`);
      if (Boolean(form.illuminated) && Number(form.powerSupplyUnitCost) <= 0) issues.push("informe o custo unitário da fonte do LED");
    }
    if (kind === "placa_acm_letra_caixa") {
      const production = String(form.letterProduction);
      if (primary && (primary.format !== "chapa" || !/acm/i.test(primary.name))) issues.push("a base precisa ser uma chapa de ACM cadastrada");
      if (!secondary) issues.push(production === "3d" ? "selecione o filamento das letras 3D" : "selecione a chapa de PVC das letras");
      if (production === "pvc" && secondary && (secondary.format !== "chapa" || !/pvc/i.test(secondary.name))) issues.push("o material das letras precisa ser uma chapa de PVC");
      if (production === "3d" && secondary && secondary.category !== "filamento") issues.push("o material das letras 3D precisa estar cadastrado como Filamento 3D");
      if (Number(form.letterCount) <= 0) issues.push("informe a quantidade de letras por placa");
      if (Number(form.letterWidthMm) <= 0 || Number(form.letterHeightMm) <= 0) issues.push("informe a largura e a altura média das letras");
      if (production === "3d" && Number(form.depthMm) <= 0) issues.push("informe a profundidade das letras 3D");
      if (production === "3d" && Number(form.filamentWeightGrams) <= 0) issues.push("informe o peso total de filamento indicado pelo fatiador");
      if (!String(form.secondaryMachineId)) issues.push(production === "3d" ? "selecione a impressora 3D" : "selecione a máquina de corte das letras");
      if (String(form.secondaryMachineId) && Number(form.secondaryMachineMinutes) <= 0) issues.push(production === "3d" ? "informe o tempo total de impressão 3D" : "informe o tempo de corte das letras");
      if (String(form.machineId) && Number(form.machineMinutes) <= 0) issues.push("informe o tempo de corte/acabamento da base de ACM");
      if (Boolean(form.illuminated) && !tertiary) issues.push("selecione o módulo LED");
      if (Boolean(form.illuminated) && Number(form.powerSupplyUnitCost) <= 0) issues.push("informe o custo unitário da fonte");
    }
    if (kind === "caixa_expositor") {
      if (primary && primary.format !== "chapa") issues.push("o material da caixa precisa estar cadastrado como chapa");
      if (primary && Number(primary.thickness_mm) <= 0) issues.push(`informe a espessura da chapa “${primary.name}”`);
      if (Number(form.depthMm) <= 0) issues.push("informe a profundidade da caixa ou expositor");
      if (Number(form.panelSpacingMm) < 0) issues.push("informe um espaçamento de corte válido");
      if (String(form.machineId) && Number(form.machineMinutes) <= 0) issues.push("informe o tempo total de corte das peças");
    }
    if (kind === "envelopamento" && Boolean(form.printed) && !String(form.machineId)) issues.push("selecione a impressora para incluir tinta, cabeça, energia e depreciação");
    if (kind === "impressao_rapida" && Number(form.clickCost) <= 0 && !String(form.machineId)) issues.push("informe o custo por clique ou selecione uma máquina");
    if (kind === "letra_caixa") {
      if (letterIs3d) {
        if (primary && primary.category !== "filamento") issues.push("para letra-caixa 3D, selecione um material cadastrado como Filamento 3D");
        if (Number(form.filamentWeightGrams) <= 0) issues.push("informe o peso total de filamento (g) indicado pelo fatiador");
        if (Number(form.printTimeHours) <= 0 && Number(form.machineMinutes) <= 0) issues.push("informe o tempo de impressão 3D");
        if (!String(form.machineId)) issues.push("selecione a impressora 3D");
      } else {
        if (primary && primary.format !== "chapa") issues.push("o material da face precisa estar cadastrado como Chapa");
        if (letterHasReturn && Number(form.depthMm) <= 0) issues.push("informe a profundidade da letra-caixa");
        if (letterHasReturn && !secondary) issues.push("selecione o material da lateral/retorno");
      }
      if (!vectorPieces.length && (Number(form.letterWidthMm) <= 0 || Number(form.letterHeightMm) <= 0)) issues.push("informe a medida média de cada letra, digite o texto ou envie o SVG");
      if (Boolean(form.letterLogoIncluded) && (Number(form.letterLogoWidthMm) <= 0 || Number(form.letterLogoHeightMm) <= 0)) issues.push("informe largura e altura do logotipo/ícone");
      const backMat = material(String(form.letterBackMaterialId));
      if (backMat && backMat.format !== "chapa") issues.push("o fundo/aplique complementar precisa estar cadastrado como Chapa");
      if (backMat && Number(backMat.package_cost) <= 0) issues.push(`informe o custo de “${backMat.name}” no cadastro do insumo`);
      if (letterIsIlluminated && !tertiary) issues.push("selecione o módulo LED");
      if (letterIsIlluminated && Number(form.powerSupplyUnitCost) <= 0) issues.push("informe o custo unitário da fonte 12V");
    }
    if (kind === "neon_led") {
      if (primary && primary.format !== "chapa") issues.push("a base do neon precisa ser uma chapa de PVC ou acrílico");
      if (Number(form.neonLengthM) <= 0) issues.push("informe quantos metros de mangueira neon serão usados");
      if (!secondary && Number(form.neonCostPerMeter) <= 0) issues.push("selecione a mangueira neon ou informe o custo direto por metro");
      if (secondary && !["rolo", "metro"].includes(secondary.format) && Number(form.neonCostPerMeter) <= 0) issues.push(`“${secondary.name}” não está cadastrado por metro; informe o custo direto da mangueira em R$/m`);
      if (Number(form.powerSupplyUnitCost) <= 0) issues.push("informe o custo unitário da fonte");
    }
    if (kind === "impressao_3d") {
      if (primary && primary.category !== "filamento") issues.push("o material precisa estar cadastrado como Filamento 3D");
      if (Number(form.filamentWeightGrams) <= 0) issues.push("informe o peso final da peça indicado pelo fatiador");
      if (Number(form.printTimeHours) <= 0) issues.push("informe o tempo de impressão indicado pelo fatiador");
      if (!String(form.machineId)) issues.push("selecione a impressora 3D");
    }
    if (kind === "totem") {
      if (!secondary) issues.push("selecione o material das faces do totem");
      if (primary && !Number(primary.length_m)) issues.push(`informe o comprimento da barra “${primary.name}”`);
      if (Number(form.depthMm) <= 0) issues.push("informe a profundidade do totem");
    }
    if (kind === "medalha") {
      const personalization = String(form.medalPersonalization);
      const ribbonType = String(form.ribbonType);
      if (primary && primary.format !== "chapa") issues.push("cadastre o material da medalha no formato chapa");
      if (primary && Number(primary.thickness_mm) <= 0) issues.push(`informe a espessura da chapa “${primary.name}”`);
      if (String(form.medalShape) === "personalizada" && Number(form.customPerimeterMm) <= 0) issues.push("informe o perímetro da medalha personalizada");
      if (ribbonType !== "sem_fita" && !secondary) issues.push("selecione a fita da medalha");
      if (ribbonType !== "sem_fita" && Number(form.ribbonLengthM) <= 0) issues.push("informe o comprimento de fita por medalha");
      if (ribbonType === "personalizada" && Number(form.ribbonPrintCostPerMeter) <= 0) issues.push("informe o custo de personalização da fita por metro");
      if (["adesivo", "gravacao_adesivo"].includes(personalization) && !tertiary) issues.push("selecione o adesivo da medalha");
      if (!String(form.machineId)) issues.push("selecione a máquina laser");
      if (Number(form.cutSpeedMmMin) <= 0) issues.push("informe a velocidade de corte da laser");
      if (["gravacao", "gravacao_adesivo"].includes(personalization) && Number(form.engravingSpeedM2Hour) <= 0) issues.push("informe a velocidade de gravação da laser");
    }
    if (kind === "luminoso_backlight") {
      if (primary && !Number(primary.length_m)) issues.push(`informe o comprimento da barra “${primary.name}”`);
      if (!secondary) issues.push("selecione a face luminosa (lona backlight, acrílico leitoso ou ACM)");
      if (Number(form.depthMm) <= 0) issues.push("informe a profundidade da caixa luminosa");
    }
    if (kind === "trofeu") {
      if (primary && primary.format !== "chapa") issues.push("o material do corpo do troféu precisa estar cadastrado como chapa");
      if (secondary && secondary.format !== "chapa") issues.push("o material da base do troféu precisa estar cadastrado como chapa");
      if (["aplique", "gravacao_aplique"].includes(String(form.trophyPersonalization)) && !tertiary) issues.push("selecione a chapa do aplique do troféu");
    }
    if (kind === "cavalete") {
      if (primary && primary.format !== "chapa") issues.push("as faces do cavalete precisam estar cadastradas como chapa");
      if (!secondary) issues.push("selecione o adesivo das duas faces do cavalete");
      if (String(form.cavaleteStructureMode) === "pronto" && Number(form.basePlateCost) <= 0) issues.push("informe o custo unitário do cavalete pronto");
      const structMat = material(String(form.structureMaterialId));
      if (String(form.cavaleteStructureMode) === "fabricar" && structMat && !Number(structMat.length_m)) issues.push(`informe o comprimento da barra “${structMat.name}”`);
    }
    if (kind === "vitrine_vidro") {
      if (primary && !["rolo", "metro"].includes(primary.format)) issues.push("o adesivo para vidro precisa estar cadastrado como Rolo ou Metro linear");
      if (String(form.glassFilmType) === "recorte" && Boolean(form.transferMaskIncluded) && !tertiary) issues.push("selecione a máscara de transferência para o recorte");
    }
    if (secondary && Number(secondary.package_cost) <= 0 && !(kind === "neon_led" && Number(form.neonCostPerMeter) > 0)) issues.push(`informe o custo de “${secondary.name}” no cadastro do insumo`);
    if (tertiary && Number(tertiary.package_cost) <= 0) issues.push(`informe o custo de “${tertiary.name}” no cadastro do insumo`);
    finishingMaterials.forEach((item) => { if (item && Number(item.package_cost) <= 0) issues.push(`informe o custo de “${item.name}” no cadastro do insumo`); });
    if (fixingMaterial && Number(fixingMaterial.package_cost) <= 0) issues.push(`informe o custo de “${fixingMaterial.name}” no cadastro do insumo`);
    if (fixingMaterial?.format === "rolo" && Number(fixingMaterial.length_m) <= 0) issues.push(`informe o comprimento do rolo “${fixingMaterial.name}”`);
    return [...new Set(issues)];
  }

  const issues = validationIssues();

  function calculate() {
    setMessage("");
    try {
      if (issues.length) throw new Error(`Falta completar: ${issues.join("; ")}.`);
      const settings = settingsWithCostCenter(liveCatalog, String(form.machineId));
      if (!settings) throw new Error("Configure as regras de preço antes de calcular.");
      const currentLaborMinutes = Number(common.laborMinutes);
      const previousCalculatedLabor = Number(result?.projectInput?.laborMinutes ?? 0);
      const laborWasAutomatic = Boolean(result) && currentLaborMinutes > 0 && Math.abs(currentLaborMinutes - previousCalculatedLabor) < .01;
      const appliedLaborMinutes = currentLaborMinutes <= 0 || laborWasAutomatic ? laborEstimate.minutes : currentLaborMinutes;
      const scalableProduction = (["banner", "faixa", "lona_backdrop", "adesivo_impresso", "adesivo_impresso_recorte", "adesivo_cor"] as SpecialProjectKind[]).includes(kind);
      const previousInput = result?.projectInput;
      const previousArea = Number(previousInput?.widthMm ?? 0) * Number(previousInput?.heightMm ?? 0) * Number(previousInput?.quantity ?? 0);
      const currentArea = Number(form.widthMm) * Number(form.heightMm) * Number(common.quantity);
      const areaFactor = scalableProduction && previousArea > 0 && currentArea > 0 ? currentArea / previousArea : 1;
      const currentMachineMinutes = Number(form.machineMinutes || common.machineMinutes);
      const currentSecondaryMachineMinutes = Number(form.secondaryMachineMinutes);
      const machineTimeWasTracked = Boolean(result) && currentMachineMinutes > 0 && Math.abs(currentMachineMinutes - Number(previousInput?.machineMinutes ?? 0)) < .01;
      const secondaryTimeWasTracked = Boolean(result) && currentSecondaryMachineMinutes > 0 && Math.abs(currentSecondaryMachineMinutes - Number(previousInput?.secondaryMachineMinutes ?? 0)) < .01;
      const appliedMachineMinutes = machineTimeWasTracked && Math.abs(areaFactor - 1) > .001 ? currentMachineMinutes * areaFactor : currentMachineMinutes;
      const appliedSecondaryMachineMinutes = secondaryTimeWasTracked && Math.abs(areaFactor - 1) > .001 ? currentSecondaryMachineMinutes * areaFactor : currentSecondaryMachineMinutes;
      const calc = calculateSpecialProject({
        kind, quantity: Number(common.quantity), widthMm: Number(form.widthMm), heightMm: Number(form.heightMm), depthMm: Number(form.depthMm), primaryMaterialId: String(form.primaryMaterialId), secondaryMaterialId: String(form.secondaryMaterialId), tertiaryMaterialId: String(form.tertiaryMaterialId), structureMaterialId: String(form.structureMaterialId), woodMaterialId: String(form.woodMaterialId), ropeMaterialId: String(form.ropeMaterialId), endCapMaterialId: String(form.endCapMaterialId), machineId: String(form.machineId), secondaryMachineId: String(form.secondaryMachineId), engravingItemType: String(form.engravingItemType || "copo_termico") as SpecialProjectInput["engravingItemType"], customerSuppliesMaterial: Boolean(form.customerSuppliesMaterial), rotaryEngraving: Boolean(form.rotaryEngraving),
        luminosoType: String(form.luminosoType) as SpecialProjectInput["luminosoType"], backPanelCost: Number(form.backPanelCost),
        baseWidthMm: Number(form.baseWidthMm), baseDepthMm: Number(form.baseDepthMm), trophyBaseLayers: Number(form.trophyBaseLayers), trophyPersonalization: String(form.trophyPersonalization) as SpecialProjectInput["trophyPersonalization"],
        cavaleteStructureMode: String(form.cavaleteStructureMode) as SpecialProjectInput["cavaleteStructureMode"],
        windBannerSides: Number(form.windBannerSides), windBannerBaseType: String(form.windBannerBaseType) as SpecialProjectInput["windBannerBaseType"],
        glassFilmType: String(form.glassFilmType) as SpecialProjectInput["glassFilmType"], heightWorkType: String(form.heightWorkType) as SpecialProjectInput["heightWorkType"], travelCost: Number(form.travelCost),
        laborMinutes: appliedLaborMinutes, machineMinutes: appliedMachineMinutes, secondaryMachineMinutes: appliedSecondaryMachineMinutes, batchProduction: Boolean(form.batchProduction), batchProductionConfigured: true, installationCost: Number(common.installationCost), installationEquipmentType: common.installationEquipmentType || "nenhum", installationEquipmentCost: Number(common.installationEquipmentCost || 0), installationTravelCost: Number(common.installationTravelCost || 0), installationMarginPercent: Number(common.installationMarginPercent || 0), extraCost: Number(form.extraCost), desiredMarginPercent: Number(common.desiredMarginPercent), invoiceIncluded: common.invoiceIncluded, invoicePercent: Number(common.invoicePercent), commissionIncluded: common.commissionIncluded, commissionPercent: Number(common.commissionPercent),
        reinforcementSpacingMm: Number(form.reinforcementSpacingMm), doubleFrame: Boolean(form.doubleFrame), allowanceMm: Number(form.allowanceMm), weldingCostPerMeter: Number(form.weldingCostPerMeter), paintIncluded: Boolean(form.paintIncluded), paintCost: Number(form.paintCost), paintRatePerM2: Number(form.paintRatePerM2), fixingType: String(form.fixingType), fixingMaterialId: String(form.fixingMaterialId), fixingSpacingMm: Number(form.fixingSpacingMm), fixingQuantity: Number(form.fixingQuantity), fixingCost: Number(form.fixingCost), pinsPerLetter: Number(form.pinsPerLetter), templateIncluded: Boolean(form.templateIncluded), templateCost: Number(form.templateCost), complexityFactor: Number(form.complexityFactor), wastePercent: Number(form.wastePercent), removalHours: Number(form.removalHours), designHours: Number(form.designHours), printed: Boolean(form.printed), vinylCutIncluded: Boolean(form.vinylCutIncluded), transferMaskIncluded: Boolean(form.transferMaskIncluded), weedingCost: Number(form.weedingCost), adhesiveLengthM: Number(form.adhesiveLengthM), additionalVinyls: additionalVinyls.map((item) => ({ id: item.id, materialId: item.materialId, lengthM: Number(item.lengthM) })), primaryLinearMeterCost: Number(form.linearMeterCost), printSides: Number(form.printSides), setupSheets: Number(form.setupSheets), clickCost: Number(form.clickCost), finishingCost: Number(form.finishingCost), applicationCostPerM2: Number(form.applicationCostPerM2), adhesiveSides: Number(form.adhesiveSides), appliques: appliques.map((item) => ({ id: item.id, label: item.label, materialId: item.materialId, widthMm: Number(item.widthMm), heightMm: Number(item.heightMm), quantity: Number(item.quantity) })), letterProduction: String(form.letterProduction) as "pvc" | "3d", letterConstruction: letterMode, letterText: String(form.letterText || ""), letterFontProportion: String(form.letterFontProportion || "normal") as "condensada" | "normal" | "larga", letterCount: Number(form.letterCount), letterWidthMm: Number(form.letterWidthMm), letterHeightMm: Number(form.letterHeightMm), letterSpacingMm: Number(form.letterSpacingMm), letterPerimeterFactor: Number(form.letterPerimeterFactor), letterFillFactor: Number(form.letterFillFactor), letterBackMaterialId: String(form.letterBackMaterialId || ""), letterLogoIncluded: Boolean(form.letterLogoIncluded), letterLogoWidthMm: Number(form.letterLogoWidthMm), letterLogoHeightMm: Number(form.letterLogoHeightMm), vectorTotalPerimeterMm: Number(form.vectorTotalPerimeterMm), vectorPieces, filamentWeightGrams: Number(form.filamentWeightGrams), filamentCostPerKg: Number(form.filamentCostPerKg), printTimeHours: Number(form.printTimeHours), supportWastePercent: Number(form.supportWastePercent), modelingHours: Number(form.modelingHours), perimeterMm: Number(form.perimeterMm), illuminated: kind === "letra_caixa" ? letterIsIlluminated : Boolean(form.illuminated), plateLightingType: String(form.plateLightingType) as "modules" | "linear", ledModulesPerM2: Number(form.ledModulesPerM2), ledModuleWatts: Number(form.ledModuleWatts), powerSupplyWatts: Number(form.powerSupplyWatts), powerSupplyUnitCost: Number(form.powerSupplyUnitCost), neonLengthM: Number(form.neonLengthM), neonCostPerMeter: Number(form.neonCostPerMeter), neonWattsPerMeter: Number(form.neonWattsPerMeter), wiringCost: Number(form.wiringCost), totemFaces: Number(form.totemFaces), foundationCost: Number(form.foundationCost), basePlateCost: Number(form.basePlateCost), accessDoorCost: Number(form.accessDoorCost), electricalCost: Number(form.electricalCost), dimensionBasis: String(form.dimensionBasis) as "externa" | "interna", boxStyle: String(form.boxStyle) as "aberta" | "fechada" | "com_tampa", lidType: String(form.lidType) as "solta" | "articulada" | "correr", jointType: String(form.jointType) as "sobreposta" | "entre_laterais", verticalDividers: Number(form.verticalDividers), shelves: Number(form.shelves), panelSpacingMm: Number(form.panelSpacingMm), hardwareCost: Number(form.hardwareCost), varnishIncluded: Boolean(form.varnishIncluded), varnishRateM2: Number(form.varnishRateM2), artIncluded: Boolean(form.artIncluded), artCost: Number(form.artCost), medalShape: String(form.medalShape) as "circular" | "retangular" | "personalizada", medalSpacingMm: Number(form.medalSpacingMm), customPerimeterMm: Number(form.customPerimeterMm), ribbonType: String(form.ribbonType) as "sem_fita" | "colorida" | "personalizada", ribbonLengthM: Number(form.ribbonLengthM), ribbonPrintCostPerMeter: Number(form.ribbonPrintCostPerMeter), medalPersonalization: String(form.medalPersonalization) as "sem_personalizacao" | "gravacao" | "adesivo" | "gravacao_adesivo", engravingCoveragePercent: Number(form.engravingCoveragePercent), cutSpeedMmMin: Number(form.cutSpeedMmMin), engravingSpeedM2Hour: Number(form.engravingSpeedM2Hour), assemblyCostPerUnit: Number(form.assemblyCostPerUnit), holeDiameterMm: Number(form.holeDiameterMm),
      }, materials, machines, settings);
      if (currentLaborMinutes <= 0 || laborWasAutomatic) onLaborSuggested(appliedLaborMinutes);
      if (Math.abs(appliedMachineMinutes - currentMachineMinutes) > .01 || Math.abs(appliedSecondaryMachineMinutes - currentSecondaryMachineMinutes) > .01) setForm((current) => ({ ...current, machineMinutes: String(Number(appliedMachineMinutes.toFixed(2))), secondaryMachineMinutes: String(Number(appliedSecondaryMachineMinutes.toFixed(2))) }));
      setResult(calc);
      const primaryName = materialDisplayName(material(String(form.primaryMaterialId))) || "chapa";
      const secondaryName = materialDisplayName(material(String(form.secondaryMaterialId))) || "revestimento";
      const backName = materialDisplayName(material(String(form.letterBackMaterialId)));
      const letterDesc = (() => {
        const signText = String(form.letterText || "").trim();
        const modeTag = letterMode === "solida" ? (backName ? `maciça c/ aplique ${backName}` : "maciça") : letterMode === "iluminada_frontal" ? "LED frontal" : letterMode === "retroiluminada_halo" ? "retroiluminada LED (halo)" : letterMode === "impressao_3d" ? "impressão 3D" : letterIsIlluminated ? "com retorno e LED" : "com retorno";
        const parts = [
          `Letra-caixa${signText ? ` “${signText}”` : ""} em ${primaryName}${letterHasReturn && secondaryName ? ` + retorno ${secondaryName}` : ""}`,
          `${form.letterCount} letra(s)${Boolean(form.letterLogoIncluded) ? " + logotipo" : ""}`,
          `${form.letterHeightMm ? `alt. ${form.letterHeightMm} mm` : `${form.widthMm} × ${form.heightMm} mm`}${!letterIsSolid && Number(form.depthMm) > 0 ? ` · prof. ${form.depthMm} mm` : ""}`,
          modeTag,
          Boolean(form.paintIncluded) ? "com pintura" : "",
          String(form.fixingType || "").trim() ? String(form.fixingType) : "",
          Boolean(form.templateIncluded) ? "com gabarito" : "",
        ].filter(Boolean);
        return parts.join(" · ");
      })();
      const description = kind === "estrutura_lona" ? `Estrutura metálica com ${secondaryName} ${Number(form.widthMm) / 1000} × ${Number(form.heightMm) / 1000} m` : kind === "placa_simples" ? `Placa em ${primaryName} · ${form.widthMm} × ${form.heightMm} mm${String(form.fixingType || "").trim() ? ` · ${form.fixingType}` : ""}` : kind === "placa_adesivada" ? `Placa adesivada em ${primaryName} · ${form.widthMm} × ${form.heightMm} mm` : kind === "placa_aplique" ? `Placa com aplique em ${primaryName}${Boolean(form.illuminated) ? " · placa principal retroiluminada em LED" : ""} · ${form.widthMm} × ${form.heightMm} mm` : kind === "placa_acm_letra_caixa" ? `Placa de ${primaryName} com ${form.letterCount} letra(s) em ${String(form.letterProduction) === "3d" ? "impressão 3D" : "PVC"} · ${form.widthMm} × ${form.heightMm} mm` : kind === "caixa_expositor" ? `${String(form.boxStyle) === "aberta" ? "Caixa aberta" : String(form.boxStyle) === "fechada" ? "Caixa fechada" : "Caixa com tampa"} em ${primaryName} · ${form.widthMm} × ${form.heightMm} × ${form.depthMm} mm` : kind === "envelopamento" ? `Plotagem / envelopamento de ${calc.netAreaM2} m²` : kind === "impressao_rapida" ? `Impressão rápida ${form.widthMm} × ${form.heightMm} mm` : kind === "letra_caixa" ? letterDesc : kind === "neon_led" ? `Neon LED 2ª geração em ${primaryName} · ${form.widthMm} × ${form.heightMm} mm` : kind === "impressao_3d" ? `Impressão 3D · ${common.quantity} peça(s) · ${form.filamentWeightGrams} g por peça` : kind === "totem" ? `Totem ${form.totemFaces} face(s) em ${secondaryName} · ${Number(form.widthMm) / 1000} × ${Number(form.heightMm) / 1000} m` : `Medalha em ${primaryName} ${String(form.medalShape) === "circular" ? `Ø ${form.widthMm}` : `${form.widthMm} × ${form.heightMm}`} mm · ${common.quantity} unidade(s)`;
      const engravingTypeLabel = ({ copo_termico: "Copo térmico", caneca: "Caneca", garrafa: "Garrafa / squeeze", caneta: "Caneta", chaveiro: "Chaveiro", placa: "Placa", outro: "Objeto" } as Record<string, string>)[String(form.engravingItemType || "copo_termico")];
      const baseDescription = kind === "banner" ? `Banner em ${primaryName} · ${form.widthMm} × ${form.heightMm} mm` : kind === "faixa" ? `Faixa em ${primaryName} · ${form.widthMm} × ${form.heightMm} mm` : kind === "lona_backdrop" ? `Lona backdrop em ${primaryName} · ${form.widthMm} × ${form.heightMm} mm · ${form.fixingType}` : kind === "adesivo_impresso" ? `Adesivo impresso em ${primaryName} · ${form.widthMm} × ${form.heightMm} mm` : kind === "adesivo_impresso_recorte" ? `Adesivo impresso com recorte em ${primaryName} · ${form.widthMm} × ${form.heightMm} mm` : kind === "adesivo_cor" ? `Adesivo na cor ${Boolean(form.vinylCutIncluded) ? "com recorte" : "liso"} em ${primaryName} · ${form.widthMm} × ${form.heightMm} mm` : kind === "gravacao_laser" ? `${engravingTypeLabel} personalizado com gravação a laser · arte ${form.widthMm} × ${form.heightMm} mm` : kind === "luminoso_backlight" ? `Luminoso ${form.totemFaces} face(s) (${String(form.luminosoType) === "acm_vazado" ? "ACM vazado" : String(form.luminosoType) === "acrilico_leitoso" ? "Acrílico leitoso" : "Lona backlight"}) · ${Number(form.widthMm) / 1000} × ${Number(form.heightMm) / 1000} m` : kind === "trofeu" ? `Troféu personalizado em ${primaryName} · ${form.widthMm} × ${form.heightMm} mm` : kind === "cavalete" ? `Cavalete dupla face em ${primaryName} · ${form.widthMm} × ${form.heightMm} mm` : kind === "wind_banner" ? `Wind banner ${String(form.windBannerSides) === "2" ? "dupla face" : "face simples"} · ${Number(form.widthMm) / 1000} × ${Number(form.heightMm) / 1000} m` : kind === "vitrine_vidro" ? `Aplicação em vidro/vitrine (${form.glassFilmType}) · ${form.widthMm} × ${form.heightMm} mm` : description;
      const equipShortLabel: Record<string, string> = { escada: "escada", andaime: "andaime", plataforma: "plataforma elevatória", munck: "caminhão Munck" };
      const hasInstall = Number(common.installationCost) > 0 || Number(common.installationEquipmentCost) > 0 || Number(common.installationTravelCost) > 0;
      const equipTag = common.installationEquipmentType && common.installationEquipmentType !== "nenhum" ? equipShortLabel[common.installationEquipmentType] : "";
      const extraTags = [
        Boolean(form.varnishIncluded) ? "com verniz protetor" : "",
        Boolean(form.artIncluded) && Number(form.artCost) > 0 ? "com desenvolvimento de arte" : "",
        hasInstall ? (equipTag ? `com instalação (${equipTag})` : "com instalação") : "",
      ].filter(Boolean);
      const finalDescription = extraTags.length ? `${baseDescription} · ${extraTags.join(" · ")}` : baseDescription;
      const appliqueMaterials = kind === "placa_aplique" ? appliques.map((item) => materialDisplayName(material(item.materialId))) : [];
      const extraVinylMaterials = kind === "placa_adesivada" ? additionalVinyls.map((item) => materialDisplayName(material(item.materialId))) : [];
      onCalculated(calc, { description: finalDescription, material: [materialDisplayName(material(String(form.primaryMaterialId))), materialDisplayName(material(String(form.secondaryMaterialId))), backName, ...extraVinylMaterials, materialDisplayName(material(String(form.tertiaryMaterialId))), materialDisplayName(material(String(form.structureMaterialId))), materialDisplayName(material(String(form.woodMaterialId))), materialDisplayName(material(String(form.ropeMaterialId))), materialDisplayName(material(String(form.endCapMaterialId))), materialDisplayName(material(String(form.fixingMaterialId))), ...appliqueMaterials].filter(Boolean).join(" + "), widthMm: String(form.widthMm), heightMm: String(form.heightMm), depthMm: String(form.depthMm), productionNotes: `${labels[kind].title}: ${calc.materialUsage}. ${Object.entries(calc.projectMetrics).map(([key, value]) => `${key}: ${value}`).join("; ")}` });
    } catch (error) { setMessage((error as Error).message); }
  }

  return <div className="special-configurator">
    <header className="special-configurator-head"><span className="special-configurator-icon"><Calculator/></span><div><small>CONFIGURADOR TÉCNICO</small><b>{labels[kind].title}</b><p>{labels[kind].description}</p></div><span className="special-quantity">{common.quantity || 0} item(ns)</span></header>

    <section className="special-step">
      <div className="special-step-title"><span>01</span><div><b>Medidas do projeto</b><small>Informe as dimensões finais; sobras e perdas são calculadas depois.</small></div></div>
      <div className="special-fields">
        {kind === "envelopamento" && <label className="wide">Estimativa inicial do veículo<select defaultValue="" onChange={(event) => { const area = Number(event.target.value); if (area) { set("widthMm", "1000"); set("heightMm", String(area * 1000)); } }}><option value="">Medidas próprias / por painel</option><option value="18">Carro compacto · estimativa 18 m²</option><option value="22">Sedã médio · estimativa 22 m²</option><option value="27">SUV / picape · estimativa 27 m²</option><option value="38">Van · estimativa 38 m²</option></select><small>Estimativa editável. Confirme as medidas dos painéis antes de fechar.</small></label>}
        {kind === "wind_banner" && <label className="wide">Tamanho padrão do wind banner<select defaultValue="" onChange={(event) => { const [width, height] = event.target.value.split("x"); if (width && height) { set("widthMm", width); set("heightMm", height); } }}><option value="">Medida personalizada</option><option value="650x2000">P — 0,65 × 2,00 m</option><option value="700x2500">M — 0,70 × 2,50 m (mais vendido)</option><option value="750x3000">G — 0,75 × 3,00 m</option><option value="800x4000">GG — 0,80 × 4,00 m</option></select></label>}
        {kind === "luminoso_backlight" && <label className="wide">Tipo de frente do luminoso<select value={String(form.luminosoType)} onChange={(event) => set("luminosoType", event.target.value)}><option value="lona_backlight">Lona backlight impressa</option><option value="acrilico_leitoso">Acrílico leitoso + adesivo/recorte</option><option value="acm_vazado">ACM vazado com acrílico difusor por trás</option></select></label>}
        {kind === "cavalete" && <label className="wide">Estrutura do cavalete<select value={String(form.cavaleteStructureMode)} onChange={(event) => set("cavaleteStructureMode", event.target.value)}><option value="fabricar">Fabricar estrutura em metalon / madeira</option><option value="pronto">Usar cavalete pronto comprado</option></select></label>}
        {kind === "vitrine_vidro" && <>
          <label>Tipo de filme / adesivo no vidro<select value={String(form.glassFilmType)} onChange={(event) => { set("glassFilmType", event.target.value); set("secondaryMaterialId", ""); set("tertiaryMaterialId", ""); }}><option value="perfurado">Adesivo perfurado (See-Through)</option><option value="jateado">Vinil jateado / privacidade</option><option value="impresso">Vinil impresso / blackout</option><option value="recorte">Recorte eletrônico com máscara</option></select></label>
          <label>Acesso / altura da instalação<select value={String(form.heightWorkType)} onChange={(event) => set("heightWorkType", event.target.value)}><option value="terreo">Térreo — acesso normal</option><option value="escada">Escada — altura média (+30% mão de obra)</option><option value="andaime">Andaime / altura elevada (+65% mão de obra)</option></select></label>
        </>}
        {kind === "impressao_rapida" && <label className="wide">Formato acabado<select defaultValue="" onChange={(event) => { const [width, height] = event.target.value.split("x"); if (width && height) { set("widthMm", width); set("heightMm", height); } }}><option value="">Medida personalizada</option><option value="90x50">Cartão 90 × 50 mm</option><option value="105x148">A6 · 105 × 148 mm</option><option value="148x210">A5 · 148 × 210 mm</option><option value="210x297">A4 · 210 × 297 mm</option><option value="297x420">A3 · 297 × 420 mm</option></select></label>}
        {kind === "gravacao_laser" && <label className="wide">Objeto a personalizar<select value={String(form.engravingItemType || "copo_termico")} onChange={(event) => { set("engravingItemType", event.target.value); set("primaryMaterialId", ""); }}><option value="copo_termico">Copo térmico</option><option value="caneca">Caneca</option><option value="garrafa">Garrafa / squeeze</option><option value="caneta">Caneta</option><option value="chaveiro">Chaveiro</option><option value="placa">Placa pequena</option><option value="outro">Outro objeto</option></select><small>Os insumos compatíveis serão filtrados conforme o tipo escolhido.</small></label>}
        {kind === "medalha" && <label>Formato da medalha<select value={String(form.medalShape)} onChange={(event) => set("medalShape", event.target.value)}><option value="circular">Circular</option><option value="retangular">Retangular / quadrada</option><option value="personalizada">Contorno personalizado</option></select></label>}
        {kind === "medalha" && String(form.medalShape) === "circular" ? <label>Diâmetro (mm)<Input type="number" min="0" step="1" value={String(form.widthMm)} onChange={(event) => { set("widthMm", event.target.value); setForm((current) => ({ ...current, heightMm: event.target.value })); }}/></label> : <>{number("widthMm", kind === "gravacao_laser" ? "Largura da gravação (mm)" : kind === "envelopamento" ? "Largura-base da área (mm)" : kind === "trofeu" ? "Largura do corpo do troféu (mm)" : kind === "cavalete" ? "Largura de cada face (mm)" : "Largura final (mm)", "1")}{number("heightMm", kind === "gravacao_laser" ? "Altura da gravação (mm)" : kind === "envelopamento" ? "Comprimento equivalente (mm)" : kind === "trofeu" ? "Altura do corpo do troféu (mm)" : kind === "cavalete" ? "Altura de cada face (mm)" : "Altura final (mm)", "1")}</>}
        {(kind === "estrutura_lona" || kind === "totem" || kind === "luminoso_backlight") && number("depthMm", kind === "luminoso_backlight" ? "Profundidade da caixa (mm)" : "Profundidade / avanço (mm)", "1")}
        {kind === "trofeu" && <>{number("baseWidthMm", "Largura da base (mm)", "1")}{number("baseDepthMm", "Profundidade da base (mm)", "1")}{number("medalSpacingMm", "Espaço entre peças na chapa (mm)", "0.1")}</>}
        {kind === "caixa_expositor" && <>
          {number("depthMm", "Profundidade (mm)", "1")}
          <label className="wide">Referência das medidas<select value={String(form.dimensionBasis)} onChange={(event) => set("dimensionBasis", event.target.value)}><option value="externa">Medidas externas — tamanho final por fora</option><option value="interna">Medidas internas — espaço útil por dentro</option></select><small>O sistema compensa automaticamente a espessura da chapa para gerar as dimensões externas e internas.</small></label>
        </>}
        {kind === "letra_caixa" && <>
          <div className="wide" style={{ display: "grid", gap: "0.45rem", padding: "0.75rem", borderRadius: "0.75rem", background: "rgba(20, 143, 134, 0.06)", border: "1px solid rgba(20, 143, 134, 0.18)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
              <b style={{ fontSize: "0.82rem", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}><Sparkles style={{ width: 14, height: 14 }}/>Modelos rápidos (1 clique)</b>
              <small style={{ opacity: 0.75 }}>Preenche tipo construtivo, profundidade, LED, pintura, fixação e gabarito.</small>
            </div>
            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
              {LETTER_PRESETS.map((preset) => (
                <Button
                  key={preset.id}
                  type="button"
                  size="sm"
                  variant={letterMode === preset.patch.letterConstruction && Boolean(form.paintIncluded) === Boolean(preset.patch.paintIncluded) && Boolean(form.illuminated) === Boolean(preset.patch.illuminated) ? "secondary" : "outline"}
                  title={preset.hint}
                  onClick={() => applyLetterPreset(preset)}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          </div>
          <label className="wide">Tipo construtivo da letra-caixa
            <select
              value={letterMode}
              onChange={(event) => {
                const next = event.target.value as LetterConstruction;
                setForm((current) => ({
                  ...current,
                  letterConstruction: next,
                  primaryMaterialId: (next === "impressao_3d") !== (letterMode === "impressao_3d") ? "" : current.primaryMaterialId,
                  secondaryMaterialId: next === "solida" || next === "impressao_3d" ? "" : current.secondaryMaterialId,
                  machineId: (next === "impressao_3d") !== (letterMode === "impressao_3d") ? "" : current.machineId,
                  illuminated: next === "iluminada_frontal" || next === "retroiluminada_halo" ? true : next === "solida" ? false : current.illuminated,
                  fixingType: next === "retroiluminada_halo" && !current.fixingType ? "Espaçadores" : current.fixingType,
                }));
                setResult(null);
                onChanged?.();
              }}
            >
              <option value="face_retorno">Caixa fechada sem luz — face + lateral / retorno (galvanizado, inox, alumínio, acrílico)</option>
              <option value="iluminada_frontal">Iluminação frontal em LED — face translúcida + retorno + fundo + LED</option>
              <option value="retroiluminada_halo">Retroiluminada / efeito halo — face opaca + retorno + afastadores + LED</option>
              <option value="solida">Letra maciça / recortada — PVC, acrílico, MDF ou ACM (sem lateral)</option>
              <option value="impressao_3d">Letra-caixa em impressão 3D — filamento + face opcional + LED</option>
            </select>
          </label>
          <label className="wide">Texto do letreiro (opcional — preenche letras e medidas automaticamente)
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
              <Input value={String(form.letterText || "")} onChange={(event) => set("letterText", event.target.value)} placeholder="Ex.: NOME DA EMPRESA" />
              <Button type="button" variant="outline" size="sm" onClick={() => applyLetterTextEstimate()}>Aplicar texto</Button>
            </div>
            <small>Conta automaticamente as letras (ignorando espaços) e estima a largura pela altura e proporção da fonte.</small>
          </label>
          <label>Proporção da fonte
            <select value={String(form.letterFontProportion || "normal")} onChange={(event) => set("letterFontProportion", event.target.value)}>
              <option value="condensada">Condensada / estreita (~50% da altura)</option>
              <option value="normal">Normal (~65% da altura)</option>
              <option value="larga">Larga / bold (~80% da altura)</option>
            </select>
          </label>
          {!letterIsSolid && number("depthMm", "Profundidade da letra (mm)", "1", "Ex.: 30, 40, 50 ou 80 mm.")}
          {number("letterCount", "Quantidade de letras por letreiro", "1")}
          {number("letterHeightMm", "Altura média de cada letra (mm)", "1")}
          {number("letterWidthMm", "Largura média de cada letra (mm)", "1", "Não use aqui a largura do projeto inteiro.")}
          {!letterIs3d && number("letterSpacingMm", "Espaçamento mínimo no encaixe (mm)", "0.1")}
          {!letterIsSolid && <label>Fator de contorno (perímetro real)
            <select value={String(form.letterPerimeterFactor || "1.75")} onChange={(event) => set("letterPerimeterFactor", event.target.value)}>
              <option value="1.5">1,5× — fonte geométrica / bloco simples</option>
              <option value="1.75">1,75× — fonte padrão (recomendado)</option>
              <option value="2.0">2,0× — fonte detalhada / serifada / cursiva</option>
            </select>
            <small>Letras têm contorno maior que um retângulo simples; corrige o consumo da lateral/retorno.</small>
          </label>}
          {!letterIsSolid && number("perimeterMm", "Perímetro manual por letra (mm)", "1", "Opcional. Zero = usa o fator de contorno ou o SVG exato.")}
          <label className="special-check wide"><input type="checkbox" checked={Boolean(form.letterLogoIncluded)} onChange={(event) => set("letterLogoIncluded", event.target.checked)}/><span><b>Incluir logotipo / ícone junto ao letreiro</b><small>Soma o símbolo na chapa, no retorno, no fundo, no LED e nos pinos sem precisar criar outro item.</small></span></label>
          {Boolean(form.letterLogoIncluded) && <>{number("letterLogoWidthMm", "Largura do logotipo / ícone (mm)", "1")}{number("letterLogoHeightMm", "Altura do logotipo / ícone (mm)", "1")}</>}
          <label className="wide vector-upload-field"><span>Arquivo vetorial para pré-encaixe e perímetro exato</span><div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}><FileUp/><input type="file" accept=".svg,image/svg+xml" onChange={(event) => { const file = event.target.files?.[0]; event.currentTarget.value = ""; void analyzeVector(file); }}/><b>{vectorFileName || "Selecionar SVG"}</b>{vectorPieces.length > 0 && vectorMeta && <Button type="button" variant="outline" size="sm" onClick={(event) => { event.preventDefault(); rescaleVectorToForm(); }}><RefreshCw/>Reescalar SVG</Button>}{vectorPieces.length > 0 && <Button type="button" variant="ghost" size="sm" onClick={(event) => { event.preventDefault(); clearVector(); }}><Trash2/>Remover SVG</Button>}</div><small>{vectorPieces.length ? `${vectorPieces.length} elemento(s) separado(s)${vectorMeta ? ` · letreiro ${vectorMeta.totalWidthMm.toLocaleString("pt-BR")} × ${vectorMeta.totalHeightMm.toLocaleString("pt-BR")} mm${vectorMeta.usedPhysicalUnits ? " (escala real do SVG)" : ""}` : ""}${Number(form.vectorTotalPerimeterMm) > 0 ? ` · perímetro exato ${(Number(form.vectorTotalPerimeterMm) / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} m` : ""}.${vectorMeta?.isSingleJoinedBlock ? " Atenção: o vetor é um bloco contínuo (texto cursivo/soldado em peça única)." : " Se alterar a Largura/Altura acima, clique em Reescalar SVG."}` : "Opcional. Converta os textos em curvas. O sistema lê as medidas reais em mm/cm do SVG, separa cada letra mesmo em curvas combinadas, mede o perímetro exato e encaixa nas chapas."}</small></label>
          {vectorMeta && vectorMeta.previewBoxes.length > 0 && vectorMeta.totalWidthMm > 0 && vectorMeta.totalHeightMm > 0 && (() => {
            const pad = Math.max(vectorMeta.totalWidthMm, vectorMeta.totalHeightMm) * 0.04;
            const vbW = vectorMeta.totalWidthMm + pad * 2;
            const vbH = vectorMeta.totalHeightMm + pad * 2;
            const strokeW = Math.max(1.2, Math.max(vbW, vbH) * 0.004);
            const fontSize = Math.max(10, Math.min(vectorMeta.totalHeightMm * 0.22, Math.max(vbW, vbH) * 0.035));
            return (
              <div className="wide" style={{ padding: "0.75rem", borderRadius: "0.75rem", background: "rgba(15, 47, 53, 0.04)", border: "1px solid rgba(15, 47, 53, 0.14)", display: "grid", gap: "0.45rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", fontSize: "0.78rem" }}>
                  <b>Prévia das {vectorMeta.previewBoxes.length} peças separadas do SVG</b>
                  <span style={{ opacity: 0.78 }}>
                    {vectorMeta.totalWidthMm.toLocaleString("pt-BR")} × {vectorMeta.totalHeightMm.toLocaleString("pt-BR")} mm
                    {Number(form.vectorTotalPerimeterMm) > 0 ? ` · perímetro ${(Number(form.vectorTotalPerimeterMm) / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} m` : ""}
                  </span>
                </div>
                <svg
                  viewBox={`${-pad} ${-pad} ${vbW} ${vbH}`}
                  role="img"
                  aria-label="Prévia dos elementos detectados no SVG"
                  style={{ width: "100%", maxHeight: "170px", background: "#ffffff", borderRadius: "0.5rem", border: "1px dashed rgba(15, 47, 53, 0.2)" }}
                >
                  <rect x={0} y={0} width={vectorMeta.totalWidthMm} height={vectorMeta.totalHeightMm} fill="none" stroke="rgba(15, 47, 53, 0.2)" strokeWidth={strokeW} strokeDasharray={`${strokeW * 3} ${strokeW * 2}`}/>
                  {vectorMeta.previewBoxes.map((box) => (
                    <g key={box.label}>
                      <title>{`Peça ${box.label}: ${box.width.toLocaleString("pt-BR")} × ${box.height.toLocaleString("pt-BR")} mm`}</title>
                      <rect
                        x={box.left}
                        y={box.top}
                        width={Math.max(box.width, strokeW * 2)}
                        height={Math.max(box.height, strokeW * 2)}
                        rx={strokeW * 1.5}
                        fill="rgba(20, 143, 134, 0.14)"
                        stroke="#148f86"
                        strokeWidth={strokeW}
                      />
                      {vectorMeta.previewBoxes.length <= 40 && (
                        <text
                          x={box.left + box.width / 2}
                          y={box.top + box.height / 2}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill="#0f3d3a"
                          fontSize={fontSize}
                          fontWeight="700"
                        >
                          {box.label}
                        </text>
                      )}
                    </g>
                  ))}
                </svg>
                <small style={{ opacity: 0.72 }}>Passe o mouse sobre cada retângulo para conferir largura × altura individual em mm.</small>
              </div>
            );
          })()}
        </>}
        {kind === "placa_acm_letra_caixa" && <>{number("letterCount", "Quantidade de letras por placa", "1")}{number("letterWidthMm", "Largura média de cada letra (mm)", "1")}{number("letterHeightMm", "Altura média de cada letra (mm)", "1")}{String(form.letterProduction) === "3d" && number("depthMm", "Profundidade das letras 3D (mm)", "1")}</>}
        {kind === "medalha" && <>{number("medalSpacingMm", "Espaço entre medalhas (mm)", "0.1", "Usado no plano de corte e no aproveitamento da chapa.")}{number("holeDiameterMm", "Furo para fita (mm)", "0.1")}{String(form.medalShape) === "personalizada" && number("customPerimeterMm", "Perímetro do contorno (mm)", "0.1", "Use a medida obtida no arquivo vetorial.")}</>}
      </div>
    </section>

    <section className="special-step">
      <div className="special-step-title"><span>02</span><div><b>Materiais</b><small>Somente insumos tecnicamente compatíveis aparecem em cada lista.</small></div><Button type="button" size="sm" variant="outline" className="special-refresh-catalog" onClick={() => void refreshCatalog()} disabled={catalogRefreshing}><RefreshCw/>{catalogRefreshing ? "Atualizando..." : "Atualizar insumos"}</Button></div>
      <div className="special-fields">
        {kind === "gravacao_laser" && <>
          <label className="special-check wide"><input type="checkbox" checked={Boolean(form.customerSuppliesMaterial)} onChange={(event) => { set("customerSuppliesMaterial", event.target.checked); if (event.target.checked) set("primaryMaterialId", ""); }}/><span><b>Objeto fornecido pelo cliente</b><small>Calcula somente gravação, preparação, mão de obra e acabamento; não baixa o copo do estoque.</small></span></label>
          {!Boolean(form.customerSuppliesMaterial) && select("primaryMaterialId", "Objeto / insumo a gravar", engravingObjects)}
          {!Boolean(form.customerSuppliesMaterial) && !engravingObjects.length && help("Cadastre o objeto no formato Unidade. Para o preset de copo térmico, use “copo” ou “térmico” no nome e informe quantidade e preço de compra.")}
        </>}
        {(kind === "banner" || kind === "faixa") && <>
          {select("primaryMaterialId", "Lona para impressão", canvases)}
          {select("woodMaterialId", kind === "banner" ? "Madeirinha superior e inferior" : "Madeirinha das laterais", bannerWoods)}
          {select("ropeMaterialId", kind === "banner" ? "Cordinha superior" : "Cordinha das laterais", bannerRopes)}
          {select("endCapMaterialId", "Ponteiras (4 por unidade)", bannerEndCaps)}
          {!canvases.length && help("Cadastre a lona na categoria Lona, formato Rolo ou Metro linear, com largura útil, comprimento e preço.")}
          {!bannerWoods.length && help("Cadastre a madeirinha como Barra/perfil, Metro linear ou Unidade e use “madeira”, “madeirinha”, “sarrafo” ou “bastão” no nome.")}
          {!bannerRopes.length && help("Cadastre a cordinha como Rolo ou Metro linear e use “corda”, “cordinha” ou “cordão” no nome.")}
          {!bannerEndCaps.length && help("Cadastre a ponteira no formato Unidade e use “ponteira” no nome do insumo.")}
        </>}
        {kind === "lona_backdrop" && <>
          {select("primaryMaterialId", "Lona para impressão", canvases)}
          {!canvases.length && help("Cadastre a lona na categoria Lona, formato Rolo ou Metro linear, com largura útil, comprimento e preço.")}
          <div className="wide special-dimension-note"><b>Backdrop sem acessórios de banner</b><span>Este projeto não inclui madeirinha, cordinha nem ponteiras. O acabamento é escolhido na próxima etapa.</span></div>
        </>}
        {(kind === "adesivo_impresso" || kind === "adesivo_impresso_recorte") && <>
          {select("primaryMaterialId", "Adesivo para impressão", printedVinyls)}
          {select("secondaryMaterialId", "Laminação protetora / adesivo transparente", laminates, true)}
          {kind === "adesivo_impresso_recorte" && Boolean(form.transferMaskIncluded) && select("tertiaryMaterialId", "Máscara de transferência", transferMasks)}
          {!printedVinyls.length && help("Cadastre o adesivo como Vinil imprimível, formato Rolo ou Metro linear, com largura útil e custo.")}
          {kind === "adesivo_impresso_recorte" && Boolean(form.transferMaskIncluded) && !transferMasks.length && help("Cadastre a máscara como Rolo ou Metro linear, com largura útil e custo por metro.")}
        </>}
        {kind === "adesivo_cor" && <>
          {select("primaryMaterialId", "Adesivo principal / primeira cor", colorVinyls)}
          {Boolean(form.vinylCutIncluded) && Boolean(form.transferMaskIncluded) && select("tertiaryMaterialId", "Máscara de transferência", transferMasks)}
          {!colorVinyls.length && help("Cadastre o material como Vinil, finalidade Adesivo na cor ou Ambos, formato Rolo ou Metro linear, com largura útil e custo por metro.")}
          {Boolean(form.vinylCutIncluded) && Boolean(form.transferMaskIncluded) && !transferMasks.length && help("Cadastre a máscara como Rolo ou Metro linear, com largura útil e custo por metro.")}
          <div className="vinyl-mix-builder wide"><div className="vinyl-mix-head"><div><b>Combinação de cores</b><small>O adesivo principal é calculado automaticamente pelas medidas. Acrescente outras cores somente quando o mesmo trabalho usar mais de um vinil.</small></div><Button type="button" size="sm" variant="outline" onClick={addVinyl}><Plus/>Adicionar cor</Button></div>{additionalVinyls.map((entry, index) => <div className="vinyl-mix-row" key={entry.id}><label>Cor adicional {index + 1}<select value={entry.materialId} onChange={(event) => updateVinyl(entry.id, { materialId: event.target.value })}><option value="">Selecione o adesivo...</option>{colorVinyls.map((item) => <option value={item.id} key={item.id}>{item.name} · {costPerMeter(item) !== null ? `${currency.format(costPerMeter(item)!)}/m` : "sem custo por metro"}</option>)}</select></label><label>Consumo (m)<Input type="number" min="0.01" step="0.01" value={entry.lengthM} onChange={(event) => updateVinyl(entry.id, { lengthM: event.target.value })}/></label><Button type="button" variant="ghost" size="icon" aria-label={`Remover cor adicional ${index + 1}`} onClick={() => removeVinyl(entry.id)}><Trash2/></Button></div>)}</div>
        </>}
        {kind === "estrutura_lona" && <>{select("primaryMaterialId", "Metalon / perfil estrutural", structures)}{select("secondaryMaterialId", "Revestimento da estrutura", coatings)}{!structures.length && help("Cadastre o metalon como categoria Estrutura ou Metal, formato Barra/perfil, com comprimento, seção, espessura, preço e saldo.")}{!coatings.length && help("Cadastre lona como Rolo, ou ACM/galvanizado como Chapa, com dimensões e preço de compra.")}</>}
        {kind === "placa_simples" && <>
          {select("primaryMaterialId", "Chapa (acrílico, PVC, ACM, PS, MDF...)", sheets)}
          {!sheets.length && help("Cadastre acrílico, PVC, PS, ACM ou MDF com formato Chapa, informando largura, altura, espessura e preço.")}
        </>}
        {kind === "placa_adesivada" && <>
          {select("primaryMaterialId", "Chapa / base da placa", sheets)}
          <label>Tipo do adesivo<select value={Boolean(form.printed) ? "impresso" : "cor"} onChange={(event) => { const printed = event.target.value === "impresso"; set("printed", printed); set("secondaryMaterialId", ""); set("machineId", ""); set("tertiaryMaterialId", ""); setAdditionalVinyls([]); if (!printed) { set("vinylCutIncluded", true); set("transferMaskIncluded", true); } }}><option value="impresso">Adesivo impresso</option><option value="cor">Adesivo na cor / recorte eletrônico</option></select></label>
          {select("secondaryMaterialId", Boolean(form.printed) ? "Adesivo para impressão" : "Adesivo principal / primeira cor", Boolean(form.printed) ? printedVinyls : colorVinyls)}
          {Boolean(form.printed) ? select("tertiaryMaterialId", "Laminação protetora / adesivo transparente", laminates, true) : Boolean(form.vinylCutIncluded) && Boolean(form.transferMaskIncluded) ? select("tertiaryMaterialId", "Máscara de transferência", transferMasks) : null}
          {!sheets.length && help("Cadastre PVC, PS, ACM, acrílico, MDF ou galvanizado como Chapa, informando largura, altura, espessura e preço.")}
          {!(Boolean(form.printed) ? printedVinyls : colorVinyls).length && help("Cadastre o material como Vinil, informe sua finalidade e use formato Rolo ou Metro linear, com largura útil e custo por metro. Depois clique em Atualizar insumos.")}
          {!Boolean(form.printed) && Boolean(form.transferMaskIncluded) && !transferMasks.length && help("Cadastre a máscara de transferência como Rolo ou Metro linear. Use “máscara” ou “transfer” no nome e informe a largura útil e o custo.")}
          {!Boolean(form.printed) && <div className="vinyl-mix-builder wide"><div className="vinyl-mix-head"><div><b>Composição com mais de uma cor</b><small>O adesivo principal é calculado automaticamente pela placa. Se souber o consumo real, informe-o abaixo. Acrescente preto, branco, vermelho ou outras cores separadamente.</small></div><Button type="button" size="sm" variant="outline" onClick={addVinyl}><Plus/>Adicionar cor</Button></div><label>Consumo do adesivo principal (m)<Input type="number" min="0" step="0.01" value={String(form.adhesiveLengthM)} onChange={(event) => set("adhesiveLengthM", event.target.value)}/><small>Opcional. Vazio ou zero = cálculo automático pelas medidas da placa.</small></label>{additionalVinyls.map((entry, index) => <div className="vinyl-mix-row" key={entry.id}><label>Cor adicional {index + 1}<select value={entry.materialId} onChange={(event) => updateVinyl(entry.id, { materialId: event.target.value })}><option value="">Selecione o adesivo...</option>{colorVinyls.map((item) => <option value={item.id} key={item.id}>{item.name} · {costPerMeter(item) !== null ? `${currency.format(costPerMeter(item)!)}/m` : "sem custo por metro"}</option>)}</select></label><label>Consumo (m)<Input type="number" min="0.01" step="0.01" value={entry.lengthM} onChange={(event) => updateVinyl(entry.id, { lengthM: event.target.value })}/></label><Button type="button" variant="ghost" size="icon" aria-label={`Remover cor adicional ${index + 1}`} onClick={() => removeVinyl(entry.id)}><Trash2/></Button></div>)}</div>}
        </>}
        {kind === "placa_aplique" && <div className="applique-builder wide">
          <div className="applique-builder-intro"><Layers3/><span><b>Composição em camadas</b><small>Escolha a chapa principal e descreva cada aplique. O sistema calcula cada material separadamente e preserva o valor dos retalhos reaproveitáveis.</small></span></div>
          {select("primaryMaterialId", "Chapa principal / fundo", medalMaterials)}
          {!medalMaterials.length && help("Cadastre MDF, acrílico, PVC, PS, ACM ou outro material rígido como Chapa, com dimensões, espessura e preço.")}
          <div className="applique-list">
            {appliques.map((applique, index) => <article className="applique-card" key={applique.id}>
              <header><span><b>{applique.label || `Aplique ${index + 1}`}</b><small>Camada {index + 1} sobre a placa principal</small></span>{appliques.length > 1 && <Button type="button" variant="ghost" size="icon-sm" aria-label={`Excluir aplique ${index + 1}`} onClick={() => removeApplique(applique.id)}><Trash2/></Button>}</header>
              <div className="applique-fields">
                <label className="wide">Nome / função<Input value={applique.label} onChange={(event) => updateApplique(applique.id, { label: event.target.value })} placeholder="Ex.: pictograma, texto, moldura"/></label>
                <label className="wide">Material do aplique<select value={applique.materialId} onChange={(event) => updateApplique(applique.id, { materialId: event.target.value })}><option value="">Selecione a chapa...</option>{medalMaterials.map((item) => <option key={item.id} value={item.id}>{item.name}{item.thickness_mm ? ` · ${item.thickness_mm} mm` : ""}</option>)}</select></label>
                <label>Largura (mm)<Input type="number" min="0" step="1" value={applique.widthMm} onChange={(event) => updateApplique(applique.id, { widthMm: event.target.value })}/></label>
                <label>Altura (mm)<Input type="number" min="0" step="1" value={applique.heightMm} onChange={(event) => updateApplique(applique.id, { heightMm: event.target.value })}/></label>
                <label>Qtd. por placa<Input type="number" min="1" step="1" value={applique.quantity} onChange={(event) => updateApplique(applique.id, { quantity: event.target.value })}/></label>
              </div>
            </article>)}
          </div>
          <Button type="button" variant="outline" onClick={addApplique}><Plus/>Adicionar outro aplique</Button>
        </div>}
        {kind === "placa_acm_letra_caixa" && <>
          {select("primaryMaterialId", "Chapa de ACM da base", acmSheets)}
          <label>Fabricação das letras<select value={String(form.letterProduction)} onChange={(event) => { set("letterProduction", event.target.value); set("secondaryMaterialId", ""); set("secondaryMachineId", ""); set("secondaryMachineMinutes", "0"); }}><option value="pvc">Letras recortadas em chapa de PVC</option><option value="3d">Letras produzidas em impressão 3D</option></select></label>
          {String(form.letterProduction) === "3d" ? select("secondaryMaterialId", "Filamento das letras", filaments) : select("secondaryMaterialId", "Chapa de PVC das letras", pvcSheets)}
          {!acmSheets.length && help("Cadastre a base com “ACM” no nome, formato Chapa, dimensões, espessura e preço de compra.")}
          {String(form.letterProduction) === "pvc" && !pvcSheets.length && help("Cadastre cada PVC com “PVC” no nome, formato Chapa, dimensões, espessura e preço.")}
          {String(form.letterProduction) === "3d" && !filaments.length && help("Cadastre o material das letras na categoria Filamento 3D, preferencialmente em quilograma.")}
        </>}
        {kind === "caixa_expositor" && <>
          {select("primaryMaterialId", "Chapa e espessura da caixa", medalMaterials)}
          {!medalMaterials.length && help("Cadastre MDF, acrílico, PVC ou outro material rígido no formato Chapa, com largura, altura, espessura e preço de compra.")}
          <div className="wide special-dimension-note"><b>Plano de corte automático</b><span>Frente, fundo, laterais, base, tampa, divisórias e prateleiras serão encaixados individualmente na chapa. O retalho útil não será cobrado como perda integral.</span></div>
        </>}
        {kind === "envelopamento" && <><label>Tipo de adesivo<select value={Boolean(form.printed) ? "impresso" : "cor"} onChange={(event) => { set("printed", event.target.value === "impresso"); set("primaryMaterialId", ""); }}><option value="impresso">Adesivo impresso</option><option value="cor">Adesivo de recorte / cor pronta</option></select></label>{select("primaryMaterialId", "Vinil / adesivo", Boolean(form.printed) ? printedVinyls : colorVinyls)}{select("secondaryMaterialId", "Laminação / adesivo transparente", laminates, true)}{number("linearMeterCost", "Custo por metro neste trabalho", "0.01", "Vazio = preço cadastrado por metro.")}{!(Boolean(form.printed) ? printedVinyls : colorVinyls).length && help("Cadastre o adesivo como Vinil, informe sua finalidade e use formato Rolo ou Metro linear.")}</>}
        {kind === "impressao_rapida" && <>{select("primaryMaterialId", "Papel / folha de impressão", papers)}{!papers.length && help("Cadastre o papel como categoria Papel, formato Chapa/folha, com largura, altura, folhas por pacote e preço.")}</>}
        {kind === "letra_caixa" && <>
          {letterIs3d ? <>
            {select("primaryMaterialId", "Filamento 3D das letras", filaments)}
            {number("filamentCostPerKg", "Custo direto do filamento (R$/kg)", "0.01", "Opcional: substitui o preço cadastrado apenas neste orçamento.")}
            {select("letterBackMaterialId", "Face frontal em acrílico / ACM (opcional)", sheets, true)}
            {!filaments.length && help("Cadastre PLA, PETG, ABS ou ASA na categoria Filamento 3D com preço por kg.")}
          </> : <>
            {select("primaryMaterialId", letterIsSolid ? "Chapa da letra maciça (PVC, acrílico, MDF, ACM)" : letterMode === "iluminada_frontal" ? "Chapa da face translúcida (acrílico leitoso/colorido)" : "Chapa da face (ACM, galvanizado, inox, acrílico)", sheets)}
            {letterHasReturn && select("secondaryMaterialId", "Material da lateral / retorno (chapa, bobina ou perfil)", returnMaterials)}
            {select("letterBackMaterialId", letterIsSolid ? "Aplique frontal opcional (ex.: acrílico espelhado sobre PVC)" : letterMode === "retroiluminada_halo" ? "Tampa traseira em acrílico cristal/leitoso (opcional)" : "Fundo das letras — PVC / galvanizado para LED (opcional)", sheets, true)}
            {!sheets.length && help("Cadastre acrílico, ACM, PVC, PS, MDF ou galvanizado como Chapa, com dimensões, espessura e preço.")}
            {letterHasReturn && !returnMaterials.length && help("Cadastre a lateral como chapa, bobina, metro linear ou barra nas categorias Metal, Chapa, Estrutura ou Acrílico.")}
          </>}
        </>}
        {kind === "neon_led" && <>{select("primaryMaterialId", "Placa-base em PVC ou acrílico", sheets.filter((item) => /pvc|acr[ií]l/i.test(item.name) || ["chapa", "acrilico"].includes(item.category)))}{select("secondaryMaterialId", "Mangueira neon LED cadastrada", neonMaterials, true)}{number("neonCostPerMeter", "Custo direto da mangueira (R$/m)", "0.01", "Opcional para Rolo/Metro. Obrigatório se o insumo foi cadastrado como Unidade; este valor prevalece neste orçamento.")}{material(String(form.secondaryMaterialId)) && !["rolo", "metro"].includes(material(String(form.secondaryMaterialId))!.format) && help("Este neon foi cadastrado como Unidade. Para cálculo e baixa automática de estoque, edite-o para Metro linear ou Rolo. Enquanto isso, informe acima o custo correto por metro.")}{!neonMaterials.length && help("Cadastre a mangueira como categoria LED e formato Rolo ou Metro linear. Insumos com “neon” ou “mangueira” no nome também são reconhecidos.")}</>}
        {kind === "impressao_3d" && <>{select("primaryMaterialId", "Filamento", filaments)}{number("filamentCostPerKg", "Custo direto do filamento (R$/kg)", "0.01", "Opcional: use para uma compra ou cor específica sem alterar o cadastro.")}{!filaments.length && help("Cadastre PLA, PETG, ABS ou outro material na categoria Filamento 3D, com preço e quantidade de compra em kg.")}</>}
        {kind === "totem" && <>{select("primaryMaterialId", "Metalon / perfil estrutural", structures)}{select("secondaryMaterialId", "Material das faces / revestimento", coatings)}{!structures.length && help("Cadastre o perfil como Estrutura ou Metal, formato Barra/perfil, informando comprimento e custo.")}{!coatings.length && help("Cadastre ACM, galvanizado, PVC, acrílico ou lona com dimensões e preço de compra.")}</>}
        {kind === "medalha" && <>
          {select("primaryMaterialId", "Material e espessura da medalha", medalMaterials)}
          <label>Tipo de fita<select value={String(form.ribbonType)} onChange={(event) => { set("ribbonType", event.target.value); if (event.target.value === "sem_fita") set("secondaryMaterialId", ""); }}><option value="sem_fita">Sem fita</option><option value="colorida">Fita colorida lisa</option><option value="personalizada">Fita personalizada</option></select></label>
          {String(form.ribbonType) !== "sem_fita" && <>{select("secondaryMaterialId", "Fita cadastrada", ribbons)}{number("ribbonLengthM", "Fita por medalha (m)", "0.01")}{String(form.ribbonType) === "personalizada" && number("ribbonPrintCostPerMeter", "Personalização da fita (R$/m)")}</>}
          <label>Personalização da medalha<select value={String(form.medalPersonalization)} onChange={(event) => { set("medalPersonalization", event.target.value); if (!["adesivo", "gravacao_adesivo"].includes(event.target.value)) set("tertiaryMaterialId", ""); }}><option value="sem_personalizacao">Sem personalização</option><option value="gravacao">Gravação a laser</option><option value="adesivo">Adesivo aplicado</option><option value="gravacao_adesivo">Gravação + adesivo</option></select></label>
          {["adesivo", "gravacao_adesivo"].includes(String(form.medalPersonalization)) && select("tertiaryMaterialId", "Adesivo da personalização", medalStickers)}
          {!medalMaterials.length && help("Cadastre MDF, acrílico, PS, PVC ou metal como Chapa, informando largura, altura, espessura, quantidade e preço do pacote.")}
          {String(form.ribbonType) !== "sem_fita" && !ribbons.length && help("Cadastre a fita como Rolo ou Metro. Inclua “fita”, “cetim” ou “gorgurão” no nome e informe comprimento e preço.")}
          {["adesivo", "gravacao_adesivo"].includes(String(form.medalPersonalization)) && !medalStickers.length && help("Cadastre o adesivo como categoria Vinil e formato Rolo, com largura útil, comprimento e preço.")}
        </>}
        {kind === "luminoso_backlight" && <>
          {select("primaryMaterialId", "Metalon / perfil da caixa", structures)}
          {select("secondaryMaterialId", String(form.luminosoType) === "lona_backlight" ? "Lona backlight / face luminosa" : String(form.luminosoType) === "acrilico_leitoso" ? "Chapa de acrílico leitoso" : "Chapa de ACM da face", coatings)}
          {select("tertiaryMaterialId", "Módulo LED (opcional — calcula por m²)", leds, true)}
          {!structures.length && help("Cadastre o metalon como categoria Estrutura ou Metal, formato Barra/perfil, com comprimento e preço.")}
          {!coatings.length && help("Cadastre lona backlight como Rolo ou acrílico/ACM como Chapa, com dimensões e preço.")}
          {!leds.length && help("Cadastre o módulo LED como categoria LED, formato Unidade, para o cálculo automático de quantidade e potência.")}
        </>}
        {kind === "trofeu" && <>
          {select("primaryMaterialId", "Chapa do corpo do troféu", medalMaterials)}
          {select("secondaryMaterialId", "Chapa da base (opcional — deixe vazio para base pronta)", medalMaterials, true)}
          <label>Personalização do troféu<select value={String(form.trophyPersonalization)} onChange={(event) => { set("trophyPersonalization", event.target.value); set("tertiaryMaterialId", ""); }}><option value="gravacao">Gravação a laser</option><option value="aplique">Aplique (espelhado / acrílico / MDF)</option><option value="gravacao_aplique">Gravação a laser + aplique</option><option value="uv_adesivo">Impressão UV ou adesivo aplicado</option></select></label>
          {["aplique", "gravacao_aplique"].includes(String(form.trophyPersonalization)) && select("tertiaryMaterialId", "Chapa do aplique", medalMaterials)}
          {String(form.trophyPersonalization) === "uv_adesivo" && select("tertiaryMaterialId", "Adesivo aplicado (opcional se for UV direta)", medalStickers, true)}
          {!medalMaterials.length && help("Cadastre acrílico cristal/espelhado, MDF ou outro rígido no formato Chapa, com dimensões, espessura e preço.")}
        </>}
        {kind === "cavalete" && <>
          {select("primaryMaterialId", "Chapa das 2 faces (PVC, PS, galvanizado ou ACM)", sheets)}
          <label>Tipo de adesivo das faces<select value={Boolean(form.printed) ? "impresso" : "cor"} onChange={(event) => { set("printed", event.target.value === "impresso"); set("secondaryMaterialId", ""); set("tertiaryMaterialId", ""); }}><option value="impresso">Adesivo impresso</option><option value="cor">Adesivo na cor / recorte</option></select></label>
          {select("secondaryMaterialId", Boolean(form.printed) ? "Adesivo para impressão (2 faces)" : "Adesivo de cor (2 faces)", Boolean(form.printed) ? printedVinyls : colorVinyls)}
          {Boolean(form.printed) && select("tertiaryMaterialId", "Laminação protetora (opcional)", laminates, true)}
          {String(form.cavaleteStructureMode) === "fabricar" && select("structureMaterialId", "Metalon / madeira da estrutura (opcional)", structures, true)}
          {!sheets.length && help("Cadastre a chapa das faces (PVC, PS, galvanizado ou ACM) no formato Chapa.")}
          {!(Boolean(form.printed) ? printedVinyls : colorVinyls).length && help("Cadastre o adesivo na categoria Vinil, formato Rolo ou Metro linear.")}
        </>}
        {kind === "wind_banner" && <>
          {select("primaryMaterialId", "Tecido / lona ou kit bandeira (opcional se terceirizar)", windBannerFabrics, true)}
          {select("secondaryMaterialId", "Haste / mastro cadastrado (opcional)", windBannerAccessories, true)}
          {String(form.windBannerBaseType) !== "sem_base" && select("tertiaryMaterialId", "Base cadastrada (opcional)", windBannerAccessories, true)}
          {!windBannerFabrics.length && help("Se você sublima na oficina, cadastre o tecido como Rolo/Metro. Se compra terceirizado, pode deixar vazio e informar o custo direto abaixo.")}
        </>}
        {kind === "vitrine_vidro" && <>
          {select("primaryMaterialId", String(form.glassFilmType) === "perfurado" ? "Adesivo perfurado / vinil" : String(form.glassFilmType) === "jateado" ? "Vinil jateado" : String(form.glassFilmType) === "recorte" ? "Adesivo de cor para recorte" : "Vinil impresso / blackout", String(form.glassFilmType) === "recorte" ? colorVinyls : vinyls)}
          {String(form.glassFilmType) === "impresso" && select("secondaryMaterialId", "Laminação protetora (opcional)", laminates, true)}
          {String(form.glassFilmType) === "recorte" && Boolean(form.transferMaskIncluded) && select("tertiaryMaterialId", "Máscara de transferência", transferMasks)}
          {!vinyls.length && help("Cadastre o adesivo (perfurado, jateado, impresso ou cor) como categoria Vinil, formato Rolo ou Metro linear.")}
        </>}
      </div>
    </section>

    <section className="special-step">
      <div className="special-step-title"><span>03</span><div><b>Fabricação e acabamento</b><small>Inclua processo, perdas, máquina e custos complementares.</small></div></div>
      <div className="special-fields">
        <div className="labor-suggestion wide"><Sparkles/><span><small>ESTIMATIVA INTELIGENTE DE MÃO DE OBRA</small><b>{laborEstimate.minutes} minutos sugeridos</b><p>{laborEstimate.factors.join(" · ")}. O tempo continua editável conforme a experiência real da equipe.</p></span><Button type="button" variant={Number(common.laborMinutes) === laborEstimate.minutes ? "secondary" : "outline"} onClick={() => { setResult(null); onLaborSuggested(laborEstimate.minutes); }}>{Number(common.laborMinutes) === laborEstimate.minutes ? "Sugestão aplicada" : "Usar esta sugestão"}</Button></div>
        {kind === "gravacao_laser" && <>
          <label>Máquina laser<select value={String(form.machineId)} onChange={(event) => set("machineId", event.target.value)}><option value="">Selecione...</option>{machines.filter((item) => item.machine_type === "laser").map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          {number("machineMinutes", "Tempo de gravação por unidade (min)", "0.1", `O sistema multiplica automaticamente pelas ${Number(common.quantity) || 0} unidade(s).`)}
          <label className="special-check"><input type="checkbox" checked={Boolean(form.rotaryEngraving)} onChange={(event) => set("rotaryEngraving", event.target.checked)}/><span><b>Usar eixo rotativo</b><small>Recomendado para copos, canecas e garrafas cilíndricas.</small></span></label>
          {number("finishingCost", "Limpeza, acabamento e embalagem (total)", "0.01")}
        </>}
        {(kind === "banner" || kind === "faixa") && <>
          {number("allowanceMm", kind === "banner" ? "Sobra para madeirinha em cima e embaixo (mm por lado)" : "Sobra para madeirinha nas laterais (mm por lado)", "1")}
          {number("wastePercent", "Perda técnica adicional (%)", "0.1")}
          {number("finishingCost", "Cola, refile ou acabamento adicional", "0.01", "Madeirinhas, cordinha e ponteiras já são calculadas pelos insumos selecionados.")}
          <label>Impressora de grandes formatos<select value={String(form.machineId)} onChange={(event) => set("machineId", event.target.value)}><option value="">Selecione...</option>{machines.filter((item) => item.machine_type === "grandes_formatos").map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          {String(form.machineId) && number("machineMinutes", "Tempo de impressão (min)", "0.1")}
        </>}
        {kind === "lona_backdrop" && <>
          <label className="wide">Acabamento do backdrop<select value={String(form.fixingType)} onChange={(event) => { set("fixingType", event.target.value); if (!/ilhós/i.test(event.target.value)) set("fixingMaterialId", ""); }}><option value="Ilhós em todo o perímetro">Ilhós em todo o perímetro (mais comum)</option><option value="Bainha reforçada com ilhós">Bainha reforçada + ilhós</option><option value="Bainha reforçada">Bainha reforçada, sem ilhós</option><option value="Refile simples">Refile simples</option><option value="Sem acabamento">Sem acabamento</option><option value="Outro acabamento">Outro acabamento</option></select><small>Backdrops normalmente usam ilhós e não levam madeirinha nem cordinha.</small></label>
          {number("allowanceMm", "Sobra para acabamento em todo o perímetro (mm por lado)", "1")}
          {/ilhós/i.test(String(form.fixingType)) && <>
            {select("fixingMaterialId", "Ilhós cadastrado (opcional)", backdropEyelets, true)}
            {String(form.fixingMaterialId) && number("fixingSpacingMm", "Espaçamento entre ilhós (mm)", "1", "O sistema calcula a quantidade ao redor de todo o perímetro.")}
            {String(form.fixingMaterialId) && number("fixingQuantity", "Quantidade manual de ilhós", "1", "Opcional. Deixe vazio para calcular pelo espaçamento.")}
          </>}
          {number("wastePercent", "Perda técnica adicional (%)", "0.1")}
          {number("finishingCost", "Custo adicional do acabamento", "0.01", "Use para bainha, reforço, aplicação dos ilhós ou outro serviço não cadastrado como insumo.")}
          <label>Impressora de grandes formatos<select value={String(form.machineId)} onChange={(event) => set("machineId", event.target.value)}><option value="">Selecione...</option>{machines.filter((item) => item.machine_type === "grandes_formatos").map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          {String(form.machineId) && number("machineMinutes", "Tempo de impressão (min)", "0.1")}
        </>}
        {(kind === "adesivo_impresso" || kind === "adesivo_impresso_recorte") && <>
          {number("wastePercent", "Perda técnica adicional (%)", "0.1")}
          <label>Impressora de grandes formatos<select value={String(form.machineId)} onChange={(event) => set("machineId", event.target.value)}><option value="">Selecione...</option>{machines.filter((item) => item.machine_type === "grandes_formatos").map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          {String(form.machineId) && number("machineMinutes", "Tempo de impressão (min)", "0.1")}
          {kind === "adesivo_impresso_recorte" && <><label>Plotter de recorte<select value={String(form.secondaryMachineId)} onChange={(event) => set("secondaryMachineId", event.target.value)}><option value="">Selecione...</option>{machines.filter((item) => item.machine_type === "plotter").map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>{String(form.secondaryMachineId) && number("secondaryMachineMinutes", "Tempo de recorte (min)", "0.1")}<label className="special-check"><input type="checkbox" checked={Boolean(form.transferMaskIncluded)} onChange={(event) => { set("transferMaskIncluded", event.target.checked); if (!event.target.checked) set("tertiaryMaterialId", ""); }}/><span><b>Usar máscara de transferência</b><small>Para aplicar o adesivo após o recorte e a depilação.</small></span></label>{number("weedingCost", "Depilação e preparação (custo direto)", "0.01")}</>}
          {number("finishingCost", "Refilo, separação e embalagem", "0.01")}
        </>}
        {kind === "adesivo_cor" && <>
          <label>Tipo de fornecimento<select value={Boolean(form.vinylCutIncluded) ? "recorte" : "liso"} onChange={(event) => { const cut = event.target.value === "recorte"; set("vinylCutIncluded", cut); if (!cut) { set("transferMaskIncluded", false); set("tertiaryMaterialId", ""); set("machineId", ""); set("machineMinutes", "0"); } else set("transferMaskIncluded", true); }}><option value="liso">Adesivo na cor liso — somente refile</option><option value="recorte">Adesivo na cor com recorte eletrônico</option></select></label>
          {number("wastePercent", "Perda técnica adicional (%)", "0.1")}
          {Boolean(form.vinylCutIncluded) && <><label>Plotter de recorte<select value={String(form.machineId)} onChange={(event) => set("machineId", event.target.value)}><option value="">Selecione...</option>{machines.filter((item) => item.machine_type === "plotter").map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>{String(form.machineId) && number("machineMinutes", "Tempo de recorte (min)", "0.1")}<label className="special-check"><input type="checkbox" checked={Boolean(form.transferMaskIncluded)} onChange={(event) => { set("transferMaskIncluded", event.target.checked); if (!event.target.checked) set("tertiaryMaterialId", ""); }}/><span><b>Usar máscara de transferência</b><small>Para posicionar e aplicar as partes recortadas.</small></span></label>{number("weedingCost", "Depilação e preparação (custo direto)", "0.01")}</>}
          {number("finishingCost", Boolean(form.vinylCutIncluded) ? "Separação e embalagem" : "Refilo, separação e embalagem", "0.01")}
        </>}
        {rollAllowanceAlert && <div className="wide special-dimension-note"><b>Atenção ao giro na bobina ({rollAllowanceAlert.rollW} mm útil)</b><span>Sem a sobra de {rollAllowanceAlert.allow} mm por lado, o avanço seria de <strong>{rollAllowanceAlert.rawAdvanceM.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} m</strong>. Com a sobra ({rollAllowanceAlert.prodW} × {rollAllowanceAlert.prodH} mm), a peça gira 90° e avança <strong>{rollAllowanceAlert.prodAdvanceM.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} m</strong> lineares. Com <b>Produção agrupada</b> ativa abaixo, o custo cobra somente a área usada + perda (preservando o espaço livre ao lado no RIP).</span></div>}
        {(["banner", "faixa", "lona_backdrop", "adesivo_impresso", "adesivo_impresso_recorte", "adesivo_cor", "placa_adesivada"] as SpecialProjectKind[]).includes(kind) && <label className="special-check wide"><input type="checkbox" checked={Boolean(form.batchProduction)} onChange={(event) => set("batchProduction", event.target.checked)}/><span><b>Produção agrupada com outros trabalhos (RIP / lote compartilhado)</b><small>Recomendado para banners, lonas, adesivos e plaquinhas. Apropria somente a área usada + perda na bobina quando sobra espaço útil ao lado no RIP e distribui o rateio mensal pela fração produtiva ocupada. Desative quando este pedido ocupar a bobina e a oficina de forma exclusiva.</small></span></label>}
        {kind === "estrutura_lona" && <>{number("reinforcementSpacingMm", "Espaçamento das travessas (mm)", "1")}<label className="special-check"><input type="checkbox" checked={Boolean(form.doubleFrame)} onChange={(event) => set("doubleFrame", event.target.checked)}/><span><b>Estrutura dupla / caixa</b><small>Calcula dois quadros e ligações de profundidade.</small></span></label>{["rolo", "metro"].includes(material(String(form.secondaryMaterialId))?.format ?? "") && number("allowanceMm", "Sobra do revestimento por lado (mm)", "1")}{number("weldingCostPerMeter", "Solda/consumíveis por metro", "0.01")}<label className="special-check"><input type="checkbox" checked={Boolean(form.paintIncluded)} onChange={(event) => set("paintIncluded", event.target.checked)}/><span><b>Aplicar fundo / primer e pintura</b><small>O custo pode ser informado somente neste orçamento.</small></span></label>{Boolean(form.paintIncluded) && number("paintCost", "Custo direto da pintura (total)")}<label>Fixação do revestimento<select value={String(form.fixingType)} onChange={(event) => set("fixingType", event.target.value)}><option value="">Não incluir / ainda não definido</option><option value="Fita dupla face">Fita dupla face</option><option value="Parafusos">Parafusos</option><option value="Rebites">Rebites</option><option value="Cola estrutural">Cola estrutural</option><option value="Ilhós e abraçadeiras">Ilhós e abraçadeiras</option><option value="Outro sistema">Outro sistema</option></select></label>{String(form.fixingType) && number("fixingCost", "Custo adicional da fixação", "0.01", "Opcional: use somente para custos que não estejam no insumo cadastrado.")}</>}
        {kind === "placa_adesivada" && <>
          <label>Faces adesivadas<select value={String(form.adhesiveSides)} onChange={(event) => set("adhesiveSides", event.target.value)}><option value="1">Somente frente</option><option value="2">Frente e verso</option></select></label>
          {number("wastePercent", "Perda técnica adicional (%)", "0.1")}
          {number("applicationCostPerM2", "Aplicação do adesivo (R$/m²)", "0.01", "Custo da limpeza, posicionamento e aplicação sobre a chapa.")}
          {number("finishingCost", "Recorte, furos e acabamento")}
          {!Boolean(form.printed) && <label className="special-check"><input type="checkbox" checked={Boolean(form.vinylCutIncluded)} onChange={(event) => { set("vinylCutIncluded", event.target.checked); if (!event.target.checked) { set("transferMaskIncluded", false); set("tertiaryMaterialId", ""); set("machineId", ""); } }}/><span><b>Recorte eletrônico do adesivo</b><small>Inclui plotter, depilação e opção de máscara de transferência.</small></span></label>}
          {!Boolean(form.printed) && Boolean(form.vinylCutIncluded) && <label className="special-check"><input type="checkbox" checked={Boolean(form.transferMaskIncluded)} onChange={(event) => { set("transferMaskIncluded", event.target.checked); if (!event.target.checked) set("tertiaryMaterialId", ""); }}/><span><b>Usar máscara de transferência</b><small>Calculada pela mesma área linear do adesivo recortado.</small></span></label>}
          <label>{Boolean(form.printed) ? "Impressora do adesivo" : "Plotter de recorte"}<select value={String(form.machineId)} onChange={(event) => set("machineId", event.target.value)}><option value="">{!Boolean(form.printed) && !Boolean(form.vinylCutIncluded) ? "Sem recorte" : "Selecione..."}</option>{machines.filter((item) => Boolean(form.printed) ? item.machine_type === "grandes_formatos" : item.machine_type === "plotter").map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          {String(form.machineId) && number("machineMinutes", Boolean(form.printed) ? "Tempo de impressão (min)" : "Tempo de recorte (min)", "0.1")}
          {!Boolean(form.printed) && Boolean(form.vinylCutIncluded) && number("weedingCost", "Depilação + aplicação da máscara (custo total)", "0.01", "Mão de obra específica para retirar o excesso e preparar a aplicação.")}
          <label>Máquina de corte da chapa<select value={String(form.secondaryMachineId)} onChange={(event) => set("secondaryMachineId", event.target.value)}><option value="">Corte manual / sem máquina</option>{machines.filter((item) => ["router_cnc", "laser", "plotter", "acabamento"].includes(item.machine_type)).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          {String(form.secondaryMachineId) && number("secondaryMachineMinutes", "Tempo de corte/acabamento (min)", "0.1")}
        </>}
        {kind === "placa_aplique" && <>
          {number("wastePercent", "Perda técnica / margem de corte (%)", "0.1", "O custo é proporcional ao aproveitamento; o restante da chapa continua disponível como retalho.")}
          <label className="special-check"><input type="checkbox" checked={Boolean(form.illuminated)} onChange={(event) => { set("illuminated", event.target.checked); if (!event.target.checked) set("tertiaryMaterialId", ""); }}/><span><b>Retroiluminação LED atrás da placa principal</b><small>Os apliques permanecem na frente. O sistema calcula os módulos pela área total da placa, além da potência e das fontes.</small></span></label>
          {Boolean(form.illuminated) && <>
            <label>Sistema de iluminação<select value={String(form.plateLightingType)} onChange={(event) => { set("plateLightingType", event.target.value); set("tertiaryMaterialId", ""); }}><option value="modules">Módulos LED por unidade</option><option value="linear">Fita / mangueira neon LED por metro</option></select></label>
            {String(form.plateLightingType) === "linear" ? <>
              {select("tertiaryMaterialId", "Fita / mangueira LED", neonMaterials)}
              {number("neonLengthM", "Comprimento usado atrás da placa (m)", "0.01")}
              {number("neonCostPerMeter", "Substituir custo da mangueira (R$/m)", "0.01", "Opcional: deixe zero para usar o custo por metro do rolo cadastrado.")}
              {number("neonWattsPerMeter", "Consumo da mangueira (W/m)", "0.1")}
              {!neonMaterials.length && help("Cadastre a fita ou mangueira na categoria LED, formato Rolo ou Metro linear, com comprimento e preço.")}
            </> : <>
              {select("tertiaryMaterialId", "Módulo LED", leds)}
              {number("ledModulesPerM2", "Módulos LED por m² de placa", "0.1", "A densidade é aplicada à área total da placa principal retroiluminada.")}
              {number("ledModuleWatts", "Potência por módulo (W)", "0.01")}
              {!leds.length && help("Cadastre o módulo como categoria LED, formato Unidade, com quantidade e preço da embalagem.")}
            </>}
            {number("powerSupplyWatts", "Capacidade de cada fonte (W)", "1")}
            {number("powerSupplyUnitCost", "Custo unitário da fonte")}
            {number("wiringCost", "Fiação, conectores e elétrica")}
          </>}
          {number("finishingCost", Boolean(form.illuminated) ? "Colagem, espaçadores e montagem (total)" : "Colagem, fita e montagem (total)")}
        </>}
        {kind === "placa_acm_letra_caixa" && <>
          {number("wastePercent", "Perda técnica dos materiais (%)", "0.1", "O restante das chapas permanece como retalho reutilizável.")}
          {String(form.letterProduction) === "3d" && number("filamentWeightGrams", "Peso total de filamento por placa (g)", "0.1", "Use o peso informado pelo fatiador da impressão 3D.")}
          <label>Máquina da base de ACM<select value={String(form.machineId)} onChange={(event) => set("machineId", event.target.value)}><option value="">Corte manual / base já cortada</option>{machines.filter((item) => ["router_cnc", "laser", "acabamento"].includes(item.machine_type)).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          {String(form.machineId) && number("machineMinutes", "Tempo da base de ACM (min)", "0.1")}
          <label>{String(form.letterProduction) === "3d" ? "Impressora 3D" : "Máquina de corte das letras"}<select value={String(form.secondaryMachineId)} onChange={(event) => set("secondaryMachineId", event.target.value)}><option value="">Selecione...</option>{machines.filter((item) => String(form.letterProduction) === "3d" ? item.machine_type === "impressora_3d" : ["router_cnc", "laser"].includes(item.machine_type)).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          {String(form.secondaryMachineId) && number("secondaryMachineMinutes", String(form.letterProduction) === "3d" ? "Tempo total de impressão 3D (min)" : "Tempo de corte das letras (min)", "0.1", String(form.letterProduction) === "3d" ? "Use o tempo total informado pelo fatiador." : "Inclua preparação e corte de todas as letras.")}
          <label className="special-check"><input type="checkbox" checked={Boolean(form.illuminated)} onChange={(event) => set("illuminated", event.target.checked)}/><span><b>Iluminação com LED</b><small>Inclui módulos, potência e fontes para as letras.</small></span></label>
          {Boolean(form.illuminated) && <>{select("tertiaryMaterialId", "Módulo LED", leds)}{number("ledModulesPerM2", "Módulos LED por m² de letras", "0.1")}{number("ledModuleWatts", "Potência por módulo (W)", "0.01")}{number("powerSupplyWatts", "Capacidade de cada fonte (W)", "1")}{number("powerSupplyUnitCost", "Custo unitário da fonte")}{!leds.length && help("Cadastre o módulo como categoria LED, formato Unidade, com quantidade e preço da embalagem.")}</>}
          {number("finishingCost", "Montagem das letras no ACM (total)", "0.01", "Colagem, espaçadores, gabarito, elétrica e acabamento.")}
        </>}
        {kind === "caixa_expositor" && <>
          <label>Modelo da caixa<select value={String(form.boxStyle)} onChange={(event) => set("boxStyle", event.target.value)}><option value="aberta">Aberta em cima</option><option value="fechada">Fechada — topo fixo</option><option value="com_tampa">Com tampa móvel</option></select></label>
          {String(form.boxStyle) === "com_tampa" && <label>Tipo de tampa<select value={String(form.lidType)} onChange={(event) => set("lidType", event.target.value)}><option value="solta">Tampa solta / encaixada</option><option value="articulada">Tampa articulada</option><option value="correr">Tampa de correr</option></select></label>}
          <label>Construção dos painéis<select value={String(form.jointType)} onChange={(event) => set("jointType", event.target.value)}><option value="sobreposta">Frente e fundo sobrepostos às laterais</option><option value="entre_laterais">Frente e fundo entre as laterais</option></select></label>
          {number("verticalDividers", "Divisórias verticais", "1")}
          {number("shelves", "Prateleiras internas", "1")}
          {number("panelSpacingMm", "Espaçamento entre cortes (mm)", "0.1", "Folga considerada no encaixe de todas as peças na chapa.")}
          {number("wastePercent", "Perda técnica adicional (%)", "0.1", "Aplicada apenas à área apropriada; o retalho restante continua reutilizável.")}
          {number("hardwareCost", "Ferragens e acessórios (total)", "0.01", "Dobradiças, fechos, puxadores, corrediças ou pés.")}
          {number("finishingCost", "Cola, montagem e acabamento (total)", "0.01")}
        </>}
        {kind === "envelopamento" && <><label>Complexidade<select value={String(form.complexityFactor)} onChange={(event) => set("complexityFactor", event.target.value)}><option value="1">Superfície plana</option><option value="1.2">Curvas moderadas</option><option value="1.4">Para-choques / vincos complexos</option></select></label>{number("wastePercent", "Perda técnica (%)", "0.1")}{number("removalHours", "Remoção anterior (horas)", "0.1")}{number("designHours", "Criação / fechamento (horas)", "0.1")}</>}
        {kind === "impressao_rapida" && <><label>Impressão<select value={String(form.printSides)} onChange={(event) => set("printSides", event.target.value)}><option value="1">Só frente (4×0 / 1×0)</option><option value="2">Frente e verso (4×4 / 1×1)</option></select></label>{number("setupSheets", "Folhas de acerto", "1")}{number("wastePercent", "Perda adicional (%)", "0.1")}{number("clickCost", "Custo por clique / face")}{number("finishingCost", "Corte, vinco, dobra e acabamento")}</>}
        {kind === "letra_caixa" && <>
          {letterPreview && <div className="wide special-dimension-note"><b>Resumo técnico estimado</b><span>Perímetro total: <strong>{letterPreview.perimeterM.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} m</strong> ({letterPreview.hasExactSvgPerimeter ? "SVG exato" : "estimado"}) · Área pintável (face + laterais): <strong>{letterPreview.paintedAreaM2.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} m²</strong>{letterIsIlluminated ? <> · LED: <strong>{letterPreview.modules} módulo(s)</strong> ({letterPreview.watts.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} W → <strong>{letterPreview.supplies} fonte(s)</strong> com 20% de folga)</> : null}.</span></div>}
          {!letterIs3d && number("wastePercent", "Perda técnica adicional (%)", "0.1", "Aplicada à chapa da face, à lateral/retorno e ao fundo/aplique.")}
          {letterIs3d && <>
            {number("filamentWeightGrams", "Peso total de filamento do letreiro (g)", "0.1", "Use o peso total informado pelo fatiador.")}
            {number("supportWastePercent", "Suportes, purga e perdas (%)", "0.1")}
            {number("printTimeHours", "Tempo total de impressão 3D (h)", "0.01")}
            {number("modelingHours", "Modelagem / preparação 3D (h)", "0.1")}
          </>}
          {(letterMode === "face_retorno" || letterMode === "impressao_3d") && <label className="special-check"><input type="checkbox" checked={Boolean(form.illuminated)} onChange={(event) => set("illuminated", event.target.checked)}/><span><b>Iluminação com LED</b><small>Inclui módulos, potência, fonte 12V com 20% de folga e fiação.</small></span></label>}
          {letterIsIlluminated && <>
            {select("tertiaryMaterialId", "Módulo LED", leds)}
            {number("ledModulesPerM2", "Módulos LED por m² útil", "1", "Padrão: 55 a 80 módulos/m² úteis de traço.")}
            <label>Preenchimento da letra (%)<Input type="number" min="20" max="100" step="1" value={String(Math.round((Number(form.letterFillFactor) || 0.55) * 100))} onChange={(event) => set("letterFillFactor", String(Math.max(0.2, Math.min(1, (Number(event.target.value) || 55) / 100))))}/><small>Letras ocupam ~55% da caixa retangular (evita superestimar LED).</small></label>
            {number("ledModuleWatts", "Potência por módulo (W)", "0.01")}
            {number("powerSupplyWatts", "Capacidade de cada fonte 12V (W)", "1", "Calculado com folga técnica de 20% (máx. 80% de carga).")}
            {number("powerSupplyUnitCost", "Custo unitário da fonte 12V")}
            {number("wiringCost", "Fiação, conectores e elétrica (total)", "0.01")}
            {!leds.length && help("Cadastre o módulo como categoria LED, formato Unidade, com quantidade e preço da embalagem.")}
          </>}
          <label className="special-check"><input type="checkbox" checked={Boolean(form.paintIncluded)} onChange={(event) => set("paintIncluded", event.target.checked)}/><span><b>Incluir pintura (automotiva / PU / esmalte)</b><small>Informe o valor por m² (aplicado sobre {letterPreview ? letterPreview.paintedAreaM2.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) : "0"} m²) ou um valor fechado.</small></span></label>
          {Boolean(form.paintIncluded) && <>{number("paintRatePerM2", "Pintura por m² (R$/m²)", "0.01", "Usado quando o valor fechado abaixo ficar em zero.")}{number("paintCost", "Valor fechado da pintura (R$)", "0.01", "Opcional: se maior que zero, prevalece sobre o cálculo por m².")}</>}
          {number("finishingCost", letterIsSolid ? "Lixamento, limpeza e acabamento (total)" : "Solda, cola acrílica, lixamento e montagem (total)", "0.01")}
          <label className="special-check"><input type="checkbox" checked={Boolean(form.templateIncluded)} onChange={(event) => set("templateIncluded", event.target.checked)}/><span><b>Incluir gabarito de instalação impresso</b><small>Molde em escala real para alinhar as letras na fachada/parede.</small></span></label>
          {Boolean(form.templateIncluded) && number("templateCost", "Custo do gabarito impresso (R$)", "0.01")}
          <label>Forma de fixação<select value={String(form.fixingType)} onChange={(event) => set("fixingType", event.target.value)}><option value="">Não incluir</option><option value="Pinos + gabarito">Pinos + gabarito</option><option value="Espaçadores">Espaçadores / afastadores</option><option value="Fita dupla face">Fita dupla face / VHB</option><option value="Cola estrutural">Cola estrutural / PU</option><option value="Parafusos">Parafusos</option><option value="Outro sistema">Outro sistema</option></select></label>
          {String(form.fixingType) && /pino|espa[çc]ador|parafuso/i.test(String(form.fixingType)) && number("pinsPerLetter", "Pinos / espaçadores por letra", "1", letterPreview ? `Total estimado: ${letterPreview.totalPins} unidade(s) no projeto.` : "Ex.: 2 a 4 pinos por letra.")}
          {String(form.fixingType) && number("fixingCost", "Custo adicional da fixação", "0.01", "Opcional: use somente para custos que não estejam no insumo cadastrado.")}
        </>}
        {kind === "neon_led" && <>{number("neonLengthM", "Comprimento total da mangueira neon (m)", "0.01")}{number("neonWattsPerMeter", "Consumo do neon (W/m)", "0.1")}{number("powerSupplyWatts", "Capacidade de cada fonte (W)", "1")}{number("powerSupplyUnitCost", "Custo unitário da fonte")}{number("wiringCost", "Fiação, conectores e elétrica")}{number("finishingCost", "Canal, colagem, solda e montagem")}<label>Forma de fixação<select value={String(form.fixingType)} onChange={(event) => set("fixingType", event.target.value)}><option value="">Não incluir</option><option value="Fita dupla face">Fita dupla face</option><option value="Espaçadores">Espaçadores</option><option value="Parafusos">Parafusos</option><option value="Cola estrutural">Cola estrutural</option></select></label>{String(form.fixingType) && number("fixingCost", "Custo adicional da fixação", "0.01", "Opcional: use somente para custos que não estejam no insumo cadastrado.")}</>}
        {kind === "impressao_3d" && <>{number("filamentWeightGrams", "Peso final por peça (g)", "0.1", "Use o peso informado pelo fatiador antes dos suportes.")}{number("supportWastePercent", "Suportes, purga e perdas (%)", "0.1")}{number("printTimeHours", "Tempo de impressão por peça (h)", "0.01")}{number("modelingHours", "Modelagem / preparação (h)", "0.1")}{number("finishingCost", "Pós-processamento (total)", "0.01", "Remoção de suporte, lixamento, primer, pintura ou montagem.")}</>}
        {kind === "totem" && <><label>Quantidade de faces<select value={String(form.totemFaces)} onChange={(event) => set("totemFaces", event.target.value)}><option value="1">Uma face</option><option value="2">Duas faces</option></select></label>{number("reinforcementSpacingMm", "Espaçamento das travessas (mm)", "1")}{number("weldingCostPerMeter", "Solda/consumíveis por metro", "0.01")}<label className="special-check"><input type="checkbox" checked={Boolean(form.paintIncluded)} onChange={(event) => set("paintIncluded", event.target.checked)}/><span><b>Fundo / primer e pintura da estrutura</b><small>Custo direto específico deste totem.</small></span></label>{Boolean(form.paintIncluded) && number("paintCost", "Custo direto da pintura")}<label>Fixação das faces<select value={String(form.fixingType)} onChange={(event) => set("fixingType", event.target.value)}><option value="">Não incluir</option><option value="Fita VHB">Fita VHB</option><option value="Parafusos">Parafusos</option><option value="Rebites">Rebites</option><option value="Cola estrutural">Cola estrutural</option></select></label>{String(form.fixingType) && number("fixingCost", "Custo adicional da fixação", "0.01", "Opcional: use somente para custos que não estejam no insumo cadastrado.")}{number("basePlateCost", "Base, sapatas e chumbadores")}{number("foundationCost", "Fundação / concretagem")}{number("accessDoorCost", "Porta de inspeção e acabamento")}{number("electricalCost", "LED, fontes, cabos e elétrica")}{number("finishingCost", "Adesivo / acabamento gráfico")}</>}
        {kind === "placa_simples" && <>
          {number("wastePercent", "Perda técnica adicional (%)", "0.1")}
          {number("finishingCost", "Acabamento / polimento / furação (total)", "0.01")}
        </>}
        {(["placa_simples", "placa_adesivada", "placa_aplique", "placa_acm_letra_caixa"] as SpecialProjectKind[]).includes(kind) && <label>Forma de fixação do conjunto<select value={String(form.fixingType)} onChange={(event) => set("fixingType", event.target.value)}><option value="">Não incluir</option><option value="Fita dupla face">Fita dupla face / VHB</option><option value="Parafusos">Parafusos</option><option value="Rebites">Rebites</option><option value="Cola estrutural">Cola estrutural</option><option value="Espaçadores">Espaçadores</option><option value="Outro sistema">Outro sistema</option></select></label>}
        {(["estrutura_lona", "placa_simples", "placa_adesivada", "placa_aplique", "placa_acm_letra_caixa", "letra_caixa", "neon_led", "totem", "luminoso_backlight"] as SpecialProjectKind[]).includes(kind) && String(form.fixingType) && <>
          {select("fixingMaterialId", "Insumo de fixação cadastrado", fixingMaterials, true)}
          {fixingPreview && <div className="wide special-dimension-note"><b>Consumo automático da fita</b><span>{fixingPreview.formula} = <strong>{fixingPreview.meters.toLocaleString("pt-BR", { maximumFractionDigits: 3 })} m</strong>. Custo total calculado: <strong>{currency.format(fixingPreview.total)}</strong>.</span></div>}
          {material(String(form.fixingMaterialId))?.format === "unidade" && !(kind === "letra_caixa" && /pino|espa[çc]ador|parafuso/i.test(String(form.fixingType))) && number("fixingSpacingMm", "Distância entre fixações (mm)", "1", "O sistema divide todo o perímetro por este espaçamento e arredonda para cima.")}
          {number("fixingQuantity", "Substituir consumo automático", "0.001", kind === "letra_caixa" && /pino|espa[çc]ador|parafuso/i.test(String(form.fixingType)) ? "Opcional. Deixe vazio ou zero para calcular pelos pinos por letra." : "Opcional. Deixe vazio ou zero para calcular pelo perímetro.")}
          {(["placa_simples", "placa_adesivada", "placa_aplique", "placa_acm_letra_caixa"] as SpecialProjectKind[]).includes(kind) && number("fixingCost", "Custo adicional da fixação", "0.01", "Opcional: mão de obra ou material não cadastrado.")}
          {!fixingMaterials.length && help("Cadastre fita dupla face, VHB, parafusos, rebites, espaçadores ou cola na categoria Fixação. Use formato Metro/Rolo para fita e Unidade para parafusos.")}
        </>}
        {kind === "medalha" && <>{number("wastePercent", "Perda técnica adicional (%)", "0.1")}{number("cutSpeedMmMin", "Velocidade de corte (mm/min)", "1", "O sistema calcula o tempo pelo perímetro total das medalhas.")}{["gravacao", "gravacao_adesivo"].includes(String(form.medalPersonalization)) && <>{number("engravingCoveragePercent", "Área média gravada (%)", "0.1")}{number("engravingSpeedM2Hour", "Velocidade de gravação (m²/h)", "0.01")}</>}{number("assemblyCostPerUnit", "Montagem e acabamento por unidade")}</>}
        {kind === "luminoso_backlight" && <>
          <label>Quantidade de faces luminosas<select value={String(form.totemFaces)} onChange={(event) => set("totemFaces", event.target.value)}><option value="1">Uma face (parede / fachada)</option><option value="2">Duas faces (bandeira / perpendicular)</option></select></label>
          {number("reinforcementSpacingMm", "Espaçamento das travessas (mm)", "1")}
          {["rolo", "metro"].includes(material(String(form.secondaryMaterialId))?.format ?? "") && number("allowanceMm", "Sobra da lona por lado (mm)", "1")}
          {number("ledModulesPerM2", "Módulos LED por m²", "1", "Padrão luminoso: 50 a 70 módulos/m².")}
          {number("ledModuleWatts", "Potência por módulo (W)", "0.01")}
          {number("powerSupplyWatts", "Capacidade de cada fonte 12V (W)", "1")}
          {number("powerSupplyUnitCost", "Custo unitário da fonte 12V")}
          {number("wiringCost", "Fiação, conectores e fotocélula (total)")}
          {number("backPanelCost", String(form.luminosoType) === "acm_vazado" ? "Acrílico difusor + fundo da caixa (total)" : "Fundo galvanizado / fechamento lateral (total)")}
          {number("weldingCostPerMeter", "Solda/consumíveis por metro", "0.01")}
          <label className="special-check"><input type="checkbox" checked={Boolean(form.paintIncluded)} onChange={(event) => set("paintIncluded", event.target.checked)}/><span><b>Pintura da estrutura / caixa</b><small>Primer e pintura automotiva ou sintética.</small></span></label>
          {Boolean(form.paintIncluded) && number("paintCost", "Custo direto da pintura (total)")}
          {number("finishingCost", "Adesivo translúcido, borracha e vedação (total)")}
          <label>Fixação na fachada<select value={String(form.fixingType)} onChange={(event) => set("fixingType", event.target.value)}><option value="">Não incluir</option><option value="Parafusos e buchas">Parafusos e buchas</option><option value="Chumbadores">Chumbadores</option><option value="Mão francesa / suporte">Mão francesa / suporte</option><option value="Outro sistema">Outro sistema</option></select></label>
          {String(form.fixingType) && number("fixingCost", "Custo adicional da fixação", "0.01")}
        </>}
        {kind === "trofeu" && <>
          <label>Camadas da base<select value={String(form.trophyBaseLayers)} onChange={(event) => set("trophyBaseLayers", event.target.value)}><option value="1">Base simples (1 camada)</option><option value="2">Base dupla / chanfrada (2 camadas)</option><option value="3">Base tripla (3 camadas)</option></select></label>
          {number("basePlateCost", "Custo unitário de base pronta / madeira (opcional)", "0.01", "Use quando a base for comprada pronta em vez de cortada na chapa.")}
          {number("wastePercent", "Perda técnica adicional (%)", "0.1")}
          {number("cutSpeedMmMin", "Velocidade de corte laser (mm/min)", "1")}
          {["gravacao", "gravacao_aplique"].includes(String(form.trophyPersonalization)) && <>{number("engravingCoveragePercent", "Área média gravada (%)", "0.1")}{number("engravingSpeedM2Hour", "Velocidade de gravação (m²/h)", "0.01")}</>}
          {number("assemblyCostPerUnit", "Cola acrílica, montagem e embalagem (por troféu)", "0.01")}
          {number("finishingCost", "Impressão UV ou personalização extra (total)", "0.01")}
        </>}
        {kind === "cavalete" && <>
          {String(form.cavaleteStructureMode) === "pronto" ? (
            number("basePlateCost", "Custo unitário do cavalete pronto", "0.01")
          ) : <>
            {number("weldingCostPerMeter", "Solda/consumíveis por metro", "0.01")}
            <label className="special-check"><input type="checkbox" checked={Boolean(form.paintIncluded)} onChange={(event) => set("paintIncluded", event.target.checked)}/><span><b>Pintura da estrutura do cavalete</b><small>Primer e tinta na armação metálica ou madeira.</small></span></label>
            {Boolean(form.paintIncluded) && number("paintCost", "Custo direto da pintura (total)")}
          </>}
          {number("hardwareCost", "Dobradiças, corrente limitadora e pés (total)", "0.01")}
          {number("applicationCostPerM2", "Aplicação do adesivo nas 2 faces (R$/m²)", "0.01")}
          {number("wastePercent", "Perda técnica adicional (%)", "0.1")}
          {number("finishingCost", "Corte, refile e acabamento (total)", "0.01")}
        </>}
        {kind === "wind_banner" && <>
          <label>Impressão da bandeira<select value={String(form.windBannerSides)} onChange={(event) => set("windBannerSides", event.target.value)}><option value="2">Dupla face (padrão)</option><option value="1">Simples face (transpassado)</option></select></label>
          <label>Tipo de base<select value={String(form.windBannerBaseType)} onChange={(event) => { set("windBannerBaseType", event.target.value); if (event.target.value === "sem_base") set("tertiaryMaterialId", ""); }}><option value="agua">Base de água / areia</option><option value="ferro">Base de ferro / cruz</option><option value="estaca">Estaca / espeto para grama</option><option value="sem_base">Somente tecido / refil (sem base)</option></select></label>
          {!String(form.secondaryMaterialId) && number("hardwareCost", "Custo unitário da haste / mastro", "0.01", "Deixe zero se já selecionou a haste cadastrada acima ou se for somente refil.")}
          {String(form.windBannerBaseType) !== "sem_base" && !String(form.tertiaryMaterialId) && number("basePlateCost", "Custo unitário da base", "0.01")}
          {String(form.primaryMaterialId) && number("allowanceMm", "Sobra para costura por lado (mm)", "1")}
          {String(form.primaryMaterialId) && number("wastePercent", "Perda técnica (%)", "0.1")}
          {number("finishingCost", "Costura, acabamento ou sublimação terceirizada (total)", "0.01")}
        </>}
        {kind === "vitrine_vidro" && <>
          {number("wastePercent", "Perda técnica e sobreposição de emendas (%)", "0.1")}
          {number("removalHours", "Remoção de adesivo antigo / cola (horas)", "0.1", "Cobrado automaticamente pela hora de equipe + rateio.")}
          {number("designHours", "Arte e fechamento de arquivo (horas)", "0.1")}
          {number("applicationCostPerM2", "Taxa de aplicação em vidro / altura (R$/m²)", "0.01")}
          {number("travelCost", "Deslocamento, estacionamento e limpeza (total)", "0.01")}
          {String(form.glassFilmType) === "recorte" && <>
            <label className="special-check"><input type="checkbox" checked={Boolean(form.transferMaskIncluded)} onChange={(event) => { set("transferMaskIncluded", event.target.checked); if (!event.target.checked) set("tertiaryMaterialId", ""); }}/><span><b>Usar máscara de transferência</b><small>Essencial para textos e logotipos recortados no vidro.</small></span></label>
            {number("weedingCost", "Depilação e aplicação da máscara (total)", "0.01")}
          </>}
          {number("finishingCost", "Selador de borda ou acabamento extra (total)", "0.01")}
        </>}
        {(((["banner", "faixa", "lona_backdrop", "adesivo_impresso", "adesivo_impresso_recorte"] as SpecialProjectKind[]).includes(kind) && !String(form.secondaryMaterialId)) || (kind === "envelopamento" && material(String(form.primaryMaterialId))?.category === "vinil") || (kind === "estrutura_lona" && material(String(form.secondaryMaterialId))?.category === "lona") || (kind === "luminoso_backlight" && material(String(form.secondaryMaterialId))?.category === "lona") || (kind === "cavalete" && Boolean(form.printed) && !String(form.tertiaryMaterialId)) || (kind === "vitrine_vidro" && ["impresso", "perfurado"].includes(String(form.glassFilmType)) && !String(form.secondaryMaterialId)) || (kind === "placa_adesivada" && material(String(form.secondaryMaterialId))?.category === "vinil" && !String(form.tertiaryMaterialId))) && <>
          <label className="special-check"><input type="checkbox" checked={Boolean(form.varnishIncluded)} onChange={(event) => set("varnishIncluded", event.target.checked)}/><span><b>Aplicar verniz protetor</b><small>Acrescenta {currency.format(Number(form.varnishRateM2 || 10))} por m² produzido (valor editável) e inclui na descrição do item.</small></span></label>
          {Boolean(form.varnishIncluded) && number("varnishRateM2", "Valor do verniz protetor (R$/m²)", "0.01")}
        </>}
        <label className="special-check"><input type="checkbox" checked={Boolean(form.artIncluded)} onChange={(event) => set("artIncluded", event.target.checked)}/><span><b>Cobrar desenvolvimento de arte</b><small>Acrescentado direto no valor final (sem multiplicar pela margem) e incluído na descrição do item.</small></span></label>
        {Boolean(form.artIncluded) && number("artCost", "Valor final do desenvolvimento de arte (R$)", "0.01", "Somado diretamente ao preço final.")}
        {!(["banner", "faixa", "lona_backdrop", "adesivo_impresso", "adesivo_impresso_recorte", "adesivo_cor", "gravacao_laser", "placa_adesivada", "placa_acm_letra_caixa"] as SpecialProjectKind[]).includes(kind) && <label>{(kind === "impressao_3d" || (kind === "letra_caixa" && letterIs3d)) ? "Impressora 3D" : kind === "placa_simples" || kind === "placa_aplique" || kind === "letra_caixa" || kind === "neon_led" || kind === "trofeu" ? "Máquina de corte" : "Máquina principal"}<select value={String(form.machineId)} onChange={(event) => set("machineId", event.target.value)}><option value="">{kind === "medalha" ? "Selecione a máquina laser..." : (kind === "impressao_3d" || (kind === "letra_caixa" && letterIs3d)) ? "Selecione a impressora 3D..." : "Sem máquina / custo manual"}</option>{machines.filter((item) => kind === "medalha" ? item.machine_type === "laser" : kind === "trofeu" ? ["laser", "router_cnc"].includes(item.machine_type) : (kind === "impressao_3d" || (kind === "letra_caixa" && letterIs3d)) ? item.machine_type === "impressora_3d" : kind === "placa_simples" || kind === "placa_aplique" || kind === "letra_caixa" || kind === "neon_led" ? ["router_cnc", "laser", "plotter", "acabamento"].includes(item.machine_type) : kind === "vitrine_vidro" ? (String(form.glassFilmType) === "recorte" ? item.machine_type === "plotter" : ["grandes_formatos", "plotter"].includes(item.machine_type)) : kind === "cavalete" ? (Boolean(form.printed) ? item.machine_type === "grandes_formatos" : item.machine_type === "plotter") : kind !== "envelopamento" || Boolean(form.printed) ? true : item.machine_type !== "grandes_formatos").map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
        {!(["banner", "faixa", "lona_backdrop", "adesivo_impresso", "adesivo_impresso_recorte", "adesivo_cor", "gravacao_laser", "placa_adesivada", "placa_acm_letra_caixa", "impressao_3d"] as SpecialProjectKind[]).includes(kind) && !(kind === "letra_caixa" && letterIs3d) && String(form.machineId) && number("machineMinutes", kind === "medalha" || kind === "trofeu" ? "Substituir tempo automático (min)" : kind === "placa_aplique" ? "Tempo total de corte (min)" : "Tempo produtivo da máquina (min)", "0.1", kind === "medalha" || kind === "trofeu" ? "Deixe zero para calcular pelo corte e pela gravação." : kind === "placa_aplique" ? "Inclua placa principal e todos os apliques deste item." : "")}
        {number("extraCost", "Outros custos diretos")}
      </div>
    </section>

    <div className="special-footer">
      <div className={issues.length ? "special-validation" : "special-ready"}>{issues.length ? <><AlertTriangle/><div><b>{issues.length} pendência(s) para calcular</b><ul>{issues.map((issue) => <li key={issue}>{issue}</li>)}</ul></div></> : <><CheckCircle2/><div><b>Configuração completa</b><small>Os dados já podem ser processados.</small></div></>}</div>
      <Button type="button" onClick={calculate}><Calculator/>Calcular projeto completo</Button>
    </div>
    {message && <div className="special-configurator-error"><AlertTriangle/><span>{message}</span></div>}
    {result && <div className="special-configurator-result"><CheckCircle2/><span><b>{result.materialUsage}</b><small>Custo {currency.format(result.totalCost)} · mínimo {currency.format(result.minimumSuggestedPrice)} · recomendado {currency.format(result.averageSuggestedPrice)} · premium {currency.format(result.maximumSuggestedPrice)}</small></span></div>}
  </div>;
}
