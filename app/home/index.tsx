import { useEffect, useMemo, useState } from 'react';
import { Redirect, useRouter } from 'expo-router';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAuth } from '../../contexts/AuthContext';
import { useAppTheme } from '../../contexts/ThemeContext';
import { ThemeToggle } from '../../components/ThemeToggle';
import { useBanking } from '../../lib/useBanking';

type Request = ReturnType<typeof useBanking>;
type HomeData = { nome: string; possuiConta: boolean; possuiCartao: boolean };
type Summary = { title: string; amount: number; limit: number };
type CardDetails = {
  nomeCartao: string; limiteDisponivel: number;
  faturaAtual: { gastos: { tipo: string; valor: number }[] };
};
type IconName = keyof typeof Ionicons.glyphMap;
type Route = '/account' | '/card';
type Shortcut = { title: string; icon: IconName; product?: Route; route?: Route };
const shortcuts: Shortcut[] = [
  { title: 'Pagar', icon: 'barcode-outline', product: '/account' },
  { title: 'PIX', icon: 'diamond-outline', product: '/account' },
  { title: 'Cartão Digital', icon: 'card-outline', product: '/card', route: '/card' },
  { title: 'Transferir', icon: 'swap-horizontal-outline', product: '/account' },
  { title: 'Investir', icon: 'trending-up-outline', product: '/account' },
  { title: 'Minha Fatura', icon: 'receipt-outline', product: '/card', route: '/card' },
  { title: 'Gestão do Cartão', icon: 'settings-outline', product: '/card', route: '/card' },
  { title: 'Ajuda', icon: 'help-circle-outline' },
];
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const loadHome = (request: Request) => request<HomeData>('/home');

async function loadBalance(request: Request): Promise<Summary | null> {
  const account = await request<{ id: string } | null>('/contas');
  if (!account) return null;
  const data = await request<{ saldo: number; Limite: number }>('/contas/' + encodeURIComponent(account.id) + '/saldo');
  return { title: 'Conta corrente', amount: data.saldo, limit: data.Limite };
}

async function loadInvoice(request: Request): Promise<Summary | null> {
  const [card] = await request<{ id: string; nome: string }[]>('/cartoes');
  if (!card) return null;
  const details = await request<CardDetails>('/cartoes/' + encodeURIComponent(card.id));
  const amount = details.faturaAtual.gastos.reduce((total, item) =>
    total + (item.tipo === 'ENTRADA' ? -1 : 1) * Math.round(Math.abs(item.valor) * 100), 0) / 100;
  return { title: details.nomeCartao || card.nome, amount, limit: details.limiteDisponivel };
}

type Query<T> = { state: 'loading' | 'error' } | { state: 'success'; value: T };
function useQuery<T>(request: Request, load: (request: Request) => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const key = useMemo(() => ({ request, load, attempt }), [request, load, attempt]);
  const [response, setResponse] = useState<{ key: typeof key; result: Query<T> }>();
  useEffect(() => {
    let active = true;
    key.load(key.request).then(
      value => { if (active) setResponse({ key, result: { state: 'success', value } }); },
      () => { if (active) setResponse({ key, result: { state: 'error' } }); },
    );
    return () => { active = false; };
  }, [key]);
  const result: Query<T> = response?.key === key ? response.result : { state: 'loading' };
  return { result, retry: () => setAttempt(n => n + 1) };
}

function Product({ route, request, visible }: { route: Route; request: Request; visible: boolean }) {
  const { colors } = useAppTheme();
  const router = useRouter();
  const account = route === '/account';
  const name = account ? 'Minha Conta' : 'Meus Cartões';
  const { result, retry } = useQuery(request, account ? loadBalance : loadInvoice);
  const summary = result.state === 'success' ? result.value : null;
  const text = { color: colors.text };
  const show = (value: number) => visible ? currency.format(value) : '••••••';
  return <View style={[styles.product, { backgroundColor: colors.primarySurface }]}>
    <Pressable accessibilityRole="button" accessibilityLabel={name} onPress={() => router.push(route)} style={styles.productHeading}>
      <Ionicons name={account ? 'wallet-outline' : 'card-outline'} size={24} color={colors.primarySurfaceText} />
      <Text style={[styles.productName, text]}>{summary?.title || (account ? 'Conta corrente' : 'Meus Cartões')}</Text>
      <Ionicons name="chevron-forward" size={20} color={colors.primarySurfaceText} />
    </Pressable>
    {summary ? <>
      <Text style={[styles.label, text]}>{account ? 'Saldo' : 'Fatura aberta'}</Text>
      <Text style={[styles.amount, text]}>{show(summary.amount)}</Text>
      <View style={[styles.limit, { borderColor: colors.border }]}>
        <Text style={[styles.limitLabel, text]}>Limite disponível</Text>
        <Text style={[styles.limitValue, text]}>{show(summary.limit)}</Text>
      </View>
    </> : result.state === 'loading' ? <ActivityIndicator accessibilityLabel={account ? 'Carregando saldo' : 'Carregando fatura'} color={colors.primary} /> :
      result.state === 'error' ? <>
        <Text accessibilityRole="alert" style={text}>{account ? 'Saldo indisponível no momento.' : 'Fatura indisponível no momento.'}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={'Tentar carregar ' + (account ? 'saldo' : 'fatura') + ' novamente'} onPress={retry} style={styles.action}>
          <Text style={{ color: colors.primarySurfaceText, fontWeight: '700' }}>Tentar novamente</Text>
        </Pressable>
      </> : <Text style={text}>{account ? 'Nenhuma conta disponível.' : 'Nenhum cartão disponível.'}</Text>}
  </View>;
}

function Dashboard({ request }: { request: Request }) {
  const { colors, isDark } = useAppTheme();
  const { signOut } = useAuth();
  const router = useRouter();
  const { result, retry } = useQuery(request, loadHome);
  const [visible, setVisible] = useState(true);
  const profile = result.state === 'success' ? result.value : null;
  const brand = { color: colors.primarySurfaceText };
  const available = (route?: Route) => route === '/account' ? profile?.possuiConta : route === '/card' ? profile?.possuiCartao : true;
  return <SafeAreaView style={[styles.screen, { backgroundColor: colors.primarySurface }]}>
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.body}>
      <View style={[styles.header, { backgroundColor: colors.primarySurface }]}>
        <View style={styles.line}>
          <Image accessibilityLabel="Portal do Cartão" source={require('../../assets/splash.png')} resizeMode="contain"
            style={[styles.wordmark, isDark && { tintColor: colors.text }]} />
          <View style={styles.actions}><ThemeToggle /><Pressable accessibilityRole="button" accessibilityLabel="Sair" style={styles.iconButton} onPress={() => { void signOut(); }}>
            <Ionicons name="log-out-outline" size={24} color={colors.primarySurfaceText} />
          </Pressable></View>
        </View>
        <View style={styles.line}>
          <View style={styles.flex}><Text style={[styles.heading, brand]}>{profile ? 'Olá, ' + profile.nome : 'Olá!'}</Text>
            <Text style={[styles.subheading, brand]}>Que bom te ver por aqui.</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Ocultar valores' : 'Mostrar valores'} onPress={() => setVisible(v => !v)} style={styles.iconButton}>
            <Ionicons name={visible ? 'eye-outline' : 'eye-off-outline'} size={24} color={colors.primarySurfaceText} />
          </Pressable>
        </View>
      </View>
      <View style={styles.content}>
        {result.state === 'loading' && <ActivityIndicator accessibilityLabel="Carregando Home" color={colors.primary} />}
        {result.state === 'error' && <View><Text accessibilityRole="alert" style={{ color: colors.text }}>Não foi possível carregar a Home.</Text>
          <Pressable accessibilityRole="button" onPress={retry} style={styles.action}><Text style={{ color: colors.primary }}>Tentar novamente</Text></Pressable></View>}
        {profile && <>
          <Text accessibilityRole="header" style={[styles.section, { color: colors.text }]}>Atalhos</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shortcuts}>
            {shortcuts.filter(s => available(s.product)).map(s => {
              const contents = <>
                <View style={[styles.circle, { backgroundColor: colors.primarySurface }]}><Ionicons name={s.icon} size={23} color={colors.primarySurfaceText} /></View>
                <Text style={[styles.caption, { color: colors.text }]}>{s.title}</Text>
              </>;
              return s.route ? <Pressable key={s.title} accessibilityRole="button" onPress={() => router.push(s.route!)} style={styles.shortcut}>{contents}</Pressable>
                : <View key={s.title} style={styles.shortcut}>{contents}</View>;
            })}
          </ScrollView>
          {profile.possuiConta && <Product route="/account" request={request} visible={visible} />}
          {profile.possuiCartao && <Product route="/card" request={request} visible={visible} />}
          {!profile.possuiConta && !profile.possuiCartao && <Text style={{ color: colors.text }}>Nenhum produto disponível para esta conta.</Text>}
        </>}
      </View>
    </ScrollView>
    <View style={[styles.nav, { backgroundColor: colors.primarySurface }]}>
      <View style={styles.tab}><Ionicons name="home" size={24} color={colors.primarySurfaceText} /><Text style={[styles.activeTab, brand]}>Home</Text></View>
      {profile?.possuiConta && <Pressable accessibilityRole="button" onPress={() => router.push('/account')} style={styles.tab}><Ionicons name="wallet-outline" size={24} color={colors.primarySurfaceText} /><Text style={brand}>Conta</Text></Pressable>}
      {profile?.possuiCartao && <Pressable accessibilityRole="button" onPress={() => router.push('/card')} style={styles.tab}><Ionicons name="card-outline" size={24} color={colors.primarySurfaceText} /><Text style={brand}>Cartão</Text></Pressable>}
    </View>
  </SafeAreaView>;
}

export default function Home() {
  const { token, isLoading } = useAuth();
  const request = useBanking();
  if (isLoading) return <ActivityIndicator accessibilityLabel="Carregando sessão" />;
  if (!token) return <Redirect href="/user/login" />;
  return <Dashboard request={request} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1 }, body: { flexGrow: 1 }, flex: { flex: 1 },
  header: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 22, gap: 16 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wordmark: { width: 151, height: 44, flexShrink: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconButton: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  heading: { fontSize: 24, lineHeight: 30, fontWeight: '700' }, subheading: { fontSize: 16, lineHeight: 24 },
  content: { paddingHorizontal: 24, paddingVertical: 22, gap: 16 }, section: { fontWeight: '700', fontSize: 16 },
  shortcuts: { flexDirection: 'row', gap: 10 }, shortcut: { alignItems: 'center', width: 57, gap: 4 },
  circle: { borderRadius: 23, width: 45, height: 45, alignItems: 'center', justifyContent: 'center' },
  caption: { fontSize: 13, lineHeight: 18, textAlign: 'center' },
  product: { borderRadius: 16, paddingHorizontal: 24, paddingVertical: 16, gap: 4 },
  productHeading: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, marginTop: -6, marginBottom: 4 },
  productName: { flex: 1, fontSize: 15, fontWeight: '600' },
  label: { fontSize: 15 }, amount: { fontSize: 24, fontWeight: '700' },
  limit: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 8, paddingTop: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  limitLabel: { flex: 1, fontSize: 14 }, limitValue: { fontSize: 16, fontWeight: '600' },
  nav: { paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  tab: { flex: 1, minHeight: 68, alignItems: 'center', justifyContent: 'center', gap: 3 }, activeTab: { fontWeight: '700' },
  action: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
});
