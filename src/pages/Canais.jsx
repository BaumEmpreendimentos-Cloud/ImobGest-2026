import React from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { MessageCircle, Share2 } from 'lucide-react';
import WhatsAppConfigCard from '@/components/canais/WhatsAppConfigCard';
import RedesSociaisList from '@/components/canais/RedesSociaisList';
import { useAuth } from '@/lib/AuthContext';

export default function Canais() {
  const { user } = useAuth();

  return (
    <div className="p-6 lg:p-8 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Canais</h1>
        <p className="text-slate-500 text-sm mt-1">Configuração de WhatsApp e redes sociais da empresa</p>
      </div>

      <Tabs defaultValue="whatsapp">
        <TabsList className="mb-5">
          <TabsTrigger value="whatsapp" className="gap-1.5">
            <MessageCircle className="w-4 h-4" /> WhatsApp
          </TabsTrigger>
          <TabsTrigger value="redes" className="gap-1.5">
            <Share2 className="w-4 h-4" /> Redes Sociais
          </TabsTrigger>
        </TabsList>

        <TabsContent value="whatsapp">
          <WhatsAppConfigCard user={user} />
        </TabsContent>

        <TabsContent value="redes">
          <RedesSociaisList user={user} />
        </TabsContent>
      </Tabs>
    </div>
  );
}