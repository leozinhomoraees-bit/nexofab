import type { Metadata } from "next";
import Link from "next/link";
import { ProposalConfigurator, type ProposalItem } from "../[token]/proposal-configurator";
import "../[token]/proposal.css";

export const metadata: Metadata = {
  title: "Proposta Comercial #142 (Exemplo Interativo) | NexoFab",
  description:
    "Veja na prática como o seu cliente recebe, escolhe opções e aprova um orçamento profissional pelo celular com o NexoFab.",
  robots: { index: false, follow: false },
};

const demoItems: ProposalItem[] = [
  {
    id: "demo-acm",
    description: "Painel Fachada ACM 3mm Preto Fosco com estrutura metálica galvanizada",
    service_type: "Fachada ACM",
    material: "ACM 3mm Preto Fosco · Tubo 30×20mm",
    width_mm: 3200,
    height_mm: 900,
    quantity: 1,
    unit: "un",
    unit_price: 2180,
    total: 2180,
    sort_order: 1,
  },
  {
    id: "demo-adesivo",
    description: "Adesivo vinil recorte eletrônico para vitrine (logo + horário de atendimento)",
    service_type: "Adesivagem",
    material: "Vinil polimérico recorte · Aplicação inclusa",
    width_mm: 1200,
    height_mm: 600,
    quantity: 2,
    unit: "un",
    unit_price: 190,
    total: 380,
    sort_order: 2,
  },
  {
    id: "demo-pvc",
    description: "Letra Caixa PVC Expandido 15mm com pintura automotiva fosca",
    service_type: "Router CNC",
    material: "PVC 15mm · Corte Router CNC + gabarito de fixação",
    width_mm: 2400,
    height_mm: 420,
    quantity: 1,
    unit: "cj",
    unit_price: 1290,
    total: 1290,
    sort_order: 3,
    option_group: "Acabamento do Letreiro Principal",
    selected_by_customer: true,
  },
  {
    id: "demo-led",
    description: "Letra Caixa Acrílico 3mm com iluminação LED frontal + fonte blindada",
    service_type: "Luminoso LED",
    material: "Acrílico 3mm + Módulos LED IP67 + Fonte 12V",
    width_mm: 2400,
    height_mm: 420,
    quantity: 1,
    unit: "cj",
    unit_price: 2140,
    total: 2140,
    sort_order: 4,
    option_group: "Acabamento do Letreiro Principal",
    selected_by_customer: false,
  },
];

function formatBrDate(daysOffset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toLocaleDateString("pt-BR");
}

export default function DemoProposalPage() {
  const issuedAt = formatBrDate(0);
  const validUntil = formatBrDate(10);

  return (
    <main className="public-proposal-page">
      <div className="proposal-demo-banner no-print">
        <div>
          <small>EXEMPLO INTERATIVO NEXOFAB</small>
          <b>É exatamente assim que seu cliente recebe o orçamento no WhatsApp</b>
          <p>
            Experimente trocar a opção do letreiro abaixo e clicar em &ldquo;Aprovar proposta&rdquo; para ver como funciona.
          </p>
        </div>
        <Link href="/cadastro" className="proposal-demo-cta">
          Testar 7 dias grátis →
        </Link>
      </div>

      <section className="public-proposal">
        <header className="proposal-brand">
          <div className="proposal-brand-identity">
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                background: "linear-gradient(135deg, #c6f054, #14b8a6)",
                color: "#050b12",
                fontWeight: 900,
                fontSize: 18,
                display: "grid",
                placeItems: "center",
                flexShrink: 0,
              }}
            >
              VP
            </div>
            <div style={{ display: "grid", gap: 2, textAlign: "left" }}>
              <b style={{ color: "#fff", fontSize: 17 }}>Visual Prime Comunicação Visual</b>
              <small style={{ color: "#a9c4c1", fontSize: 10, letterSpacing: "0.06em" }}>
                EXEMPLO · AQUI VAI A LOGO DA SUA GRÁFICA
              </small>
            </div>
          </div>
          <div className="proposal-brand-number">
            <small>PROPOSTA COMERCIAL</small>
            <b>#142</b>
          </div>
        </header>

        <div className="proposal-intro">
          <div>
            <small>PREPARADA PARA</small>
            <h1>Café Central Ltda</h1>
            <p>A/C Marina Costa</p>
          </div>
          <dl>
            <div>
              <dt>Emissão</dt>
              <dd>{issuedAt}</dd>
            </div>
            <div>
              <dt>Validade</dt>
              <dd>{validUntil}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd className="status-enviado">Aguardando resposta</dd>
            </div>
          </dl>
        </div>

        <div className="proposal-title">
          <small>PROJETO</small>
          <h2>Fachada ACM Preto Fosco + Letra Caixa + Vitrine</h2>
          <p>
            Produção completa em ACM 3mm com dobra reforçada, recorte de precisão em Router CNC, instalação no local e
            garantia de 12 meses contra defeitos de fabricação.
          </p>
        </div>

        <ProposalConfigurator
          items={demoItems}
          token="exemplo"
          status="enviado"
          quoteNumber={142}
          freight={0}
          discount={0}
          deliveryDays={7}
          paymentTerms="50% na aprovação (PIX) + 50% na instalação (ou 3x sem juros)"
          installationIncluded={true}
          expired={false}
          demoMode={true}
        />

        <footer className="proposal-footer">
          <div>
            <b>Visual Prime Comunicação Visual (Exemplo)</b>
            <span>CNPJ 00.000.000/0001-00</span>
            <span>Av. das Indústrias, 420 · Centro · São Paulo/SP</span>
          </div>
          <div>
            <span>Orçamento gerado automaticamente pelo NexoFab</span>
            <span>WhatsApp (11) 99999-0000 · contato@suagrafica.com.br</span>
          </div>
        </footer>
      </section>
    </main>
  );
}
