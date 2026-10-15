import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { KeyRound } from 'lucide-react';
import MoneyInput from '@/components/ui/money-input';

export default function EditarAluguelFields({ form, upd }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-3 mt-1">
        <KeyRound className="w-4 h-4 text-[#E07B39]" />
        <h3 className="text-sm font-semibold text-slate-700">Aquisição e Premissas do Aluguel</h3>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Tipo do Bem</Label>
          <Select value={form.aluguel_tipo_bem || 'imovel'} onValueChange={v => upd('aluguel_tipo_bem', v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="imovel">Imóvel</SelectItem>
              <SelectItem value="movel">Móvel</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Preço de Aquisição (R$)</Label>
          <MoneyInput value={form.aluguel_preco_aquisicao} onChange={v => upd('aluguel_preco_aquisicao', v)} />
        </div>
        <div>
          <Label>Valor do Bem / Mercado (R$)</Label>
          <MoneyInput value={form.aluguel_valor_bem} onChange={v => upd('aluguel_valor_bem', v)} />
        </div>
        <div><Label>ITBI + Cartório/Escritura (R$)</Label><MoneyInput value={form.aluguel_custo_itbi_cartorio} onChange={v => upd('aluguel_custo_itbi_cartorio', v)} /></div>
        <div><Label>Reformas, Pinturas e Mobília (R$)</Label><MoneyInput value={form.aluguel_custo_reforma_mobilia} onChange={v => upd('aluguel_custo_reforma_mobilia', v)} /></div>
        <div><Label>Taxas de Corretagem (R$)</Label><MoneyInput value={form.aluguel_custo_corretagem} onChange={v => upd('aluguel_custo_corretagem', v)} /></div>
        <div><Label>Aluguel Mensal de Referência (R$)</Label><MoneyInput value={form.aluguel_aluguel_mensal_referencia} onChange={v => upd('aluguel_aluguel_mensal_referencia', v)} /></div>

        <div className="col-span-2 border-t border-slate-100 pt-3 mt-1">
          <p className="text-xs font-medium text-slate-500 mb-3">Financiamento</p>
        </div>
        <div className="flex items-center gap-3">
          <Switch checked={form.aluguel_financiado} onCheckedChange={v => upd('aluguel_financiado', v)} />
          <Label className="text-sm cursor-pointer">Imóvel foi financiado</Label>
        </div>
        {form.aluguel_financiado && (
          <>
            <div><Label>Valor Financiado (R$)</Label><MoneyInput value={form.aluguel_valor_financiado} onChange={v => upd('aluguel_valor_financiado', v)} /></div>
            <div><Label>Saldo Devedor Atual (R$)</Label><MoneyInput value={form.aluguel_saldo_devedor_atual} onChange={v => upd('aluguel_saldo_devedor_atual', v)} /></div>
          </>
        )}

        <div className="col-span-2 border-t border-slate-100 pt-3 mt-1">
          <p className="text-xs font-medium text-slate-500 mb-3">Premissas de Despesas</p>
        </div>
        <div className="flex items-center gap-3">
          <Switch checked={form.aluguel_iptu_repassado} onCheckedChange={v => upd('aluguel_iptu_repassado', v)} />
          <Label className="text-sm cursor-pointer">IPTU repassado ao inquilino</Label>
        </div>
        {!form.aluguel_iptu_repassado && (
          <div><Label>IPTU Anual (R$)</Label><MoneyInput value={form.aluguel_iptu_anual} onChange={v => upd('aluguel_iptu_anual', v)} /></div>
        )}
        <div className="flex items-center gap-3">
          <Switch checked={form.aluguel_tem_condominio} onCheckedChange={v => upd('aluguel_tem_condominio', v)} />
          <Label className="text-sm cursor-pointer">Há condomínio a pagar</Label>
        </div>
        <div className="flex items-center gap-3">
          <Switch checked={form.aluguel_tem_taxa_administracao} onCheckedChange={v => upd('aluguel_tem_taxa_administracao', v)} />
          <Label className="text-sm cursor-pointer">Há taxa de administração</Label>
        </div>
        {form.aluguel_tem_taxa_administracao && (
          <div><Label>Taxa de Administração (%)</Label><Input type="number" step="0.01" value={form.aluguel_taxa_administracao_pct || ''} onChange={e => upd('aluguel_taxa_administracao_pct', e.target.value)} placeholder="Ex: 10" /></div>
        )}
        <div className="flex items-center gap-3">
          <Switch checked={form.aluguel_tem_seguro} onCheckedChange={v => upd('aluguel_tem_seguro', v)} />
          <Label className="text-sm cursor-pointer">Há seguro do imóvel</Label>
        </div>
        {form.aluguel_tem_seguro && (
          <div><Label>Seguro Anual (R$)</Label><MoneyInput value={form.aluguel_seguro_anual} onChange={v => upd('aluguel_seguro_anual', v)} /></div>
        )}
        <div className="flex items-center gap-3">
          <Switch checked={form.aluguel_tem_reserva_manutencao} onCheckedChange={v => upd('aluguel_tem_reserva_manutencao', v)} />
          <Label className="text-sm cursor-pointer">Há reserva para manutenção</Label>
        </div>
        {form.aluguel_tem_reserva_manutencao && (
          <div><Label>Reserva para Manutenção (%)</Label><Input type="number" step="0.01" value={form.aluguel_reserva_manutencao_pct || ''} onChange={e => upd('aluguel_reserva_manutencao_pct', e.target.value)} placeholder="Ex: 5" /></div>
        )}
      </div>
    </div>
  );
}