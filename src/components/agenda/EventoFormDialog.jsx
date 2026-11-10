import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import VoiceCaptureButton from './VoiceCaptureButton';
import { parseVoiceAgenda, toLocalInput } from '@/lib/voiceAgenda';
import { gerarDatasRecorrencia, FREQUENCIAS_RECORRENCIA } from '@/lib/recorrenciaAgenda';
import { getEmpresaId } from '@/lib/empresaContext';

const emptyForm = {
  titulo: '', descricao: '', tipo: 'outro', data_hora: '',
  empreendimento_id: '', prioridade: 'media', status: 'pendente',
  responsavel_id: '', responsavel_nome: '',
  alerta_ativo: true, alerta_frequencia: 'diario', alerta_intervalo_horas: 4,
  origem: 'manual', whatsapp_lembrete_ativo: true, whatsapp_destinatario: '',
  recorrencia_frequencia: 'unico', recorrencia_fim_tipo: 'quantidade',
  recorrencia_data_fim: '', recorrencia_quantidade: 3,
};

export default function EventoFormDialog({ open, onOpenChange, evento, empreendimentos, usuarios, user, onSaved }) {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (evento) {
      setForm({
        ...emptyForm,
        ...evento,
        data_hora: toLocalInput(evento.data_hora),
        alerta_ativo: evento.alerta_ativo !== false,
        alerta_frequencia: evento.alerta_frequencia || 'diario',
        alerta_intervalo_horas: evento.alerta_intervalo_horas || 4,
        origem: evento.origem || 'manual',
        whatsapp_lembrete_ativo: evento.whatsapp_lembrete_ativo !== false,
        whatsapp_destinatario: evento.whatsapp_destinatario || '',
      });
    } else {
      const dt = new Date();
      dt.setHours(dt.getHours() + 1, 0, 0, 0);
      setForm({
        ...emptyForm,
        data_hora: toLocalInput(dt.toISOString()),
        responsavel_id: user?.id || '',
        responsavel_nome: user?.full_name || user?.email || '',
        whatsapp_destinatario: user?.telefone || '',
      });
    }
  }, [open, evento, user?.id]);

  const handleVoice = (texto) => {
    const r = parseVoiceAgenda(texto);
    setForm((f) => ({
      ...f,
      titulo: r.titulo,
      data_hora: r.data_hora,
      alerta_frequencia: r.alerta_frequencia,
      alerta_intervalo_horas: r.alerta_intervalo_horas || f.alerta_intervalo_horas,
      origem: 'voz',
    }));
  };

  const isRecorrente = !evento && form.recorrencia_frequencia !== 'unico';

  const handleSave = async () => {
    if (!form.titulo.trim()) { alert('Informe o título do compromisso.'); return; }
    if (!form.data_hora) { alert('Informe a data e hora.'); return; }
    if (isRecorrente && form.recorrencia_fim_tipo === 'data' && !form.recorrencia_data_fim) {
      alert('Informe a data final da repetição.'); return;
    }
    if (isRecorrente && form.recorrencia_fim_tipo === 'quantidade' && Number(form.recorrencia_quantidade) < 2) {
      alert('Informe uma quantidade de eventos igual ou maior que 2.'); return;
    }
    setSaving(true);
    try {
      const payload = {
        empresa_id: getEmpresaId() || user?.empresa_id || undefined,
        titulo: form.titulo.trim(),
        descricao: form.descricao,
        tipo: form.tipo,
        data_hora: new Date(form.data_hora).toISOString(),
        empreendimento_id: form.empreendimento_id || '',
        prioridade: form.prioridade,
        status: form.status,
        responsavel_id: form.responsavel_id || '',
        responsavel_nome: form.responsavel_nome || '',
        alerta_ativo: form.alerta_ativo,
        alerta_frequencia: form.alerta_frequencia,
        origem: form.origem,
        whatsapp_lembrete_ativo: form.whatsapp_lembrete_ativo !== false,
        whatsapp_destinatario: form.whatsapp_destinatario || '',
        recorrencia_frequencia: evento ? (evento.recorrencia_frequencia || 'unico') : form.recorrencia_frequencia,
        recorrencia_fim_tipo: form.recorrencia_fim_tipo,
        recorrencia_data_fim: form.recorrencia_data_fim || '',
        recorrencia_quantidade: Number(form.recorrencia_quantidade) || 1,
      };
      if (form.alerta_frequencia === 'horas') {
        payload.alerta_intervalo_horas = Number(form.alerta_intervalo_horas) || 4;
      }
      if (!evento?.id || evento.data_hora !== payload.data_hora) {
        payload.whatsapp_lembrete_enviado = false;
        payload.whatsapp_lembrete_data = '';
        payload.whatsapp_lembrete_erro = '';
      }
      if (evento?.id) {
        await base44.entities.Evento.update(evento.id, payload);
      } else {
        const criado = await base44.entities.Evento.create({ ...payload, recorrencia_origem_id: '' });
        const extras = gerarDatasRecorrencia({
          data_hora: payload.data_hora,
          frequencia: form.recorrencia_frequencia,
          fim_tipo: form.recorrencia_fim_tipo,
          data_fim: form.recorrencia_data_fim,
          quantidade: form.recorrencia_quantidade,
        });
        if (extras.length) {
          await base44.entities.Evento.bulkCreate(
            extras.map((data) => ({ ...payload, data_hora: data, recorrencia_origem_id: criado.id }))
          );
        }
      }
      onOpenChange(false);
      onSaved();
    } catch (e) {
      alert('Erro ao salvar evento: ' + (e.message || ''));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{evento ? 'Editar Compromisso' : 'Novo Compromisso'}</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-4 py-2">
          <div className="col-span-2">
            <div className="flex items-center justify-between mb-1">
              <Label>Título <span className="text-red-500">*</span></Label>
              <VoiceCaptureButton onResult={handleVoice} disabled={saving} />
            </div>
            <Input
              value={form.titulo}
              onChange={(e) => setForm((f) => ({ ...f, titulo: e.target.value }))}
              placeholder="Ex.: Reunião de obra com fornecedor"
            />
            <p className="text-[11px] text-slate-400 mt-1">Dite algo como: "vistoria amanhã às 14 horas, me avise a cada 4 horas".</p>
          </div>

          <div>
            <Label>Tipo</Label>
            <Select value={form.tipo} onValueChange={(v) => setForm((f) => ({ ...f, tipo: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="vencimento_parcela">Vencimento de Parcela</SelectItem>
                <SelectItem value="vencimento_contrato">Vencimento de Contrato</SelectItem>
                <SelectItem value="reuniao_obra">Reunião de Obra</SelectItem>
                <SelectItem value="vistoria">Vistoria</SelectItem>
                <SelectItem value="compromisso_fornecedor">Compromisso com Fornecedor</SelectItem>
                <SelectItem value="postagem_rede_social">Postagem em Rede Social</SelectItem>
                <SelectItem value="outro">Outro</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Data e Hora <span className="text-red-500">*</span></Label>
            <Input
              type="datetime-local"
              value={form.data_hora}
              onChange={(e) => setForm((f) => ({ ...f, data_hora: e.target.value }))}
            />
          </div>

          <div className="col-span-2">
            <Label>Responsável</Label>
            <Select
              value={form.responsavel_id || 'nenhum'}
              onValueChange={(v) => {
                const u = usuarios.find((x) => x.id === v);
                setForm((f) => ({
                  ...f,
                  responsavel_id: v === 'nenhum' ? '' : v,
                  responsavel_nome: u ? (u.full_name || u.email) : '',
                  whatsapp_destinatario: u?.telefone || f.whatsapp_destinatario,
                }));
              }}
            >
              <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="nenhum">Sem responsável</SelectItem>
                {usuarios.map((u) => (
                  <SelectItem key={u.id} value={u.id}>{u.full_name || u.email}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Projeto</Label>
            <Select value={form.empreendimento_id || 'nenhum'} onValueChange={(v) => setForm((f) => ({ ...f, empreendimento_id: v === 'nenhum' ? '' : v }))}>
              <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="nenhum">Nenhum</SelectItem>
                {[...empreendimentos].sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR')).map((e) => (
                  <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Prioridade</Label>
            <Select value={form.prioridade} onValueChange={(v) => setForm((f) => ({ ...f, prioridade: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="baixa">Baixa</SelectItem>
                <SelectItem value="media">Média</SelectItem>
                <SelectItem value="alta">Alta</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {!evento && (
            <div className="col-span-2 border border-slate-200 rounded-lg p-3 space-y-3">
              <div>
                <Label>Repetição</Label>
                <Select
                  value={form.recorrencia_frequencia}
                  onValueChange={(v) => setForm((f) => ({ ...f, recorrencia_frequencia: v }))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {FREQUENCIAS_RECORRENCIA.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {isRecorrente && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Termina em</Label>
                    <Select
                      value={form.recorrencia_fim_tipo}
                      onValueChange={(v) => setForm((f) => ({ ...f, recorrencia_fim_tipo: v }))}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="quantidade">Número de repetições</SelectItem>
                        <SelectItem value="data">Data final</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    {form.recorrencia_fim_tipo === 'data' ? (
                      <>
                        <Label>Repetir até</Label>
                        <Input
                          type="date"
                          value={form.recorrencia_data_fim}
                          min={form.data_hora ? form.data_hora.slice(0, 10) : undefined}
                          onChange={(e) => setForm((f) => ({ ...f, recorrencia_data_fim: e.target.value }))}
                        />
                      </>
                    ) : (
                      <>
                        <Label>Quantidade de eventos</Label>
                        <Input
                          type="number"
                          min="2"
                          max="200"
                          value={form.recorrencia_quantidade}
                          onChange={(e) => setForm((f) => ({ ...f, recorrencia_quantidade: e.target.value }))}
                        />
                      </>
                    )}
                  </div>

                  <p className="col-span-2 text-[11px] text-slate-400">
                    Serão criados compromissos sucessivos com o mesmo título, horário e lembretes, na frequência escolhida.
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="col-span-2 flex items-center justify-between border border-slate-200 rounded-lg px-3 py-2">
            <div>
              <p className="text-sm font-medium text-slate-700">Ativar alertas</p>
              <p className="text-[11px] text-slate-400">Avisar quando o compromisso estiver atrasado</p>
            </div>
            <Switch checked={form.alerta_ativo} onCheckedChange={(v) => setForm((f) => ({ ...f, alerta_ativo: v }))} />
          </div>

          {form.alerta_ativo && (
            <>
              <div>
                <Label>Frequência do alerta</Label>
                <Select value={form.alerta_frequencia} onValueChange={(v) => setForm((f) => ({ ...f, alerta_frequencia: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="imediato">Imediato</SelectItem>
                    <SelectItem value="horas">A cada X horas</SelectItem>
                    <SelectItem value="diario">Diário</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Intervalo (horas)</Label>
                <Input
                  type="number"
                  min="1"
                  max="24"
                  disabled={form.alerta_frequencia !== 'horas'}
                  value={form.alerta_intervalo_horas}
                  onChange={(e) => setForm((f) => ({ ...f, alerta_intervalo_horas: e.target.value }))}
                />
              </div>
            </>
          )}

          <div className="col-span-2 flex items-center justify-between border border-slate-200 rounded-lg px-3 py-2">
            <div>
              <p className="text-sm font-medium text-slate-700">Lembrete automático no WhatsApp</p>
              <p className="text-[11px] text-slate-400">Envia 1 hora antes do compromisso</p>
            </div>
            <Switch
              checked={form.whatsapp_lembrete_ativo !== false}
              onCheckedChange={(v) => setForm((f) => ({ ...f, whatsapp_lembrete_ativo: v }))}
            />
          </div>

          {form.whatsapp_lembrete_ativo !== false && (
            <div className="col-span-2">
              <Label>WhatsApp do destinatário</Label>
              <Input
                value={form.whatsapp_destinatario || ''}
                onChange={(e) => setForm((f) => ({ ...f, whatsapp_destinatario: e.target.value }))}
                placeholder="(11) 99999-9999"
                inputMode="tel"
              />
              <p className="text-[11px] text-slate-400 mt-1">Se ficar vazio, usa o telefone do responsável.</p>
            </div>
          )}

          <div>
            <Label>Status</Label>
            <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="pendente">Pendente</SelectItem>
                <SelectItem value="concluido">Concluído</SelectItem>
                <SelectItem value="cancelado">Cancelado</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="col-span-2">
            <Label>Descrição</Label>
            <Textarea rows={2} value={form.descricao} onChange={(e) => setForm((f) => ({ ...f, descricao: e.target.value }))} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving} className="bg-[#E07B39] hover:bg-[#c96a2e] text-white">
            {saving ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}