import { getManagementAccess } from "@/lib/management-auth";

export const dynamic = "force-dynamic";

const DEMO_PATTERN = "%[Exemplo]%";

function isoDateOffset(daysOffset: number) {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString().slice(0, 10);
}

function isoMonthDayOffset(monthsOffset: number, day: number) {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() + monthsOffset);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, lastDay));
  return date.toISOString().slice(0, 10);
}

export async function POST() {
  const access = await getManagementAccess(["admin"], { requireActiveSubscription: true });
  if ("response" in access) return access.response;

  const { data: existingDemo } = await access.supabase
    .from("customers")
    .select("id")
    .ilike("name", DEMO_PATTERN)
    .limit(1);

  if (existingDemo && existingDemo.length > 0) {
    return Response.json({
      seeded: false,
      alreadySeeded: true,
      message: "Os dados de exemplo já estão carregados nesta empresa.",
    });
  }

  // 1. Regras de precificação padrão (somente se a empresa ainda não configurou)
  const { data: existingSettings } = await access.supabase
    .from("pricing_settings")
    .select("id")
    .eq("id", "default")
    .maybeSingle();

  if (!existingSettings) {
    await access.supabase.from("pricing_settings").upsert({
      id: "default",
      electricity_price_kwh: 0.95,
      labor_cost_hour: 38,
      overhead_hour: 22,
      tax_percent: 6,
      commission_percent: 5,
      contingency_percent: 5,
      target_margin_percent: 35,
      minimum_order_value: 80,
      rounding_increment: 1,
      updated_by: access.user.id,
    });
  }

  // 2. Quatro insumos realistas sincronizados com o estoque (incluindo 1 em estoque crítico para demonstrar alerta)
  const { data: materials } = await access.supabase
    .from("pricing_materials")
    .insert([
      {
        name: "ACM 3mm Preto Fosco [Exemplo]",
        category: "chapa",
        format: "chapa",
        package_cost: 490,
        purchase_quantity: 1,
        width_mm: 1220,
        usable_width_mm: 1200,
        height_mm: 5000,
        default_waste_percent: 12,
        notes: "Chapa demonstrativa para fachadas e plano de corte.",
        active: true,
        created_by: access.user.id,
      },
      {
        name: "PVC Expandido 10mm Branco [Exemplo]",
        category: "chapa",
        format: "chapa",
        package_cost: 215,
        purchase_quantity: 1,
        width_mm: 1220,
        usable_width_mm: 1200,
        height_mm: 2440,
        default_waste_percent: 10,
        notes: "Chapa demonstrativa para letras caixa e placas internas.",
        active: true,
        created_by: access.user.id,
      },
      {
        name: "Acrílico Cast 4mm Cristal [Exemplo]",
        category: "chapa",
        format: "chapa",
        package_cost: 410,
        purchase_quantity: 1,
        width_mm: 1000,
        usable_width_mm: 980,
        height_mm: 2000,
        default_waste_percent: 10,
        notes: "Chapa demonstrativa para troféus, recepções e corte laser.",
        active: true,
        created_by: access.user.id,
      },
      {
        name: "Lona 440g Brilho [Exemplo]",
        category: "lona",
        format: "rolo",
        package_cost: 920,
        purchase_quantity: 50,
        width_mm: 1600,
        usable_width_mm: 1550,
        length_m: 50,
        default_waste_percent: 10,
        notes: "Material demonstrativo para banners e grandes formatos.",
        active: true,
        created_by: access.user.id,
      },
    ])
    .select("id, name");

  if (materials && materials.length > 0) {
    await access.supabase.from("inventory_items").insert(
      materials.map((material) => {
        if (material.name.includes("Lona")) {
          return { id: material.id, name: material.name, category: "lona", unit: "m", current_quantity: 42, minimum_quantity: 10, average_cost: 18.4, active: true };
        }
        if (material.name.includes("PVC")) {
          return { id: material.id, name: material.name, category: "chapa", unit: "chapa", current_quantity: 14, minimum_quantity: 4, average_cost: 215, active: true };
        }
        if (material.name.includes("Acrílico")) {
          return { id: material.id, name: material.name, category: "chapa", unit: "chapa", current_quantity: 2, minimum_quantity: 3, average_cost: 410, active: true };
        }
        return { id: material.id, name: material.name, category: "chapa", unit: "chapa", current_quantity: 6, minimum_quantity: 2, average_cost: 490, active: true };
      }),
    );
  }

  // 3. Duas máquinas demonstrativas
  await access.supabase.from("pricing_machines").insert([
    {
      name: "Router CNC 2030 [Exemplo]",
      machine_type: "router_cnc",
      purchase_cost: 78000,
      residual_value: 15000,
      useful_life_months: 72,
      productive_hours_month: 140,
      maintenance_monthly: 420,
      power_kw: 4.5,
      setup_minutes: 12,
      speed_m2_hour: 12,
      minimum_minutes: 15,
      notes: "Equipamento demonstrativo para usinagem em ACM, PVC e MDF.",
      active: true,
      created_by: access.user.id,
    },
    {
      name: "Plotter Grandes Formatos 1,60m [Exemplo]",
      machine_type: "grandes_formatos",
      purchase_cost: 48000,
      residual_value: 8000,
      useful_life_months: 60,
      productive_hours_month: 120,
      maintenance_monthly: 350,
      power_kw: 1.8,
      setup_minutes: 10,
      speed_m2_hour: 18,
      minimum_minutes: 15,
      notes: "Equipamento demonstrativo criado automaticamente.",
      active: true,
      created_by: access.user.id,
    },
  ]);

  // 4. Cinco clientes fictícios com endereços completos para testar Agenda (Maps/Waze) e Ficha 360
  const { data: customers, error: customerError } = await access.supabase
    .from("customers")
    .insert([
      {
        person_type: "empresa",
        name: "Carlos Eduardo [Exemplo]",
        company_name: "Padaria Pão Dourado",
        phone: "(41) 99812-3400",
        whatsapp: "(41) 99812-3400",
        email: "carlos@paodourado.exemplo",
        address: { street: "Rua das Flores", number: "310", neighborhood: "Centro", city: "Curitiba", state: "PR", zip: "80020-090" },
        notes: "Cliente demonstrativo [Exemplo]. Pode ser removido em 1 clique na Visão geral.",
        billing_cycle: "imediato",
        active: true,
        created_by: access.user.id,
      },
      {
        person_type: "empresa",
        name: "Marina Costa [Exemplo]",
        company_name: "Café Central Ltda",
        phone: "(11) 99999-0120",
        whatsapp: "(11) 99999-0120",
        email: "marina@cafecentral.exemplo",
        address: { street: "Av. Paulista", number: "1420", neighborhood: "Bela Vista", city: "São Paulo", state: "SP", zip: "01310-100" },
        notes: "Cliente demonstrativo [Exemplo].",
        billing_cycle: "imediato",
        active: true,
        created_by: access.user.id,
      },
      {
        person_type: "empresa",
        name: "Dra. Juliana Lima [Exemplo]",
        company_name: "Clínica Sorriso Prime",
        phone: "(43) 99744-8810",
        whatsapp: "(43) 99744-8810",
        email: "juliana@sorrisoprime.exemplo",
        address: { street: "Av. Higienópolis", number: "890", neighborhood: "Centro", city: "Londrina", state: "PR", zip: "86020-080" },
        notes: "Cliente demonstrativo [Exemplo].",
        billing_cycle: "imediato",
        active: true,
        created_by: access.user.id,
      },
      {
        person_type: "empresa",
        name: "Rafael Mendes [Exemplo]",
        company_name: "Barbearia Brava",
        phone: "(44) 99123-7740",
        whatsapp: "(44) 99123-7740",
        email: "rafael@barbeariabrava.exemplo",
        address: { street: "Av. Brasil", number: "615", neighborhood: "Zona 01", city: "Maringá", state: "PR", zip: "87013-000" },
        notes: "Cliente demonstrativo [Exemplo].",
        billing_cycle: "imediato",
        active: true,
        created_by: access.user.id,
      },
      {
        person_type: "empresa",
        name: "Fernanda Rocha [Exemplo]",
        company_name: "Academia Pulse Fit",
        phone: "(19) 99450-2210",
        whatsapp: "(19) 99450-2210",
        email: "fernanda@pulsefit.exemplo",
        address: { street: "Av. Norte-Sul", number: "2250", neighborhood: "Cambuí", city: "Campinas", state: "SP", zip: "13025-320" },
        notes: "Cliente demonstrativo [Exemplo].",
        billing_cycle: "imediato",
        active: true,
        created_by: access.user.id,
      },
    ])
    .select("id, company_name, name, phone, email");

  if (customerError || !customers || customers.length < 5) {
    return Response.json({ error: "Não foi possível criar os clientes de exemplo." }, { status: 500 });
  }

  const [cPadaria, cCafe, cClinica, cBarbearia, cAcademia] = customers;
  const validUntil = isoDateOffset(10);

  // 5. Oito orçamentos cobrindo TODAS as colunas do funil + histórico de faturamento dos últimos meses
  const { data: quotes, error: quoteError } = await access.supabase
    .from("quotes")
    .insert([
      {
        customer_id: cAcademia.id,
        customer_name: cAcademia.name,
        company: cAcademia.company_name,
        phone: cAcademia.phone,
        email: cAcademia.email,
        service: "Kit Sinalização Interna + Adesivos de Vidro [Exemplo]",
        dimensions: "Diversas medidas",
        material: "PVC 5mm + Vinil Jateado",
        details: "12 placas de setor + faixa de vidro jateado na entrada principal.",
        quantity: 13,
        status: "novo",
        source: "interno",
        subtotal: 1850,
        discount: 0,
        estimated_value: 1850,
        valid_until: validUntil,
        payment_terms: "50% na aprovação e 50% na entrega",
        delivery_days: 5,
        installation_included: true,
        freight: 0,
        created_by: access.user.id,
      },
      {
        customer_id: cCafe.id,
        customer_name: cCafe.name,
        company: cCafe.company_name,
        phone: cCafe.phone,
        email: cCafe.email,
        service: "Fachada em ACM + Banner promocional [Exemplo]",
        dimensions: "3,00 × 1,00 m",
        material: "ACM 3mm + Lona 440g",
        details: "Orçamento demonstrativo pronto para testar proposta pública e fechamento.",
        quantity: 3,
        status: "em_analise",
        source: "interno",
        subtotal: 2680,
        discount: 0,
        estimated_value: 2680,
        valid_until: validUntil,
        payment_terms: "50% na aprovação e 50% na entrega",
        delivery_days: 7,
        installation_included: true,
        freight: 0,
        created_by: access.user.id,
      },
      {
        customer_id: cBarbearia.id,
        customer_name: cBarbearia.name,
        company: cBarbearia.company_name,
        phone: cBarbearia.phone,
        email: cBarbearia.email,
        service: "Luminoso Backlight Redondo 80cm + Vitrine [Exemplo]",
        dimensions: "Ø 80 cm + 2,40 × 1,20 m",
        material: "Acrílico 4mm + LED + Vinil",
        details: "Luminoso dupla face com iluminação LED 6500K e aplicação na vitrine.",
        quantity: 2,
        status: "aguardando_cliente",
        source: "interno",
        subtotal: 3150,
        discount: 0,
        estimated_value: 3150,
        valid_until: isoDateOffset(2),
        payment_terms: "50% entrada via PIX + 50% na instalação",
        delivery_days: 8,
        installation_included: true,
        freight: 0,
        created_by: access.user.id,
      },
      {
        customer_id: cClinica.id,
        customer_name: cClinica.name,
        company: cClinica.company_name,
        phone: cClinica.phone,
        email: cClinica.email,
        service: "Recepção Letra Caixa Acrílico + Placas de Sala [Exemplo]",
        dimensions: "1,80 × 0,65 m",
        material: "Acrílico Cast 4mm + Espaçadores Inox",
        details: "Logotipo da clínica em acrílico espelhado dourado sobre painel e 8 placas de consultório.",
        quantity: 9,
        status: "aprovado",
        source: "interno",
        subtotal: 4200,
        discount: 0,
        estimated_value: 4200,
        valid_until: validUntil,
        payment_terms: "50% entrada + 50% na instalação",
        delivery_days: 6,
        installation_included: true,
        freight: 0,
        created_by: access.user.id,
      },
      {
        customer_id: cPadaria.id,
        customer_name: cPadaria.name,
        company: cPadaria.company_name,
        phone: cPadaria.phone,
        email: cPadaria.email,
        service: "Fachada ACM 4,20m + Letras Caixa LED [Exemplo]",
        dimensions: "4,20 × 1,10 m",
        material: "ACM 3mm Preto + PVC 15mm + LED",
        details: "Revestimento completo da fachada com estrutura metalon e letras caixa iluminadas.",
        quantity: 1,
        status: "convertido",
        source: "interno",
        subtotal: 5490,
        discount: 0,
        estimated_value: 5490,
        valid_until: validUntil,
        payment_terms: "50% na aprovação e 50% na conclusão",
        delivery_days: 10,
        installation_included: true,
        freight: 0,
        created_by: access.user.id,
      },
      {
        customer_id: cCafe.id,
        customer_name: cCafe.name,
        company: cCafe.company_name,
        phone: cCafe.phone,
        email: cCafe.email,
        service: "Totem Externo ACM 2,40m + Cardápio de Mesa [Exemplo]",
        dimensions: "2,40 × 0,70 m",
        material: "ACM 3mm + Acrílico 4mm",
        details: "Totem externo iluminado com base chumbada + 15 displays de acrílico.",
        quantity: 16,
        status: "convertido",
        source: "interno",
        subtotal: 6800,
        discount: 0,
        estimated_value: 6800,
        valid_until: validUntil,
        payment_terms: "À vista no PIX",
        delivery_days: 12,
        installation_included: true,
        freight: 0,
        created_by: access.user.id,
      },
      {
        customer_id: cPadaria.id,
        customer_name: cPadaria.name,
        company: cPadaria.company_name,
        phone: cPadaria.phone,
        email: cPadaria.email,
        service: "Adesivagem Frota 2 Fiorinos [Exemplo]",
        dimensions: "2 veículos completos",
        material: "Vinil Automotivo Impresso + Laminação",
        details: "Envelopamento parcial das laterais e traseira dos 2 utilitários de entrega.",
        quantity: 2,
        status: "convertido",
        source: "interno",
        subtotal: 3900,
        discount: 0,
        estimated_value: 3900,
        valid_until: isoMonthDayOffset(-1, 20),
        payment_terms: "PIX na entrega",
        delivery_days: 4,
        installation_included: true,
        freight: 0,
        created_by: access.user.id,
      },
      {
        customer_id: cClinica.id,
        customer_name: cClinica.name,
        company: cClinica.company_name,
        phone: cClinica.phone,
        email: cClinica.email,
        service: "Sinalização Corporativa 24 Placas Acrílico [Exemplo]",
        dimensions: "30 × 15 cm",
        material: "Acrílico 4mm + Impressão UV",
        details: "Placas de identificação dos consultórios e áreas comuns.",
        quantity: 24,
        status: "convertido",
        source: "interno",
        subtotal: 4650,
        discount: 0,
        estimated_value: 4650,
        valid_until: isoMonthDayOffset(-2, 18),
        payment_terms: "Boleto 15 dias",
        delivery_days: 6,
        installation_included: true,
        freight: 0,
        created_by: access.user.id,
      },
    ])
    .select("id, number, service");

  if (quoteError || !quotes || quotes.length < 8) {
    return Response.json({ error: "Não foi possível criar os orçamentos de exemplo." }, { status: 500 });
  }

  const [qNovo, qAnalise, qAguardando, qAprovado, qPadariaAtual, qTotemCafe, qFrotaAnt, qPlacasAnt2] = quotes;

  // 6. Itens detalhados nos principais orçamentos
  await access.supabase.from("quote_items").insert([
    {
      quote_id: qAnalise.id,
      description: "Revestimento de fachada em ACM 3mm Preto Fosco [Exemplo]",
      service_type: "router_cnc",
      material: "ACM 3mm Preto Fosco [Exemplo]",
      width_mm: 3000,
      height_mm: 1000,
      quantity: 1,
      unit: "un",
      unit_cost: 1120,
      unit_price: 2200,
      production_notes: "Usinagem com dobra de 30mm e fixação estrutural.",
      pricing_source: "manual",
      sort_order: 0,
    },
    {
      quote_id: qAnalise.id,
      description: "Banner promocional em Lona 440g com ilhós [Exemplo]",
      service_type: "impressao",
      material: "Lona 440g Brilho [Exemplo]",
      width_mm: 1200,
      height_mm: 2000,
      quantity: 2,
      unit: "un",
      unit_cost: 95,
      unit_price: 240,
      production_notes: "Acabamento com bastão, cordão e ilhós nas laterais.",
      pricing_source: "manual",
      sort_order: 1,
    },
    {
      quote_id: qPadariaAtual.id,
      description: "Fachada ACM 3mm Preto Fosco 4,20 × 1,10 m com estrutura [Exemplo]",
      service_type: "router_cnc",
      material: "ACM 3mm Preto Fosco [Exemplo]",
      width_mm: 4200,
      height_mm: 1100,
      quantity: 1,
      unit: "un",
      unit_cost: 1780,
      unit_price: 3490,
      production_notes: "Usinar e dobrar módulos de ACM; conferir nível da estrutura na instalação.",
      pricing_source: "manual",
      sort_order: 0,
    },
    {
      quote_id: qPadariaAtual.id,
      description: "Letras caixa em PVC 15mm pintado com módulos LED [Exemplo]",
      service_type: "router_cnc",
      material: "PVC Expandido 10mm Branco [Exemplo]",
      width_mm: 3200,
      height_mm: 550,
      quantity: 1,
      unit: "conjunto",
      unit_cost: 760,
      unit_price: 2000,
      production_notes: "Pintura automotiva dourada + fonte 12V blindada IP67.",
      pricing_source: "manual",
      sort_order: 1,
    },
    {
      quote_id: qTotemCafe.id,
      description: "Totem externo ACM 2,40 × 0,70 m com iluminação LED [Exemplo]",
      service_type: "router_cnc",
      material: "ACM 3mm Preto Fosco [Exemplo]",
      width_mm: 700,
      height_mm: 2400,
      quantity: 1,
      unit: "un",
      unit_cost: 2450,
      unit_price: 5600,
      production_notes: "Chumbador reforçado + acrílico leitoso vazado.",
      pricing_source: "manual",
      sort_order: 0,
    },
    {
      quote_id: qTotemCafe.id,
      description: "Displays de mesa em Acrílico 4mm cortados a laser [Exemplo]",
      service_type: "laser",
      material: "Acrílico Cast 4mm Cristal [Exemplo]",
      width_mm: 150,
      height_mm: 210,
      quantity: 15,
      unit: "un",
      unit_cost: 32,
      unit_price: 80,
      production_notes: "Corte laser com polimento de borda e dobra em L.",
      pricing_source: "manual",
      sort_order: 1,
    },
    {
      quote_id: qAprovado.id,
      description: "Logotipo recepção em Acrílico espelhado + 8 placas de sala [Exemplo]",
      service_type: "laser",
      material: "Acrílico Cast 4mm Cristal [Exemplo]",
      width_mm: 1800,
      height_mm: 650,
      quantity: 9,
      unit: "un",
      unit_cost: 1450,
      unit_price: 4200,
      production_notes: "Levar gabarito de instalação em papel plotado.",
      pricing_source: "manual",
      sort_order: 0,
    },
    {
      quote_id: qNovo.id,
      description: "Kit 12 placas de setor + adesivo jateado entrada [Exemplo]",
      service_type: "impressao",
      material: "PVC Expandido 10mm Branco [Exemplo]",
      width_mm: 400,
      height_mm: 200,
      quantity: 13,
      unit: "un",
      unit_cost: 620,
      unit_price: 1850,
      production_notes: "Aplicação com fita VHB 3M.",
      pricing_source: "manual",
      sort_order: 0,
    },
    {
      quote_id: qAguardando.id,
      description: "Luminoso Backlight redondo Ø 80cm + adesivo vitrine [Exemplo]",
      service_type: "laser",
      material: "Acrílico Cast 4mm Cristal [Exemplo]",
      width_mm: 800,
      height_mm: 800,
      quantity: 2,
      unit: "un",
      unit_cost: 1180,
      unit_price: 3150,
      production_notes: "Suporte lateral reforçado em aço galvanizado.",
      pricing_source: "manual",
      sort_order: 0,
    },
  ]);

  // 7. Cinco Ordens de Serviço no Kanban PCP e na Agenda Visual de Instalação
  const baseOrders = [
    {
      quote_id: qAprovado.id,
      title: "Recepção Letra Caixa Acrílico — Clínica Sorriso [Exemplo]",
      description: "Conferir arquivo em curvas, cortar acrílico no laser e levar gabarito de fixação.",
      stage: "arte",
      priority: "normal",
      due_at: `${isoDateOffset(4)}T23:59:59-03:00`,
      scheduled_start_at: `${isoDateOffset(1)}T08:00:00-03:00`,
      created_by: access.user.id,
      delivery_mode: "instalacao",
      scheduled_time: "14:00",
      site_address: "Av. Higienópolis, 890 · Centro · Londrina - PR",
      site_notes: "Instalar fora do horário de pico; falar com Dra. Juliana na recepção.",
    },
    {
      quote_id: qPadariaAtual.id,
      title: "Fachada ACM 4,20m + Letras LED — Padaria Pão Dourado [Exemplo]",
      description: "Usinar chapas de ACM na router, montar estrutura metalon e testar fonte LED antes de sair.",
      stage: "producao",
      priority: "alta",
      due_at: `${isoDateOffset(2)}T23:59:59-03:00`,
      scheduled_start_at: `${isoDateOffset(0)}T08:00:00-03:00`,
      created_by: access.user.id,
      delivery_mode: "instalacao",
      scheduled_time: "09:00",
      site_address: "Rua das Flores, 310 · Centro · Curitiba - PR",
      site_notes: "Levar escada extensível 6m, furadeira de impacto e silicone PU preto.",
    },
    {
      quote_id: qTotemCafe.id,
      title: "Totem Externo ACM 2,40m — Café Central [Exemplo]",
      description: "Finalizar acabamento de bordas, testar iluminação interna e embalar displays.",
      stage: "acabamento",
      priority: "alta",
      due_at: `${isoDateOffset(1)}T23:59:59-03:00`,
      scheduled_start_at: `${isoDateOffset(-1)}T08:00:00-03:00`,
      created_by: access.user.id,
      delivery_mode: "instalacao",
      scheduled_time: "10:30",
      site_address: "Av. Paulista, 1420 · Bela Vista · São Paulo - SP",
      site_notes: "Acesso pela garagem lateral; ponto 220V já pronto no jardim frontal.",
    },
    {
      quote_id: null,
      title: "Adesivo Vitrine Promocional — Barbearia Brava [Exemplo]",
      description: "OS rápida avulsa: aplicar adesivo recorte branco na vitrine principal.",
      stage: "instalacao",
      priority: "urgente",
      due_at: `${isoDateOffset(0)}T23:59:59-03:00`,
      scheduled_start_at: `${isoDateOffset(0)}T08:00:00-03:00`,
      created_by: access.user.id,
      delivery_mode: "instalacao",
      scheduled_time: "15:00",
      site_address: "Av. Brasil, 615 · Zona 01 · Maringá - PR",
      site_notes: "Levar álcool isopropílico, espátula de feltro e estilete 30°.",
    },
    {
      quote_id: qFrotaAnt.id,
      title: "Adesivagem Frota 2 Fiorinos — Padaria Pão Dourado [Exemplo]",
      description: "Aplicação concluída e veículos entregues ao cliente com garantia.",
      stage: "concluido",
      priority: "normal",
      due_at: `${isoDateOffset(-4)}T23:59:59-03:00`,
      scheduled_start_at: `${isoDateOffset(-6)}T08:00:00-03:00`,
      completed_at: `${isoDateOffset(-4)}T17:30:00-03:00`,
      created_by: access.user.id,
      delivery_mode: "retirada",
      scheduled_time: "17:00",
      site_address: "Rua das Flores, 310 · Centro · Curitiba - PR",
      site_notes: "Entregue sem pendências.",
    },
  ];

  const orderInsert = await access.supabase.from("production_orders").insert(baseOrders);
  if (orderInsert.error?.code === "42703") {
    // Fallback se a migration de agendamento de entrega ainda não tiver sido aplicada
    const minimalOrders = baseOrders.map((o) => ({
      quote_id: o.quote_id,
      title: o.title,
      description: o.description,
      stage: o.stage,
      priority: o.priority,
      due_at: o.due_at,
      scheduled_start_at: o.scheduled_start_at,
      ...(o.completed_at ? { completed_at: o.completed_at } : {}),
      created_by: o.created_by,
    }));
    await access.supabase.from("production_orders").insert(minimalOrders);
  }

  // 8. Pagamentos recebidos (últimos meses + mês atual) e Contas a Receber para preencher gráficos e recibos
  const { data: payments } = await access.supabase
    .from("quote_payments")
    .insert([
      {
        quote_id: qPlacasAnt2.id,
        amount: 4650,
        payment_type: "integral",
        payment_method: "boleto",
        received_on: isoMonthDayOffset(-2, 16),
        notes: "Pagamento demonstrativo [Exemplo]",
        created_by: access.user.id,
      },
      {
        quote_id: qFrotaAnt.id,
        amount: 3900,
        payment_type: "integral",
        payment_method: "pix",
        received_on: isoMonthDayOffset(-1, 14),
        notes: "Pagamento demonstrativo [Exemplo]",
        created_by: access.user.id,
      },
      {
        quote_id: qTotemCafe.id,
        amount: 6800,
        payment_type: "integral",
        payment_method: "pix",
        received_on: isoDateOffset(-3),
        notes: "Pagamento demonstrativo [Exemplo]",
        created_by: access.user.id,
      },
      {
        quote_id: qPadariaAtual.id,
        amount: 2745,
        payment_type: "entrada",
        payment_method: "pix",
        received_on: isoDateOffset(-2),
        notes: "Sinal 50% fachada ACM [Exemplo]",
        created_by: access.user.id,
      },
    ])
    .select("id, quote_id, amount, received_on, payment_method");

  const payTotem = payments?.find((p) => p.quote_id === qTotemCafe.id);
  const payPadaria = payments?.find((p) => p.quote_id === qPadariaAtual.id);

  await access.supabase.from("receivable_installments").insert([
    {
      quote_id: qTotemCafe.id,
      installment_number: 1,
      due_date: isoDateOffset(-3),
      amount: 6800,
      payment_method: "pix",
      status: "recebido",
      received_on: isoDateOffset(-3),
      received_amount: 6800,
      quote_payment_id: payTotem?.id ?? null,
      received_by: access.user.id,
      notes: "Recebimento demonstrativo [Exemplo]",
    },
    {
      quote_id: qPadariaAtual.id,
      installment_number: 1,
      due_date: isoDateOffset(-2),
      amount: 2745,
      payment_method: "pix",
      status: "recebido",
      received_on: isoDateOffset(-2),
      received_amount: 2745,
      quote_payment_id: payPadaria?.id ?? null,
      received_by: access.user.id,
      notes: "Entrada 50% [Exemplo]",
    },
    {
      quote_id: qPadariaAtual.id,
      installment_number: 2,
      due_date: isoDateOffset(5),
      amount: 2745,
      payment_method: "pix",
      status: "pendente",
      notes: "Saldo 50% na entrega da fachada [Exemplo]",
    },
    {
      quote_id: qAprovado.id,
      installment_number: 1,
      due_date: isoDateOffset(3),
      amount: 2100,
      payment_method: "pix",
      status: "pendente",
      notes: "Entrada 50% recepção Clínica Sorriso [Exemplo]",
    },
  ]);

  return Response.json(
    {
      seeded: true,
      quoteNumber: qPadariaAtual.number,
      message: "Pacote completo de demonstração carregado! Explore Visão geral, Orçamentos, Produção/Agenda, Estoque e Financeiro.",
    },
    { status: 201 },
  );
}

export async function DELETE() {
  const access = await getManagementAccess(["admin"]);
  if ("response" in access) return access.response;

  // 1. Localiza todos os orçamentos demonstrativos da organização ativa
  const { data: demoQuotes } = await access.supabase
    .from("quotes")
    .select("id")
    .ilike("service", DEMO_PATTERN);
  const demoQuoteIds = (demoQuotes ?? []).map((q) => q.id);

  // 2. Remove dependências respeitando FKs ON DELETE RESTRICT (parcelas -> pagamentos -> OS -> itens -> orçamentos)
  if (demoQuoteIds.length > 0) {
    await access.supabase.from("receivable_installments").delete().in("quote_id", demoQuoteIds);
    await access.supabase.from("quote_payments").delete().in("quote_id", demoQuoteIds);
    await access.supabase.from("production_orders").delete().in("quote_id", demoQuoteIds);
    await access.supabase.from("quote_items").delete().in("quote_id", demoQuoteIds);
    await access.supabase.from("quotes").delete().in("id", demoQuoteIds);
  }

  // 3. Remove também eventuais OS avulsas [Exemplo] e demais cadastros demonstrativos
  await access.supabase.from("production_orders").delete().ilike("title", DEMO_PATTERN);
  await access.supabase.from("customers").delete().ilike("name", DEMO_PATTERN);
  await access.supabase.from("pricing_machines").delete().ilike("name", DEMO_PATTERN);
  await access.supabase.from("inventory_items").delete().ilike("name", DEMO_PATTERN);
  await access.supabase.from("pricing_materials").delete().ilike("name", DEMO_PATTERN);

  return Response.json({
    cleared: true,
    message: "Todos os dados de exemplo foram removidos com segurança.",
  });
}
