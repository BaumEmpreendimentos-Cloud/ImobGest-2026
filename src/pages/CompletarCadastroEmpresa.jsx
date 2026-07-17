import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Building2, Loader2, MapPin, Phone, User, MessageCircle } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

export default function CompletarCadastroEmpresa() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [empresa, setEmpresa] = useState(null);
  const [docTipo, setDocTipo] = useState("cnpj");
  const [form, setForm] = useState({
    documento: "",
    cep: "",
    endereco: "",
    numero: "",
    complemento: "",
    bairro: "",
    cidade: "",
    estado: "",
    telefone: "",
    responsavel: "",
    temWhats: false,
    whatsapp: "",
    autorizaWhats: true,
  });

  useEffect(() => {
    if (!user?.empresa_id) { window.location.href = "/dashboard"; return; }
    let active = true;
    base44.entities.Empresa.get(user.empresa_id)
      .then((e) => {
        if (!active) return;
        setEmpresa(e);
        setForm((f) => ({
          ...f,
          documento: e?.cnpj || "",
          cep: e?.cep || "",
          endereco: e?.endereco || "",
          numero: e?.numero || "",
          complemento: e?.complemento || "",
          bairro: e?.bairro || "",
          cidade: e?.cidade || "",
          estado: e?.estado || "",
          telefone: e?.telefone || "",
          responsavel: e?.responsavel || "",
          temWhats: !!(e?.whatsapp),
          whatsapp: e?.whatsapp || "",
          autorizaWhats: e?.whatsapp_autorizado ?? true,
        }));
      })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user?.empresa_id]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSave = async (e) => {
    e.preventDefault();
    if (!empresa) return;
    if (!form.documento.trim()) { toast({ title: "Informe o CNPJ/CPF", variant: "destructive" }); return; }
    if (!form.endereco.trim() || !form.cidade.trim() || !form.estado.trim()) {
      toast({ title: "Endereço incompleto", description: "Preencha endereço, cidade e estado.", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      await base44.entities.Empresa.update(empresa.id, {
        cnpj: form.documento,
        cep: form.cep,
        endereco: form.endereco,
        numero: form.numero,
        complemento: form.complemento,
        bairro: form.bairro,
        cidade: form.cidade,
        estado: form.estado,
        telefone: form.telefone,
        responsavel: form.responsavel,
        whatsapp: form.temWhats ? form.whatsapp : "",
        whatsapp_autorizado: form.temWhats ? form.autorizaWhats : false,
        cadastro_completo: true,
      });
      toast({ title: "Cadastro concluído!", description: "Bem-vindo ao ConstrutoraPRO." });
      window.location.href = "/dashboard";
    } catch (err) {
      toast({ title: "Erro ao salvar", description: err.message || "Tente novamente.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-[#1B3A5C]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-[#1B3A5C] text-white py-4 px-6 flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-[#E07B39] flex items-center justify-center">
          <Building2 className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="font-bold text-sm leading-tight">ConstrutoraPRO</h1>
          <p className="text-white/50 text-[10px]">Concluir cadastro da empresa</p>
        </div>
      </header>

      <main className="flex-1 flex items-start justify-center px-4 py-8">
        <div className="w-full max-w-2xl bg-white rounded-xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-slate-800 mb-1">Complete o cadastro da sua empresa</h2>
          <p className="text-slate-500 text-sm mb-6">Precisamos de algumas informações para finalizar sua conta.</p>

          <form onSubmit={handleSave} className="space-y-5">
            {/* Documento */}
            <div className="space-y-2">
              <Label>CNPJ ou CPF *</Label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDocTipo("cnpj")}
                  className={cn(
                    "px-4 py-1.5 rounded-md text-sm font-medium border transition-colors",
                    docTipo === "cnpj" ? "bg-[#1B3A5C] text-white border-[#1B3A5C]" : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
                  )}
                >
                  CNPJ
                </button>
                <button
                  type="button"
                  onClick={() => setDocTipo("cpf")}
                  className={cn(
                    "px-4 py-1.5 rounded-md text-sm font-medium border transition-colors",
                    docTipo === "cpf" ? "bg-[#1B3A5C] text-white border-[#1B3A5C]" : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
                  )}
                >
                  CPF
                </button>
              </div>
              <Input
                placeholder={docTipo === "cnpj" ? "00.000.000/0000-00" : "000.000.000-00"}
                value={form.documento}
                onChange={set("documento")}
                required
              />
            </div>

            {/* Endereço */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-slate-700">
                <MapPin className="w-4 h-4 text-[#E07B39]" />
                <span className="text-sm font-medium">Endereço completo *</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="col-span-1 space-y-1.5">
                  <Label htmlFor="cep" className="text-xs">CEP</Label>
                  <Input id="cep" placeholder="00000-000" value={form.cep} onChange={set("cep")} />
                </div>
                <div className="col-span-1 sm:col-span-2 space-y-1.5">
                  <Label htmlFor="endereco" className="text-xs">Logradouro *</Label>
                  <Input id="endereco" placeholder="Rua, Av..." value={form.endereco} onChange={set("endereco")} required />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="numero" className="text-xs">Número</Label>
                  <Input id="numero" placeholder="S/N" value={form.numero} onChange={set("numero")} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="complemento" className="text-xs">Complemento</Label>
                  <Input id="complemento" placeholder="Sala, apto..." value={form.complemento} onChange={set("complemento")} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bairro" className="text-xs">Bairro</Label>
                  <Input id="bairro" placeholder="Centro" value={form.bairro} onChange={set("bairro")} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="estado" className="text-xs">UF *</Label>
                  <Input id="estado" placeholder="SP" value={form.estado} onChange={set("estado")} required />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cidade" className="text-xs">Cidade *</Label>
                <Input id="cidade" placeholder="São Paulo" value={form.cidade} onChange={set("cidade")} required />
              </div>
            </div>

            {/* Contato */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="telefone" className="text-xs flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-slate-400" /> Telefone *</Label>
                <Input id="telefone" placeholder="(00) 00000-0000" value={form.telefone} onChange={set("telefone")} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="responsavel" className="text-xs flex items-center gap-1"><User className="w-3.5 h-3.5 text-slate-400" /> Responsável pela empresa *</Label>
                <Input id="responsavel" placeholder="Nome do responsável" value={form.responsavel} onChange={set("responsavel")} required />
              </div>
            </div>

            {/* WhatsApp */}
            <div className="space-y-3 p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-2 text-slate-700">
                <MessageCircle className="w-4 h-4 text-[#25D366]" />
                <span className="text-sm font-medium">WhatsApp</span>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="temWhats"
                  checked={form.temWhats}
                  onCheckedChange={(v) => setForm((f) => ({ ...f, temWhats: !!v }))}
                />
                <Label htmlFor="temWhats" className="text-sm font-normal cursor-pointer">
                  Possuo WhatsApp para contato
                </Label>
              </div>
              {form.temWhats && (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="whatsapp" className="text-xs">Número do WhatsApp</Label>
                    <Input id="whatsapp" placeholder="(00) 00000-0000" value={form.whatsapp} onChange={set("whatsapp")} />
                  </div>
                  <div className="flex items-start gap-2">
                    <Checkbox
                      id="autorizaWhats"
                      checked={form.autorizaWhats}
                      onCheckedChange={(v) => setForm((f) => ({ ...f, autorizaWhats: !!v }))}
                      className="mt-0.5"
                    />
                    <Label htmlFor="autorizaWhats" className="text-sm font-normal cursor-pointer leading-snug">
                      Autorizo o contato via WhatsApp (padrão Metha) para comunicações e suporte.
                    </Label>
                  </div>
                </>
              )}
            </div>

            <Button type="submit" className="w-full h-12 font-medium bg-[#E07B39] hover:bg-[#c96a2e]" disabled={saving}>
              {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Salvando...</> : "Concluir cadastro"}
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}