import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { Building2, FileText, ScrollText, Receipt, Wallet, FileUp, Layers, BarChart3, HardHat, TrendingUp, Calendar, Users, Boxes, ArrowRight } from "lucide-react";
import { Image } from "@/components/ui/image";

const features = [
  { icon: Building2, title: "Empreendimentos", desc: "Cadastre empreendimentos, blocos e unidades com custo por m², prazo de obra e VGV." },
  { icon: Boxes, title: "Estoque de Unidades", desc: "Controle disponibilidade, reservas e vendas por torre, andar e posição." },
  { icon: FileText, title: "Propostas", desc: "Registre propostas com entrada, parcelas, reforços e índice de atualização." },
  { icon: ScrollText, title: "Contratos", desc: "Formalize contratos, calcule comissões e gere parcelas automaticamente." },
  { icon: Receipt, title: "Parcelas", desc: "Acompanhe vencimentos, atualização monetária e pagamentos online via Stripe." },
  { icon: Users, title: "Compradores", desc: "Cadastro completo de compradores com renda, profissão e histórico." },
  { icon: Wallet, title: "Lançamentos", desc: "Receitas e despesas por empreendimento, com conciliação de notas fiscais." },
  { icon: FileUp, title: "Importar NF-e", desc: "Importe notas e desagregue itens por fase de obra automaticamente." },
  { icon: Layers, title: "Fases de Obra", desc: "Classifique custos por fase e acompanhe o cronograma físico-financeiro." },
  { icon: BarChart3, title: "Relatórios / DRE", desc: "DRE consolidado, fluxo de caixa e análise de custo por fase." },
  { icon: HardHat, title: "Fornecedores", desc: "Contratos de fornecedores, medições e controle de pagamentos." },
  { icon: TrendingUp, title: "Índices", desc: "INCC, IPCA, IGP-M e SELIC para atualização monetária de parcelas." },
  { icon: Calendar, title: "Agenda", desc: "Vencimentos, reuniões de obra, vistorias e compromissos com fornecedores." },
];

export default function Landing() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const email = params.get("email");
    const convite = params.get("convite");
    const invite = params.get("invite");
    if (email || convite || invite) {
      const q = new URLSearchParams();
      if (email) q.set("email", email);
      if (convite) q.set("convite", convite);
      window.location.replace(`/register?${q.toString()}`);
    }
  }, []);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Image
              src="https://media.base44.com/images/public/6a52b53ec06fd769adf1edab/482304f0e_prumo_logo_512x512.png"
              alt="Prumo Web"
              fittingType="fill"
              className="w-9 h-9 rounded-lg overflow-hidden flex-shrink-0"
            />
            <div>
              <p className="font-bold text-sm leading-tight text-slate-900">Prumo Web</p>
              <p className="text-[10px] text-slate-500 leading-tight">Gestão Imobiliária</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/dashboard" className="text-sm font-medium text-slate-700 hover:text-slate-900 hidden sm:inline">
              Acessar sistema
            </Link>
            <Link
              to="/cadastro-empresa"
              className="inline-flex items-center gap-2 bg-[#E07B39] hover:bg-[#c96a2e] text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              Cadastrar
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1541888946335-d18bb9d16968?auto=format&fit=crop&w=1600&q=80"
            alt="Obra de construção civil"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#1B3A5C]/95 via-[#1B3A5C]/85 to-[#1B3A5C]/60" />
        </div>
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-24 sm:py-32">
          <div className="max-w-2xl">
            <span className="inline-block bg-white/10 text-white/90 text-xs font-medium px-3 py-1 rounded-full mb-5 border border-white/20">
              Para incorporadoras e construtoras
            </span>
            <h1 className="text-4xl sm:text-5xl font-bold text-white leading-tight">
              Toda a gestão da sua construtora em um só lugar
            </h1>
            <p className="text-lg text-white/80 mt-5 leading-relaxed">
            Gerencie estoque de unidades, contratos com atualização monetária, fluxo de caixa, custos por nota e fase de obra, e a agenda da obra — de forma centralizada e multiempresa.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 mt-8">
              <Link
                to="/cadastro-empresa"
                className="inline-flex items-center justify-center gap-2 bg-[#E07B39] hover:bg-[#c96a2e] text-white font-medium px-6 py-3 rounded-lg transition-colors"
              >
                Cadastrar minha empresa
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/dashboard"
                className="inline-flex items-center justify-center bg-white/10 hover:bg-white/20 text-white font-medium px-6 py-3 rounded-lg border border-white/20 transition-colors"
              >
                Acessar o sistema
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="text-3xl font-bold text-slate-900">Funcionalidades completas</h2>
          <p className="text-slate-500 mt-3">
            Do lançamento do empreendimento à entrega das chaves, tudo integrado.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="border border-slate-200 rounded-xl p-6 hover:shadow-md hover:border-[#1B3A5C]/30 transition-all bg-white">
                <div className="w-11 h-11 rounded-lg bg-[#1B3A5C]/10 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-[#1B3A5C]" />
                </div>
                <h3 className="font-semibold text-slate-900">{f.title}</h3>
                <p className="text-sm text-slate-500 mt-2 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Highlight with image */}
      <section className="bg-[#F8F9FA] border-y border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl font-bold text-slate-900">Controle financeiro de ponta a ponta</h2>
            <p className="text-slate-500 mt-4 leading-relaxed">
              Importe notas fiscais e desagregue os custos por fase de obra. Calcule o DRE consolidado,
              acompanhe o fluxo de caixa e a margem realizada de cada empreendimento — com atualização
              monetária automática das parcelas por INCC, IPCA, IGP-M ou SELIC.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                "DRE consolidado por empreendimento",
                "Custos por nota e por fase de obra",
                "Atualização monetária de parcelas",
                "Pagamentos online via Stripe",
              ].map((item) => (
                <li key={item} className="flex items-center gap-3 text-slate-700">
                  <div className="w-5 h-5 rounded-full bg-[#E07B39]/15 flex items-center justify-center flex-shrink-0">
                    <div className="w-2 h-2 rounded-full bg-[#E07B39]" />
                  </div>
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl overflow-hidden shadow-xl">
            <img
              src="https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1200&q=80"
              alt="Edifício em construção"
              className="w-full h-full object-cover aspect-[4/3]"
            />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20 text-center">
        <h2 className="text-3xl font-bold text-slate-900">Pronto para testar o Prumo Web?</h2>
        <p className="text-slate-500 mt-3 max-w-xl mx-auto">
          Cadastre sua empresa e comece a usar agora mesmo. Plano trial sem compromisso.
        </p>
        <Link
          to="/cadastro-empresa"
          className="inline-flex items-center justify-center gap-2 bg-[#E07B39] hover:bg-[#c96a2e] text-white font-medium px-8 py-3.5 rounded-lg transition-colors mt-8"
        >
          Cadastrar minha empresa
          <ArrowRight className="w-4 h-4" />
        </Link>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Image
              src="https://media.base44.com/images/public/6a52b53ec06fd769adf1edab/482304f0e_prumo_logo_512x512.png"
              alt="Prumo Web"
              fittingType="fill"
              className="w-8 h-8 rounded-lg overflow-hidden flex-shrink-0"
            />
            <p className="font-bold text-sm text-slate-900">Prumo Web</p>
          </div>
          <p className="text-xs text-slate-500">© 2026 Prumo Web · Gestão Imobiliária para Incorporadoras</p>
        </div>
      </footer>
    </div>
  );
}