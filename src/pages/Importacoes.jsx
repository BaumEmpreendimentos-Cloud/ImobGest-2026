import React from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { FileSpreadsheet } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import ImportarLancamentos from './ImportarLancamentos';
import ImportarNotas from './ImportarNotas';
import ImportarFornecedores from './ImportarFornecedores';
import ImportarIndices from './ImportarIndices';
import ImportarCapital from './ImportarCapital';

export default function Importacoes() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const isGestor = user?.role === 'admin' || user?.role === 'gestor';

  return (
    <div className="max-w-5xl mx-auto">
      <div className="p-6 lg:p-8 pb-0">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-[#1B3A5C] flex items-center justify-center">
            <FileSpreadsheet className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Importações</h1>
            <p className="text-slate-500 text-sm">Importe lançamentos, notas fiscais, fornecedores{isAdmin ? ' e índices monetários' : ''}{isGestor ? ' e capital' : ''} via planilha</p>
          </div>
        </div>
      </div>

      <Tabs defaultValue="lancamentos" className="px-6 lg:px-8">
        <TabsList className="mb-2">
          <TabsTrigger value="lancamentos">Lançamentos</TabsTrigger>
          <TabsTrigger value="notas">Notas Fiscais</TabsTrigger>
          <TabsTrigger value="fornecedores">Fornecedores</TabsTrigger>
          {isAdmin && <TabsTrigger value="indices">Índices</TabsTrigger>}
          {isGestor && <TabsTrigger value="capital">Capital</TabsTrigger>}
        </TabsList>
        <TabsContent value="lancamentos" className="mt-0">
          <ImportarLancamentos />
        </TabsContent>
        <TabsContent value="notas" className="mt-0">
          <ImportarNotas />
        </TabsContent>
        <TabsContent value="fornecedores" className="mt-0">
          <ImportarFornecedores />
        </TabsContent>
        {isAdmin && (
          <TabsContent value="indices" className="mt-0">
            <ImportarIndices />
          </TabsContent>
        )}
        {isGestor && (
          <TabsContent value="capital" className="mt-0">
            <ImportarCapital />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}