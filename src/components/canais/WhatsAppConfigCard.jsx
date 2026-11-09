import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { MessageCircle, ExternalLink, Save, CheckCircle2 } from 'lucide-react';
import { getEmpresaId } from '@/lib/empresaContext';
import {
  buildWhatsAppUrl, aplicarTemplate, formatarNumero, apenasDigitos, MENSAGEM_PADRAO,
} from '@/lib/whatsapp';

const exemplo = {
  titulo: 'Reunião de obra',
  data: '10/11/2026 14:00',
  projeto: ' — Residencial Costa Norte',
};

export default function WhatsAppConfigCard({ user }) {
  const [config, setConfig] = useState(null);
  const [form, setForm] = useState({
    numero: '', nome_contato: '', ativo: true, mensagem_lembrete: MENSAGEM_PADRAO,
    phone_number_id: '', lembrete_automatico: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const lista = await base44.entities.ConfigWhatsApp.list('-created_date', 1);
        const c = lista[0] || null;
        setConfig(c);
        if (c) {
          setForm({
            numero: c.numero || '',
            nome_contato: c.nome_contato || '',
            ativo: c.ativo !== false,
            phone_number_id: c.phone_number_id || '',
            lembrete_automatico: c.lembrete_automatico !== false,
            mensagem_lembrete: c.mensagem_lembrete || MENSAGEM_PADRAO,
          });
        }
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    })();
  }, []);

  const set = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));

  const salvar = async () => {
    if (apenasDigitos(form.numero).length < 10) {
      alert('Informe o número com DDD (ex.: 11 99999-9999).');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        empresa_id: config?.empresa_id || getEmpresaId() || user?.empresa_id || undefined,
        numero: apenasDigitos(form.numero),
        nome_contato: form.nome_contato,
        ativo: form.ativo,
        phone_number_id: apenasDigitos(form.phone_number_id),
        lembrete_automatico: form.lembrete_automatico,
        mensagem_lembrete: form.mensagem_lembrete,
      };
      if (config?.id) {
        await base44.entities.ConfigWhatsApp.update(config.id, payload);
      } else {
        const criado = await base44.entities.ConfigWhatsApp.create(payload);
        setConfig(criado);
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      alert('Erro ao salvar: ' + (e.message || ''));
    } finally {
      setSaving(false);
    }
  };

  const testar = () => {
    if (apenasDigitos(form.numero).length < 10) {
      alert('Salve um número antes de testar.');
      return;
    }
    const msg = aplicarTemplate(form.mensagem_lembrete || MENSAGEM_PADRAO, exemplo);
    window.open(buildWhatsAppUrl(form.numero, msg), '_blank', 'noopener');
  };

  if (loading) {
    return <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-400">Carregando...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center flex-shrink-0">
            <MessageCircle className="w-5 h-5 text-green-600" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-slate-800">WhatsApp da empresa</h3>
            <p className="text-xs text-slate-500">
              Usado para enviar lembretes dos compromissos da Agenda direto pelo WhatsApp Web.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Ativo</span>
            <Switch checked={form.ativo} onCheckedChange={(v) => set('ativo', v)} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>Número (com DDD)</Label>
            <Input
              value={form.numero}
              onChange={(e) => set('numero', e.target.value)}
              placeholder="11 99999-9999"
              inputMode="tel"
            />
            {apenasDigitos(form.numero).length >= 12 && (
              <p className="text-[11px] text-slate-400 mt-1">{formatarNumero(form.numero)}</p>
            )}
          </div>
          <div>
            <Label>Nome exibido</Label>
            <Input
              value={form.nome_contato}
              onChange={(e) => set('nome_contato', e.target.value)}
              placeholder="Ex.: Prumo Web - Atendimento"
            />
          </div>
          <div className="sm:col-span-2">
            <Label>Phone Number ID (API oficial)</Label>
            <Input
              value={form.phone_number_id}
              onChange={(e) => set('phone_number_id', e.target.value)}
              placeholder="Ex.: 123456789012345"
              inputMode="numeric"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Necessário para o envio automático. Encontre em Meta → seu app → WhatsApp → Configuração da API.
            </p>
          </div>
          <div className="sm:col-span-2 flex items-center justify-between border border-slate-200 rounded-lg px-3 py-2">
            <div>
              <p className="text-sm font-medium text-slate-700">Lembrete automático 1 hora antes</p>
              <p className="text-[11px] text-slate-400">Envia a mensagem sozinho, sem abrir o WhatsApp Web</p>
            </div>
            <Switch checked={form.lembrete_automatico} onCheckedChange={(v) => set('lembrete_automatico', v)} />
          </div>
          <div className="sm:col-span-2">
            <Label>Mensagem padrão de lembrete</Label>
            <Textarea
              rows={3}
              value={form.mensagem_lembrete}
              onChange={(e) => set('mensagem_lembrete', e.target.value)}
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Variáveis disponíveis: <code>{'{titulo}'}</code>, <code>{'{data}'}</code> e <code>{'{projeto}'}</code>.
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-lg bg-slate-50 border border-slate-200 p-3">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1">Prévia</p>
          <p className="text-sm text-slate-700 whitespace-pre-wrap">
            {aplicarTemplate(form.mensagem_lembrete || MENSAGEM_PADRAO, exemplo)}
          </p>
        </div>

        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={testar}>
            <ExternalLink className="w-4 h-4 mr-1" /> Testar no WhatsApp
          </Button>
          <Button onClick={salvar} disabled={saving} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            {saved ? <CheckCircle2 className="w-4 h-4 mr-1" /> : <Save className="w-4 h-4 mr-1" />}
            {saving ? 'Salvando...' : saved ? 'Salvo' : 'Salvar'}
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <p className="text-sm font-medium text-slate-700 mb-1">Como funciona hoje</p>
        <ul className="text-xs text-slate-500 space-y-1 list-disc pl-4">
          <li>1 hora antes de cada compromisso, o sistema envia este modelo automaticamente pelo WhatsApp.</li>
          <li>O destinatário é o WhatsApp informado no compromisso ou, se vazio, o telefone do responsável (em Usuários).</li>
          <li>O botão na Agenda continua disponível para abrir o WhatsApp Web manualmente, pronta para enviar.</li>
          <li>O envio automático usa a API oficial do WhatsApp Business (Meta); sem o Phone Number ID e o token configurado, nenhuma mensagem é enviada.</li>
        </ul>
      </div>
    </div>
  );
}