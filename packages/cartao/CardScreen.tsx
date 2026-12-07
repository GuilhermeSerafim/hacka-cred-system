import Feather from '@expo/vector-icons/Feather';
import { createContext, useContext, useState, type ComponentProps } from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, useColorScheme, View,
  type TextProps,
} from 'react-native';
import {
  dateLabel, invoiceTotal, money, monthName, movementIsCredit, useCardQuery,
  type Card, type CardDetails, type Movement, type PreviousInvoice, type Request,
} from './cardData';

export interface CardScreenProps {
  request: Request;
  onBack: () => void;
  mode?: 'light' | 'dark';
}

const light = { background: '#ffffff', text: '#141316', muted: '#57535e', tint: '#e9e9ff', accent: '#5c17bb', line: '#e3dfeb', credit: '#126348' };
const dark = { background: '#17151c', text: '#faf8ff', muted: '#c3becd', tint: '#363043', accent: '#c7a9ff', line: '#423d4a', credit: '#8ce4b8' };
const Theme = createContext(light);
type IconName = ComponentProps<typeof Feather>['name'];

function Label({ style, ...rest }: TextProps) {
  const theme = useContext(Theme);
  return <Text {...rest} style={[{ color: theme.text }, style]} />;
}

function Loading({ label }: { label: string }) {
  const theme = useContext(Theme);
  return <View style={styles.notice}><ActivityIndicator accessibilityLabel={label} color={theme.accent} /><Label>{label}…</Label></View>;
}

function Failure({ message, retry }: { message: string; retry: () => void }) {
  const theme = useContext(Theme);
  return <View style={styles.notice}>
    <Label accessibilityLiveRegion="polite">{message}</Label>
    <Pressable accessibilityRole="button" onPress={retry} style={[styles.pill, { backgroundColor: theme.tint }]}>
      <Label style={{ color: theme.accent, fontWeight: '700' }}>Tentar novamente</Label>
    </Pressable>
  </View>;
}

const shortcuts: { title: string; icon: IconName }[] = [
  { title: 'Pagar', icon: 'dollar-sign' }, { title: 'PIX', icon: 'grid' },
  { title: 'Cartão Digital', icon: 'credit-card' }, { title: 'Transferir', icon: 'repeat' },
  { title: 'Investir', icon: 'trending-up' }, { title: 'Minha Fatura', icon: 'file-text' },
  { title: 'Gestão do Cartão', icon: 'sliders' }, { title: 'Ajuda', icon: 'help-circle' },
];

function Shortcuts() {
  const theme = useContext(Theme);
  return <View>
    <Label accessibilityRole="header" style={styles.heading}>Atalhos</Label>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shortcutRow}>
      {shortcuts.map(item => <View key={item.title} accessible accessibilityLabel={item.title} style={styles.shortcut}>
        <View style={[styles.shortcutIcon, { backgroundColor: theme.tint }]}>
          <Feather name={item.icon} size={21} color={theme.accent} />
        </View>
        <Label style={styles.shortcutLabel}>{item.title}</Label>
      </View>)}
    </ScrollView>
  </View>;
}

function Movements({ items }: { items: Movement[] }) {
  const theme = useContext(Theme);
  if (!items.length) return <Label style={[styles.empty, { color: theme.muted }]}>Nenhuma movimentação nesta fatura.</Label>;
  const groups = new Map<string, Movement[]>();
  for (const movement of items) {
    const day = movement.data.slice(0, 10);
    const group = groups.get(day);
    if (group) group.push(movement);
    else groups.set(day, [movement]);
  }
  return <View>
    <Label accessibilityRole="header" style={styles.heading}>Movimentações</Label>
    {Array.from(groups.keys()).sort().reverse().map(day => <View key={day}>
      <Label style={[styles.date, { color: theme.muted }]}>{dateLabel(day)}</Label>
      {groups.get(day)?.map((item, index) => {
        const credit = movementIsCredit(item);
        return <View key={index} style={[styles.movement, { borderBottomColor: theme.line }]}>
          <View style={[styles.movementIcon, { backgroundColor: theme.tint }]}>
            <Feather name={credit ? 'arrow-down-left' : 'shopping-bag'} size={18} color={theme.accent} />
          </View>
          <View style={styles.grow}><Label style={styles.strong}>{item.nomeEstabelecimento}</Label>
            <Label style={{ color: theme.muted }}>{credit ? 'Crédito' : 'Compra'}</Label></View>
          <Label style={[styles.strong, credit && { color: theme.credit }]}>{credit ? '+ ' : ''}{money(Math.abs(item.valor))}</Label>
        </View>;
      })}
    </View>)}
  </View>;
}

function History({ request, path }: { request: Request; path: string }) {
  const theme = useContext(Theme);
  const { result, retry } = useCardQuery<PreviousInvoice[]>(request, path + '/faturas-anteriores');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  if (result.status === 'loading') return <Loading label="Carregando faturas anteriores" />;
  if (result.status !== 'ready') return <Failure message="Não foi possível consultar o histórico de faturas." retry={retry} />;
  if (!result.data.length) return <Label style={styles.empty}>Nenhuma fatura anterior disponível.</Label>;
  return <View>{result.data.map(invoice => <View key={invoice.id}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: selectedId === invoice.id }}
      onPress={() => setSelectedId(selectedId === invoice.id ? null : invoice.id)}
      style={[styles.movement, { borderBottomColor: theme.line }]}>
      <Label style={[styles.strong, styles.grow]}>{monthName(invoice.mes)}</Label>
      <Label style={styles.strong}>{money(invoice.valor)}</Label>
      <Feather name={selectedId === invoice.id ? 'chevron-up' : 'chevron-down'} size={18} color={theme.text} />
    </Pressable>
    {selectedId === invoice.id && <Movements items={invoice.itens} />}
  </View>)}</View>;
}

function Invoice({ card, request }: { card: Card; request: Request }) {
  const theme = useContext(Theme);
  const path = '/cartoes/' + encodeURIComponent(card.id);
  const { result, retry } = useCardQuery<CardDetails>(request, path);
  const [history, setHistory] = useState(false);
  if (result.status === 'loading') return <Loading label="Carregando fatura" />;
  if (result.status !== 'ready') return <Failure message="Não foi possível consultar os dados do cartão." retry={retry} />;
  const detail = result.data;
  const invoice = detail.faturaAtual;
  return <View style={styles.blocks}>
    <View style={styles.card}>
      <View style={styles.cardLine}><Text style={styles.cardPartner}>{detail.nomeParceiro}</Text>
        <Feather name="wifi" size={22} color="#ffffff" /></View>
      <Text style={styles.cardName}>{detail.nomeCartao || card.nome}</Text>
      <View><Text style={styles.cardCaption}>Limite disponível</Text><Text style={styles.cardLimit}>{money(detail.limiteDisponivel)}</Text></View>
    </View>
    <Shortcuts />
    <View>
      <View style={[styles.tabRow, { borderColor: theme.line }]} accessibilityRole="tablist">
        {['Fatura atual', 'Faturas anteriores'].map((title, index) => {
          const selected = history === (index === 1);
          return <Pressable key={title} accessibilityRole="tab" accessibilityState={{ selected }}
            onPress={() => setHistory(index === 1)}
            style={[styles.tab, selected && { borderBottomColor: theme.accent, borderBottomWidth: 3 }]}>
            <Label style={{ color: selected ? theme.accent : theme.muted, fontWeight: selected ? '700' : '500' }}>{title}</Label>
          </Pressable>;
        })}
      </View>
      {history ? <History request={request} path={path} /> : <View style={styles.blocks}>
        <View style={[styles.summary, { borderColor: theme.line }]}>
          <Label style={{ color: theme.muted }}>Fatura de {monthName(invoice.mes).toLocaleLowerCase('pt-BR')}</Label>
          <Label style={styles.amount}>{money(invoiceTotal(invoice.gastos))}</Label>
          <View style={styles.summaryLine}><Label style={{ color: theme.muted }}>Vencimento</Label><Label style={styles.strong}>{dateLabel(detail.vencimento)}</Label></View>
          <View style={styles.summaryLine}><Label style={{ color: theme.muted }}>Melhor dia de compra</Label><Label style={styles.strong}>Dia {detail.melhorDiaCompra}</Label></View>
          <View style={styles.summaryLine}><Label style={{ color: theme.muted }}>Limite total</Label><Label style={styles.strong}>{money(detail.limiteTotal)}</Label></View>
        </View>
        <Movements items={invoice.gastos} />
      </View>}
    </View>
  </View>;
}

export function CardScreen({ request, onBack, mode }: CardScreenProps) {
  const systemMode = useColorScheme();
  const theme = (mode ?? systemMode) === 'dark' ? dark : light;
  const { result, retry } = useCardQuery<Card[]>(request, '/cartoes');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const cards = result.status === 'ready' ? result.data : [];
  const current = cards.find(card => card.id === selectedId) ?? cards[0];
  return <Theme.Provider value={theme}><View style={[styles.screen, { backgroundColor: theme.background }]}>
    <View style={[styles.header, { borderBottomColor: theme.line }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={onBack} style={styles.back}>
        <Feather name="arrow-left" size={23} color={theme.text} />
      </Pressable>
      <Label accessibilityRole="header" style={styles.title}>Meus Cartões</Label>
    </View>
    <ScrollView contentContainerStyle={styles.content}>
      {result.status === 'loading' && <Loading label="Carregando cartões" />}
      {result.status === 'error' && <Failure message="Não foi possível consultar seus cartões." retry={retry} />}
      {result.status === 'ready' && !current && <Label style={styles.empty}>Nenhum cartão disponível.</Label>}
      {cards.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cardOptions}>
        {cards.map(card => <Pressable key={card.id} accessibilityRole="button" accessibilityState={{ selected: card.id === current?.id }}
          style={[styles.pill, { borderColor: theme.line, backgroundColor: card.id === current?.id ? theme.tint : theme.background }]}
          onPress={() => setSelectedId(card.id)}><Label>{card.nome}</Label></Pressable>)}
      </ScrollView>}
      {current && <Invoice key={current.id} card={current} request={request} />}
    </ScrollView>
  </View></Theme.Provider>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 }, grow: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingHorizontal: 12, gap: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  back: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, title: { fontSize: 20, fontWeight: '700' },
  content: { padding: 24, paddingBottom: 44 }, blocks: { gap: 24 }, heading: { fontSize: 20, fontWeight: '700', marginBottom: 12 },
  notice: { gap: 12, alignItems: 'center', paddingVertical: 32 }, empty: { paddingVertical: 22 }, strong: { fontWeight: '600' },
  cardOptions: { gap: 8, paddingBottom: 14 }, pill: { minHeight: 44, borderRadius: 22, paddingHorizontal: 18, justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: 'transparent' },
  card: { backgroundColor: '#6200ff', padding: 20, minHeight: 155, borderRadius: 16, justifyContent: 'space-between', gap: 8 },
  cardLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardPartner: { flexShrink: 1, color: '#fff', fontWeight: '600' }, cardName: { color: '#fff', fontSize: 21, fontWeight: '700' },
  cardCaption: { color: '#f4eaff', fontSize: 13 }, cardLimit: { color: '#fff', fontSize: 20, fontWeight: '700' },
  shortcutRow: { gap: 8 }, shortcut: { width: 64, alignItems: 'center', gap: 6 }, shortcutIcon: { width: 45, height: 45, borderRadius: 23, justifyContent: 'center', alignItems: 'center' },
  shortcutLabel: { textAlign: 'center', fontSize: 12, fontWeight: '500' },
  tabRow: { flexDirection: 'row', borderBottomWidth: 1, marginBottom: 16 }, tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  summary: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 9 }, amount: { fontSize: 29, fontWeight: '700', marginBottom: 4 },
  summaryLine: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' },
  date: { paddingVertical: 10, fontSize: 13, fontWeight: '600' }, movement: { minHeight: 66, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  movementIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
