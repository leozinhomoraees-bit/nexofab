export type StarterProfileId =
  | "comunicacao_visual"
  | "fachadas_luminosos"
  | "laser_brindes"
  | "impressao_3d"
  | "vazio";

type StarterMaterial = {
  key: string;
  name: string;
  category: string;
  format: "rolo" | "metro" | "chapa" | "barra" | "unidade" | "kg" | "litro";
  vinyl_type?: "imprimivel" | "cor" | "laminacao" | "mascara" | "ambos" | null;
  package_cost: number;
  purchase_quantity: number;
  width_mm?: number | null;
  usable_width_mm?: number | null;
  height_mm?: number | null;
  length_m?: number | null;
  thickness_mm?: number | null;
  default_waste_percent: number;
  current_quantity: number;
  minimum_quantity: number;
  notes: string;
};

type StarterMachine = {
  key: string;
  name: string;
  machine_type: "grandes_formatos" | "plotter" | "router_cnc" | "laser" | "impressora_3d" | "acabamento";
  purchase_cost: number;
  residual_value: number;
  useful_life_months: number;
  productive_hours_month: number;
  maintenance_monthly: number;
  power_kw: number;
  setup_minutes: number;
  speed_m2_hour: number;
  minimum_minutes: number;
  notes: string;
};

type StarterProduct = {
  name: string;
  category: string;
  default_labor_minutes: number;
  materialKey: string;
  machineKey?: string;
  notes: string;
};

export type StarterProfileOption = {
  id: StarterProfileId;
  title: string;
  subtitle: string;
  highlights: string;
};

export const STARTER_PROFILE_OPTIONS: StarterProfileOption[] = [
  {
    id: "comunicacao_visual",
    title: "Comunicação visual",
    subtitle: "Banners, faixas, adesivos, recorte eletrônico e placas",
    highlights: "Lona 440g, vinil, PS, impressora, plotter e 3 fichas prontas",
  },
  {
    id: "fachadas_luminosos",
    title: "Fachadas, letras-caixa e luminosos",
    subtitle: "ACM, PVC expandido, acrílico, LED, metalon e router CNC",
    highlights: "ACM 3mm, PVC 10mm, acrílico, galvanizado, LED e router CNC",
  },
  {
    id: "laser_brindes",
    title: "Corte a laser e brindes",
    subtitle: "Acrílico, MDF, troféus, medalhas e gravação em copos",
    highlights: "Acrílico cristal/espelhado, MDF 3mm, copo térmico e laser CO₂",
  },
  {
    id: "impressao_3d",
    title: "Impressão 3D e prototipagem",
    subtitle: "Peças técnicas, brindes e letras 3D em filamento",
    highlights: "PLA, PETG, ABS por kg, impressora 3D e fichas prontas",
  },
  {
    id: "vazio",
    title: "Começar do zero",
    subtitle: "Espaço totalmente limpo para cadastrar seus próprios dados",
    highlights: "Apenas as configurações básicas iniciais",
  },
];

type StarterBundle = {
  materials: StarterMaterial[];
  machines: StarterMachine[];
  products: StarterProduct[];
};

const BUNDLES: Record<Exclude<StarterProfileId, "vazio">, StarterBundle> = {
  comunicacao_visual: {
    materials: [
      { key: "lona440", name: "Lona 440g Brilho", category: "lona", format: "rolo", package_cost: 920, purchase_quantity: 50, width_mm: 1600, usable_width_mm: 1550, length_m: 50, default_waste_percent: 10, current_quantity: 35, minimum_quantity: 10, notes: "Insumo inicial editável para banners e faixas." },
      { key: "vinil_imp", name: "Vinil Adesivo Branco Brilho Imprimível", category: "vinil", format: "rolo", vinyl_type: "imprimivel", package_cost: 780, purchase_quantity: 50, width_mm: 1220, usable_width_mm: 1180, length_m: 50, default_waste_percent: 10, current_quantity: 40, minimum_quantity: 10, notes: "Insumo inicial editável para adesivos e placas." },
      { key: "vinil_cor", name: "Vinil Recorte Preto Fosco", category: "vinil", format: "rolo", vinyl_type: "cor", package_cost: 840, purchase_quantity: 50, width_mm: 1220, usable_width_mm: 1180, length_m: 50, default_waste_percent: 10, current_quantity: 25, minimum_quantity: 8, notes: "Insumo inicial para recorte eletrônico." },
      { key: "mascara", name: "Máscara de Transferência Transparente", category: "vinil", format: "rolo", vinyl_type: "mascara", package_cost: 420, purchase_quantity: 50, width_mm: 1220, usable_width_mm: 1200, length_m: 50, default_waste_percent: 8, current_quantity: 30, minimum_quantity: 10, notes: "Aplicação de adesivos recortados." },
      { key: "ps2mm", name: "Chapa PS 2mm Branco", category: "chapa", format: "chapa", package_cost: 118, purchase_quantity: 1, width_mm: 1000, usable_width_mm: 980, height_mm: 2000, thickness_mm: 2, default_waste_percent: 10, current_quantity: 10, minimum_quantity: 3, notes: "Base rígida para placas internas e sinalização." },
      { key: "madeira", name: "Madeirinha para Banner (barra 2m)", category: "acabamento", format: "barra", package_cost: 8.5, purchase_quantity: 1, length_m: 2, default_waste_percent: 5, current_quantity: 40, minimum_quantity: 10, notes: "Acabamento de banner e faixa." },
      { key: "corda", name: "Cordinha para Banner (rolo 100m)", category: "acabamento", format: "rolo", package_cost: 35, purchase_quantity: 100, length_m: 100, default_waste_percent: 5, current_quantity: 80, minimum_quantity: 20, notes: "Acabamento superior de banners." },
      { key: "ponteira", name: "Ponteira Plástica para Banner", category: "acabamento", format: "unidade", package_cost: 28, purchase_quantity: 100, default_waste_percent: 2, current_quantity: 200, minimum_quantity: 40, notes: "Pacote com 100 unidades." },
    ],
    machines: [
      { key: "imp_gf", name: "Impressora Grandes Formatos 1,60m", machine_type: "grandes_formatos", purchase_cost: 48000, residual_value: 8000, useful_life_months: 60, productive_hours_month: 120, maintenance_monthly: 350, power_kw: 1.8, setup_minutes: 10, speed_m2_hour: 16, minimum_minutes: 15, notes: "Equipamento inicial — ajuste custo e velocidade conforme sua máquina." },
      { key: "plotter", name: "Plotter de Recorte 1,20m", machine_type: "plotter", purchase_cost: 12000, residual_value: 2000, useful_life_months: 60, productive_hours_month: 100, maintenance_monthly: 120, power_kw: 0.4, setup_minutes: 8, speed_m2_hour: 10, minimum_minutes: 10, notes: "Equipamento inicial para recorte eletrônico." },
    ],
    products: [
      { name: "Banner em Lona 440g", category: "impressao", default_labor_minutes: 15, materialKey: "lona440", machineKey: "imp_gf", notes: "Ficha técnica inicial editável." },
      { name: "Adesivo Vinil Impresso", category: "impressao", default_labor_minutes: 12, materialKey: "vinil_imp", machineKey: "imp_gf", notes: "Ficha técnica inicial editável." },
      { name: "Placa PS 2mm Adesivada", category: "placas", default_labor_minutes: 20, materialKey: "ps2mm", machineKey: "imp_gf", notes: "Ficha técnica inicial editável." },
    ],
  },
  fachadas_luminosos: {
    materials: [
      { key: "acm3mm", name: "ACM 3mm Preto Fosco", category: "chapa", format: "chapa", package_cost: 490, purchase_quantity: 1, width_mm: 1220, usable_width_mm: 1200, height_mm: 5000, thickness_mm: 3, default_waste_percent: 12, current_quantity: 8, minimum_quantity: 2, notes: "Chapa padrão para fachadas e revestimentos." },
      { key: "pvc10mm", name: "PVC Expandido 10mm Branco", category: "chapa", format: "chapa", package_cost: 215, purchase_quantity: 1, width_mm: 1220, usable_width_mm: 1200, height_mm: 2440, thickness_mm: 10, default_waste_percent: 10, current_quantity: 10, minimum_quantity: 3, notes: "Ideal para letras-caixa maciças e fundos de LED." },
      { key: "acrilico3mm", name: "Acrílico Cast 3mm Leitoso", category: "acrilico", format: "chapa", package_cost: 360, purchase_quantity: 1, width_mm: 1000, usable_width_mm: 980, height_mm: 2000, thickness_mm: 3, default_waste_percent: 10, current_quantity: 6, minimum_quantity: 2, notes: "Face translúcida para letras iluminadas e luminosos." },
      { key: "galv05", name: "Chapa Galvanizada 0,50mm (Retorno)", category: "metal", format: "chapa", package_cost: 165, purchase_quantity: 1, width_mm: 1200, usable_width_mm: 1180, height_mm: 2000, thickness_mm: 0.5, default_waste_percent: 12, current_quantity: 8, minimum_quantity: 2, notes: "Lateral / retorno de letras-caixa." },
      { key: "metalon30", name: "Metalon 30x30 #18 (barra 6m)", category: "estrutura", format: "barra", package_cost: 78, purchase_quantity: 1, length_m: 6, default_waste_percent: 8, current_quantity: 20, minimum_quantity: 6, notes: "Estrutura metálica para fachadas e luminosos." },
      { key: "led12v", name: "Módulo LED 12V 3 Chips IP67", category: "led", format: "unidade", package_cost: 220, purchase_quantity: 100, default_waste_percent: 5, current_quantity: 200, minimum_quantity: 50, notes: "Pacote com 100 módulos LED." },
      { key: "pinos", name: "Pino / Barra Roscada com Espaçador", category: "fixacao", format: "unidade", package_cost: 85, purchase_quantity: 50, default_waste_percent: 2, current_quantity: 100, minimum_quantity: 20, notes: "Fixação de letras-caixa na fachada." },
    ],
    machines: [
      { key: "router", name: "Router CNC 2030", machine_type: "router_cnc", purchase_cost: 78000, residual_value: 15000, useful_life_months: 72, productive_hours_month: 140, maintenance_monthly: 420, power_kw: 4.5, setup_minutes: 12, speed_m2_hour: 12, minimum_minutes: 15, notes: "Usinagem de ACM, PVC e acrílico." },
      { key: "imp_gf", name: "Impressora Grandes Formatos 1,60m", machine_type: "grandes_formatos", purchase_cost: 48000, residual_value: 8000, useful_life_months: 60, productive_hours_month: 120, maintenance_monthly: 350, power_kw: 1.8, setup_minutes: 10, speed_m2_hour: 16, minimum_minutes: 15, notes: "Impressão de lonas backlight e adesivos." },
    ],
    products: [
      { name: "Usinagem em ACM 3mm", category: "fachadas", default_labor_minutes: 30, materialKey: "acm3mm", machineKey: "router", notes: "Ficha técnica inicial editável." },
      { name: "Recorte em PVC Expandido 10mm", category: "letras", default_labor_minutes: 25, materialKey: "pvc10mm", machineKey: "router", notes: "Ficha técnica inicial editável." },
    ],
  },
  laser_brindes: {
    materials: [
      { key: "acrilico3c", name: "Acrílico Cast 3mm Cristal", category: "acrilico", format: "chapa", package_cost: 340, purchase_quantity: 1, width_mm: 1000, usable_width_mm: 980, height_mm: 2000, thickness_mm: 3, default_waste_percent: 10, current_quantity: 6, minimum_quantity: 2, notes: "Troféus, placas e medalhas." },
      { key: "acrilico2esp", name: "Acrílico Espelhado 2mm Dourado", category: "acrilico", format: "chapa", package_cost: 390, purchase_quantity: 1, width_mm: 1000, usable_width_mm: 980, height_mm: 2000, thickness_mm: 2, default_waste_percent: 10, current_quantity: 4, minimum_quantity: 2, notes: "Apliques espelhados e letreiros internos." },
      { key: "mdf3mm", name: "MDF 3mm Cru", category: "chapa", format: "chapa", package_cost: 48, purchase_quantity: 1, width_mm: 1850, usable_width_mm: 1820, height_mm: 2750, thickness_mm: 3, default_waste_percent: 10, current_quantity: 12, minimum_quantity: 4, notes: "Caixas, brindes e displays." },
      { key: "copo", name: "Copo Térmico 500ml com Tampa", category: "brinde", format: "unidade", package_cost: 380, purchase_quantity: 10, default_waste_percent: 0, current_quantity: 30, minimum_quantity: 10, notes: "Caixa com 10 unidades para gravação a laser." },
      { key: "fita", name: "Fita Cetim 20mm (rolo 50m)", category: "tecido", format: "rolo", package_cost: 32, purchase_quantity: 50, length_m: 50, default_waste_percent: 5, current_quantity: 50, minimum_quantity: 15, notes: "Acabamento para medalhas." },
    ],
    machines: [
      { key: "laser", name: "Máquina Laser CO₂ 90×60", machine_type: "laser", purchase_cost: 32000, residual_value: 6000, useful_life_months: 60, productive_hours_month: 120, maintenance_monthly: 260, power_kw: 1.5, setup_minutes: 8, speed_m2_hour: 4, minimum_minutes: 10, notes: "Corte e gravação em acrílico, MDF e brindes." },
    ],
    products: [
      { name: "Corte / Gravação em Acrílico 3mm", category: "laser", default_labor_minutes: 15, materialKey: "acrilico3c", machineKey: "laser", notes: "Ficha técnica inicial editável." },
      { name: "Gravação a Laser em Copo Térmico", category: "brindes", default_labor_minutes: 10, materialKey: "copo", machineKey: "laser", notes: "Ficha técnica inicial editável." },
    ],
  },
  impressao_3d: {
    materials: [
      { key: "pla", name: "Filamento PLA 1,75mm (1 kg)", category: "filamento", format: "kg", package_cost: 115, purchase_quantity: 1, default_waste_percent: 10, current_quantity: 8, minimum_quantity: 2, notes: "Filamento padrão para peças e letras 3D." },
      { key: "petg", name: "Filamento PETG 1,75mm (1 kg)", category: "filamento", format: "kg", package_cost: 130, purchase_quantity: 1, default_waste_percent: 10, current_quantity: 5, minimum_quantity: 2, notes: "Maior resistência mecânica e externa." },
      { key: "abs", name: "Filamento ABS 1,75mm (1 kg)", category: "filamento", format: "kg", package_cost: 125, purchase_quantity: 1, default_waste_percent: 12, current_quantity: 4, minimum_quantity: 2, notes: "Peças técnicas e suportes." },
    ],
    machines: [
      { key: "imp3d", name: "Impressora 3D FDM", machine_type: "impressora_3d", purchase_cost: 6500, residual_value: 1500, useful_life_months: 36, productive_hours_month: 180, maintenance_monthly: 90, power_kw: 0.35, setup_minutes: 10, speed_m2_hour: 1, minimum_minutes: 20, notes: "Equipamento inicial — ajuste o valor e consumo real." },
    ],
    products: [
      { name: "Peça Personalizada em PLA", category: "impressao_3d", default_labor_minutes: 15, materialKey: "pla", machineKey: "imp3d", notes: "Ficha técnica inicial editável." },
      { name: "Peça Técnica em PETG", category: "impressao_3d", default_labor_minutes: 15, materialKey: "petg", machineKey: "imp3d", notes: "Ficha técnica inicial editável." },
    ],
  },
};

function starterInventoryUnit(format: StarterMaterial["format"]) {
  if (format === "rolo" || format === "metro") return "m";
  if (format === "kg") return "kg";
  if (format === "litro") return "L";
  if (format === "chapa") return "chapa";
  return "un";
}

export async function seedStarterCatalog(
  supabase: { from: (table: string) => any },
  userId: string,
  profileId: StarterProfileId,
): Promise<{ materials: number; machines: number; products: number }> {
  if (profileId === "vazio") return { materials: 0, machines: 0, products: 0 };
  const bundle = BUNDLES[profileId];
  if (!bundle) return { materials: 0, machines: 0, products: 0 };

  // 1. Default pricing settings if not yet configured
  const { data: existingSettings } = await supabase
    .from("pricing_settings")
    .select("id")
    .eq("id", "default")
    .maybeSingle();

  if (!existingSettings) {
    await supabase.from("pricing_settings").upsert({
      id: "default",
      electricity_price_kwh: 0.95,
      labor_cost_hour: 38,
      overhead_hour: 22,
      tax_percent: 6,
      commission_percent: 5,
      contingency_percent: 5,
      target_margin_percent: 35,
      minimum_order_value: 60,
      rounding_increment: 1,
      updated_by: userId,
    });
  }

  // 2. Materials + Inventory items
  const materialIdByKey = new Map<string, string>();
  for (const item of bundle.materials) {
    const row = {
      name: item.name,
      category: item.category,
      format: item.format,
      vinyl_type: item.vinyl_type ?? null,
      package_cost: item.package_cost,
      purchase_quantity: item.purchase_quantity,
      width_mm: item.width_mm ?? null,
      usable_width_mm: item.usable_width_mm ?? null,
      height_mm: item.height_mm ?? null,
      length_m: item.length_m ?? null,
      thickness_mm: item.thickness_mm ?? null,
      default_waste_percent: item.default_waste_percent,
      notes: item.notes,
      active: true,
      created_by: userId,
    };
    let inserted = await supabase.from("pricing_materials").insert(row).select("id").single();
    if (inserted.error?.code === "42703") {
      const { vinyl_type: _ignored, ...legacyRow } = row;
      void _ignored;
      inserted = await supabase.from("pricing_materials").insert(legacyRow).select("id").single();
    }
    if (inserted.data?.id) {
      materialIdByKey.set(item.key, inserted.data.id);
      const divisor = item.format === "rolo" ? Number(item.length_m || 1) : Number(item.purchase_quantity || 1);
      await supabase.from("inventory_items").insert({
        id: inserted.data.id,
        name: item.name,
        category: item.category,
        unit: starterInventoryUnit(item.format),
        current_quantity: item.current_quantity,
        minimum_quantity: item.minimum_quantity,
        average_cost: Number(item.package_cost) / Math.max(divisor, 0.000001),
        active: true,
      });
    }
  }

  // 3. Machines
  const machineIdByKey = new Map<string, string>();
  for (const machine of bundle.machines) {
    const { data } = await supabase
      .from("pricing_machines")
      .insert({
        name: machine.name,
        machine_type: machine.machine_type,
        purchase_cost: machine.purchase_cost,
        residual_value: machine.residual_value,
        useful_life_months: machine.useful_life_months,
        productive_hours_month: machine.productive_hours_month,
        maintenance_monthly: machine.maintenance_monthly,
        power_kw: machine.power_kw,
        setup_minutes: machine.setup_minutes,
        speed_m2_hour: machine.speed_m2_hour,
        minimum_minutes: machine.minimum_minutes,
        notes: machine.notes,
        active: true,
        created_by: userId,
      })
      .select("id")
      .single();
    if (data?.id) machineIdByKey.set(machine.key, data.id);
  }

  // 4. Starter product technical sheets
  let productsInserted = 0;
  for (const product of bundle.products) {
    const materialId = materialIdByKey.get(product.materialKey) ?? null;
    const machineId = product.machineKey ? machineIdByKey.get(product.machineKey) ?? null : null;
    const { error } = await supabase.from("pricing_products").insert({
      name: product.name,
      category: product.category,
      pricing_method: "custo_margem",
      rate_basis: "m2",
      sale_rate: 0,
      minimum_price: 0,
      rounding_increment: 1,
      default_labor_minutes: product.default_labor_minutes,
      default_material_id: materialId,
      default_machine_id: machineId,
      notes: product.notes,
      active: true,
      created_by: userId,
    });
    if (!error) productsInserted += 1;
  }

  return {
    materials: materialIdByKey.size,
    machines: machineIdByKey.size,
    products: productsInserted,
  };
}
