import Feather from '@expo/vector-icons/Feather';
import type { CardScreenProps } from '@hacka-cred/cartao';
import { Component, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Button, Text, View } from 'react-native';
import { embedded } from './embedded';
import { confirmOpened, invalidate, loadInstalled, updateCard, type LoadedCard } from './storage';

class RemoteBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function RemoteCard({ card, props }: { card: LoadedCard; props: CardScreenProps }) {
  useEffect(() => { void confirmOpened(card.version).catch(() => {}); }, [card.version]);
  return <card.Screen {...props} />;
}

export function CardEntry(props: CardScreenProps) {
  const [card, setCard] = useState<LoadedCard | null>(null);
  const [localChecked, setLocalChecked] = useState(false);
  const [attempt, retry] = useState(0);
  const [consent, setConsent] = useState(false);
  const [size, setSize] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let open = true;
    const run = async () => {
      const installed = await loadInstalled(embedded ? 1 : 0);
      if (!open) return;
      setCard(installed);
      setLocalChecked(true);
      const current = installed?.version ?? (embedded ? 1 : 0);
      const update = await updateCard(current, consent);
      if (!open) return;
      if (update.kind === 'consent') setSize(update.bytes);
      if (!current && update.kind === 'ready') {
        const first = await loadInstalled(0);
        if (open) { setCard(first); setFailed(!first); }
      }
    };
    run().catch(() => { if (open) { setLocalChecked(true); setFailed(true); } });
    return () => { open = false; };
  }, [attempt, consent]);
  if (card) {
    const reject = () => {
      setCard(null);
      setFailed(true);
      void invalidate(card.version).then(() => loadInstalled(embedded ? 1 : 0)).then(setCard).catch(() => {});
    };
    return <RemoteBoundary key={card.version} onError={reject}><RemoteCard card={card} props={props} /></RemoteBoundary>;
  }
  const Embedded = embedded;
  if (!localChecked) {
    return <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}><Text>Abrindo Cartão…</Text></View>;
  }
  if (Embedded) return <Embedded {...props} />;
  return (
    <View style={{ flex: 1, justifyContent: 'center', gap: 18, padding: 24 }}>
      <Feather name="credit-card" size={28} color="#5c17bb" />
      <Text accessibilityRole="header" style={{ fontSize: 24, fontWeight: '700' }}>Meus Cartões</Text>
      {failed ? <>
        <Text>O módulo de Cartão não está disponível. Você pode tentar novamente ou voltar à conta.</Text>
        <Button title="Tentar novamente" onPress={() => { setFailed(false); setSize(null); retry(n => n + 1); }} />
      </> : size !== null && !consent ? <>
        <Text>Baixar Cartão agora usa aproximadamente {Math.ceil(size / 1024)} KB da sua conexão.</Text>
        <Button title="Baixar agora" onPress={() => setConsent(true)} />
      </> : <ActivityIndicator accessibilityLabel="Abrindo Cartão" />}
      <Button title="Voltar" onPress={props.onBack} />
    </View>
  );
}
