import React, { useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Building2, Mail, Lock, Phone, User, Loader2 } from "lucide-react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import AuthLayout from "@/components/AuthLayout";
import { toast } from "@/components/ui/use-toast";

export default function CadastroEmpresa() {
  const [form, setForm] = useState({ nomeEmpresa: "", responsavel: "", email: "", telefone: "", senha: "", confirmar: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showOtp, setShowOtp] = useState(false);
  const [otpCode, setOtpCode] = useState("");

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.senha !== form.confirmar) { setError("As senhas não conferem."); return; }
    if (form.senha.length < 6) { setError("A senha deve ter ao menos 6 caracteres."); return; }
    setLoading(true);
    try {
      await base44.auth.register({ email: form.email, password: form.senha });
      setShowOtp(true);
    } catch (err) {
      setError(err.message || "Falha no cadastro.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setError("");
    setLoading(true);
    try {
      const result = await base44.auth.verifyOtp({ email: form.email, otpCode });
      if (result?.access_token) base44.auth.setToken(result.access_token);
      const hoje = new Date();
      const trialFim = new Date(hoje);
      trialFim.setDate(trialFim.getDate() + 30);
      const empresa = await base44.entities.Empresa.create({
        nome: form.nomeEmpresa,
        email: form.email,
        telefone: form.telefone,
        responsavel: form.responsavel,
        plano: "basico",
        plano_status: "trial",
        valor_mensal: 50,
        trial_inicio: hoje.toISOString().split("T")[0],
        trial_fim: trialFim.toISOString().split("T")[0],
      });
      await base44.auth.updateMe({ empresa_id: empresa.id });
      try {
        await base44.functions.invoke('definir-gestor-inicial', { nome: form.responsavel, role: "gestor" });
      } catch (e) {
        console.error('definir-gestor-inicial:', e);
      }
      window.location.href = "/completar-cadastro";
    } catch (err) {
      setError(err.message || "Erro ao confirmar o cadastro.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");
    try {
      await base44.auth.resendOtp(form.email);
      toast({ title: "Código reenviado", description: "Verifique seu e-mail." });
    } catch (err) {
      setError(err.message || "Não foi possível reenviar.");
    }
  };

  if (showOtp) {
    return (
      <AuthLayout icon={Mail} title="Confirme seu e-mail" subtitle={`Enviamos um código para ${form.email}`}>
        {error && <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}
        <div className="flex justify-center mb-6">
          <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode} autoFocus autoComplete="one-time-code">
            <InputOTPGroup>
              <InputOTPSlot index={0} /><InputOTPSlot index={1} /><InputOTPSlot index={2} />
              <InputOTPSlot index={3} /><InputOTPSlot index={4} /><InputOTPSlot index={5} />
            </InputOTPGroup>
          </InputOTP>
        </div>
        <Button className="w-full h-12 font-medium" onClick={handleVerify} disabled={loading || otpCode.length < 6}>
          {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Confirmando...</> : "Confirmar cadastro"}
        </Button>
        <p className="text-center text-sm text-muted-foreground mt-4">
          Não recebeu?{" "}
          <button onClick={handleResend} className="text-primary font-medium hover:underline">Reenviar código</button>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      icon={Building2}
      title="Cadastre sua empresa"
      subtitle="Crie sua conta e teste o Prumo Web"
      footer={<>Já tem conta? <Link to="/dashboard" className="text-primary font-medium hover:underline">Acessar o sistema</Link></>}
    >
      {error && <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="nomeEmpresa">Nome da empresa</Label>
          <div className="relative">
            <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input id="nomeEmpresa" placeholder="Construtora Exemplo" value={form.nomeEmpresa} onChange={set("nomeEmpresa")} className="pl-10 h-12" required />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="responsavel">Responsável</Label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input id="responsavel" placeholder="Seu nome" value={form.responsavel} onChange={set("responsavel")} className="pl-10 h-12" required />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">E-mail (login)</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input id="email" type="email" autoComplete="email" placeholder="voce@empresa.com" value={form.email} onChange={set("email")} className="pl-10 h-12" required />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="telefone">Telefone para contato</Label>
          <div className="relative">
            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input id="telefone" placeholder="(00) 00000-0000" value={form.telefone} onChange={set("telefone")} className="pl-10 h-12" required />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="senha">Senha</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
              <Input id="senha" type="password" autoComplete="new-password" placeholder="••••••" value={form.senha} onChange={set("senha")} className="pl-10 h-12" required />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirmar">Confirmar senha</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
              <Input id="confirmar" type="password" autoComplete="new-password" placeholder="••••••" value={form.confirmar} onChange={set("confirmar")} className="pl-10 h-12" required />
            </div>
          </div>
        </div>
        <Button type="submit" className="w-full h-12 font-medium" disabled={loading}>
          {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Criando conta...</> : "Criar conta e começar"}
        </Button>
      </form>
    </AuthLayout>
  );
}