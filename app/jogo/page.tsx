import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '../../lib/supabase/server';
import { Jogo } from './jogo';
import './jogo.css';

export const metadata: Metadata = { title: 'Aurorus — Os primeiros dias', description: 'Sobreviva, aprenda e evolua em Aurorus.' };

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/?sessao=expirada');
  const nome = typeof user.user_metadata.display_name === 'string' ? user.user_metadata.display_name : '';
  return <Jogo userId={user.id} nomeConta={nome} />;
}
