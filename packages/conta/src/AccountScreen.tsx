import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useMemo, useState, type ComponentProps } from "react";
import {
  ActivityIndicator, Pressable, ScrollView, SectionList, StyleSheet, Text,
  useColorScheme, View,
} from "react-native";
import { currency, readAccount, statementSections, type AccountRequest } from "./account";

export type AccountScreenProps = {
  request: AccountRequest;
  onBack: () => void;
  mode?: "light" | "dark";
};

type Result = Awaited<ReturnType<typeof readAccount>>;
type AccountState = { phase: "loading" | "error" } | { phase: "ready"; account: Result };
type AccountResponse = { request: AccountRequest; attempt: number; state: AccountState };
const shortcuts: { label: string; icon: ComponentProps<typeof Ionicons>["name"] }[] = [
  { label: "Pagar", icon: "barcode-outline" },
  { label: "PIX", icon: "diamond-outline" },
  { label: "Cartão Digital", icon: "card-outline" },
  { label: "Transferir", icon: "swap-horizontal-outline" },
  { label: "Investir", icon: "trending-up-outline" },
  { label: "Minha Fatura", icon: "receipt-outline" },
  { label: "Gestão do Cartão", icon: "settings-outline" },
  { label: "Ajuda", icon: "help-circle-outline" },
];

const light = {
  background: "#FFFFFF", text: "#141316", secondary: "#4C4953", card: "#E9E9FF",
  accent: "#6200FF", line: "#E9E8EC", muted: "#F6F5F9", credit: "#126643",
};
const dark = {
  background: "#17151B", text: "#F5F2FA", secondary: "#C9C5D0", card: "#363044",
  accent: "#C5A6FF", line: "#3E3945", muted: "#2B2730", credit: "#81D6AE",
};

export function AccountScreen({ request, onBack, mode }: AccountScreenProps) {
  const systemMode = useColorScheme();
  const colors = (mode ?? systemMode) === "dark" ? dark : light;
  const [response, setResponse] = useState<AccountResponse>();
  const [attempt, setAttempt] = useState(0);
  const [showBalance, setShowBalance] = useState(true);
  const state: AccountState = response?.request === request && response.attempt === attempt
    ? response.state : { phase: "loading" };
  useEffect(() => {
    let active = true;
    const finish = (next: AccountState) => {
      if (active) setResponse({ request, attempt, state: next });
    };
    readAccount(request).then(
      (account) => finish({ phase: "ready", account }),
      () => finish({ phase: "error" }),
    );
    return () => { active = false; };
  }, [request, attempt]);
  const account = state.phase === "ready" ? state.account : null;
  const sections = useMemo(
    () => account ? statementSections(account.transactions) : [], [account],
  );
  const foreground = { color: colors.text };
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={styles.bar}>
        <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={onBack} style={styles.back}>
          <Ionicons name="arrow-back-outline" color={colors.text} size={24} />
        </Pressable>
        <Text accessibilityRole="header" style={[styles.barTitle, foreground]}>Minha Conta</Text>
      </View>
      {account ? (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={styles.statement}
          ListHeaderComponent={
            <View>
              <Text style={[styles.label, { color: colors.secondary }]}>Conta corrente</Text>
              <Text style={[styles.accountNumber, foreground]}>{account.number}</Text>
              <View style={[styles.balance, { backgroundColor: colors.card }]}>
                <View style={styles.balanceText}>
                  <Text style={[styles.label, foreground]}>Saldo da conta</Text>
                  <Text style={[styles.amount, foreground]}>{showBalance ? currency.format(account.balance) : "••••••"}</Text>
                </View>
                <Pressable
                  accessibilityRole="button" accessibilityLabel={showBalance ? "Ocultar saldo" : "Mostrar saldo"}
                  onPress={() => setShowBalance((value) => !value)} style={styles.eye}>
                  <Ionicons name={showBalance ? "eye-outline" : "eye-off-outline"} color={colors.text} size={24} />
                </Pressable>
              </View>
              <Text accessibilityRole="header" style={[styles.heading, foreground]}>Atalhos</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shortcuts}>
                {shortcuts.map(({ label, icon }) => (
                  <View key={label} style={styles.shortcut}>
                    <View style={[styles.circle, { backgroundColor: colors.muted }]}>
                      <Ionicons name={icon} size={24} color={colors.accent} />
                    </View>
                    <Text style={[styles.shortcutLabel, foreground]}>{label}</Text>
                  </View>
                ))}
              </ScrollView>
              <Text accessibilityRole="header" style={[styles.heading, foreground]}>Lançamentos</Text>
            </View>
          }
          renderSectionHeader={({ section }) => (
            <Text style={[styles.date, { color: colors.secondary }]}>{section.title}</Text>
          )}
          renderItem={({ item }) => {
            const credit = item.tipo === "ENTRADA";
            return (
              <View style={[styles.transaction, { borderBottomColor: colors.line }]}>
                <View style={[styles.transactionIcon, { backgroundColor: colors.muted }]}>
                  <Ionicons name={credit ? "arrow-down-outline" : "arrow-up-outline"} size={20} color={colors.accent} />
                </View>
                <Text style={[styles.description, foreground]}>{item.descricao}</Text>
                <Text style={[styles.transactionAmount, { color: credit ? colors.credit : colors.text }]}>
                  {(credit ? "+ " : "− ") + currency.format(Math.abs(item.valor))}
                </Text>
              </View>
            );
          }}
          ListEmptyComponent={<Text style={[styles.message, { color: colors.secondary }]}>Nenhum lançamento nesta conta.</Text>}
        />
      ) : (
        <View style={styles.status} accessibilityLiveRegion="polite">
          {state.phase === "loading" && <ActivityIndicator color={colors.accent} />}
          <Text style={[styles.message, foreground]}>
            {state.phase === "loading" ? "Carregando sua conta…" :
              state.phase === "error" ? "Não foi possível carregar sua conta." : "Nenhuma conta disponível."}
          </Text>
          {state.phase === "error" && (
            <Pressable accessibilityRole="button" onPress={() => setAttempt((value) => value + 1)} style={styles.retry}>
              <Text style={[styles.retryLabel, { color: colors.accent }]}>Tentar novamente</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  bar: { minHeight: 58, flexDirection: "row", alignItems: "center", paddingHorizontal: 12 },
  back: { width: 48, minHeight: 48, justifyContent: "center", alignItems: "center" },
  barTitle: { flex: 1, paddingRight: 48, textAlign: "center", fontSize: 17, fontWeight: "600" },
  statement: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 40 },
  label: { fontSize: 14, lineHeight: 20 },
  accountNumber: { fontSize: 24, lineHeight: 32, fontWeight: "600" },
  balance: { marginTop: 16, paddingHorizontal: 24, paddingVertical: 17, minHeight: 98, borderRadius: 16, flexDirection: "row", alignItems: "center" },
  balanceText: { flex: 1 },
  amount: { fontSize: 24, lineHeight: 32, fontWeight: "700", marginTop: 4 },
  eye: { width: 48, minHeight: 48, alignItems: "center", justifyContent: "center" },
  heading: { fontSize: 18, fontWeight: "700", marginTop: 28, marginBottom: 12 },
  shortcuts: { gap: 4 },
  shortcut: { width: 60, alignItems: "center" },
  circle: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  shortcutLabel: { fontSize: 12, lineHeight: 16, textAlign: "center", marginTop: 6 },
  date: { fontSize: 14, fontWeight: "600", paddingVertical: 12 },
  transaction: { minHeight: 70, paddingVertical: 12, flexDirection: "row", gap: 12, alignItems: "center", borderBottomWidth: StyleSheet.hairlineWidth },
  transactionIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  description: { flex: 1, fontSize: 14, lineHeight: 19 },
  transactionAmount: { fontWeight: "600", fontSize: 14, flexShrink: 1, textAlign: "right" },
  status: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 24 },
  message: { fontSize: 16, lineHeight: 24, marginVertical: 8 },
  retry: { paddingHorizontal: 16, minHeight: 48, justifyContent: "center" },
  retryLabel: { fontSize: 16, fontWeight: "700" },
});
