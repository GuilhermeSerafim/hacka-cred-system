import React, { useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { login } from '../../lib/api/user';
import {
  Alert,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
// Se não usar Expo: troque por `react-native-vector-icons/Ionicons`
import Ionicons from '@expo/vector-icons/Ionicons';

import { useAppTheme } from '../../contexts/ThemeContext';
import { ThemeToggle } from '../../components/ThemeToggle';
import { ThemeColors } from '../../lib/theme';

const formatCPF = (value: string) => {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
};

export default function LoginScreen() {
  const [cpf, setCpf] = useState('');
  const [senha, setSenha] = useState('');

  // tema: cores vêm do ThemeContext; estilos são função das cores
  const { colors, isDark } = useAppTheme();
  const styles = createStyles(colors);

  const router = useRouter();
  const { signIn } = useAuth();
  const pending = useRef(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const handleLogin = async () => {
    if (pending.current) return;
    setError('');
    if (cpf.replace(/\D/g, '').length !== 11 || !senha) {
      setError('Informe os 11 dígitos do CPF e sua senha.');
      return;
    }
    pending.current = true;
    setWorking(true);
    try {
      const token = await login(cpf, senha);
      await signIn(token);
      router.replace('/home');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível entrar.');
    } finally {
      pending.current = false;
      setWorking(false);
    }
  };

  const handleForgotPassword = () => {
    Alert.alert('Recuperação de senha', 'Para acessar o sandbox, utilize o usuário e a senha fornecidos na coleção do desafio.');
  };

  const handleHelp = () => {
    Alert.alert('Ajuda para entrar', 'Digite o CPF e a senha do sandbox. Confira a conexão e tente novamente.');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View>
            <View style={styles.headerRow}>
              <Text style={styles.title}>Bem-vindo!</Text>
              <ThemeToggle />
            </View>
            <Text style={styles.subtitle}>Acesse sua conta para continuar.</Text>

            <View style={styles.form}>
              <Text style={styles.label}>CPF</Text>
              <TextInput
                style={styles.input}
                value={cpf}
                accessibilityLabel="CPF"
                onChangeText={(t) => setCpf(formatCPF(t))}
                keyboardType="numeric"
                maxLength={14}
                autoCapitalize="none"
                autoCorrect={false}
              />

              <Text style={[styles.label, styles.labelSpacing]}>Senha</Text>
              <TextInput
                style={styles.input}
                value={senha}
                accessibilityLabel="Senha"
                onChangeText={setSenha}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <TouchableOpacity
              onPress={handleForgotPassword}
              style={styles.forgotWrapper}
              activeOpacity={0.7}
            >
              <Text style={styles.forgotText}>Esqueci minha senha</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.primaryButton}
              accessibilityRole="button"
              disabled={working}
              onPress={handleLogin}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryButtonText}>{working ? 'Entrando…' : 'Entrar'}</Text>
            </TouchableOpacity>
            {!!error && <Text accessibilityRole="alert" style={styles.feedback}>{error}</Text>}

            <TouchableOpacity
              style={styles.helpButton}
              onPress={handleHelp}
              activeOpacity={0.85}
            >
              <Ionicons
                name="chatbox-ellipses-outline"
                size={14}
                color={colors.primarySurfaceText}
                style={styles.helpIcon}
              />
              <Text style={styles.helpButtonText}>Precisa de ajuda?</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.securityBox}>
            <Ionicons
              name="shield-checkmark-outline"
              size={20}
              color={colors.infoIcon}
              style={styles.securityIcon}
            />
            <Text style={styles.securityText}>
              Seus dados estão protegidos com criptografia e segurança avançada.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: c.background,
    },
    flex: {
      flex: 1,
    },
    feedback: { marginVertical: 8, color: c.text, fontSize: 14 },
    container: {
      flexGrow: 1,
      justifyContent: 'space-between',
      paddingHorizontal: 12,
      paddingTop: 36,
      paddingBottom: 16,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    title: {
      fontSize: 28,
      fontWeight: '800',
      color: c.text,
    },
    subtitle: {
      fontSize: 11,
      color: c.textSecondary,
      marginTop: 2,
    },
    form: {
      marginTop: 56,
    },
    label: {
      fontSize: 10,
      fontWeight: '700',
      color: c.text,
      marginBottom: 6,
    },
    labelSpacing: {
      marginTop: 16,
    },
    input: {
      height: 40,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 6,
      backgroundColor: c.surface,
      paddingHorizontal: 12,
      fontSize: 14,
      color: c.text,
    },
    forgotWrapper: {
      alignSelf: 'center',
      marginTop: 16,
      marginBottom: 16,
    },
    forgotText: {
      fontSize: 11,
      color: c.primary,
      textDecorationLine: 'underline',
    },
    primaryButton: {
      height: 38,
      borderRadius: 6,
      backgroundColor: c.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryButtonText: {
      color: c.onPrimary,
      fontSize: 12,
      fontWeight: '600',
    },
    helpButton: {
      height: 38,
      marginTop: 8,
      borderRadius: 6,
      backgroundColor: c.primarySurface,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    },
    helpIcon: {
      marginRight: 6,
    },
    helpButtonText: {
      color: c.primarySurfaceText,
      fontSize: 12,
      fontWeight: '600',
    },
    securityBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.infoSurface,
      borderRadius: 4,
      paddingVertical: 10,
      paddingHorizontal: 12,
      marginTop: 24,
    },
    securityIcon: {
      marginRight: 8,
    },
    securityText: {
      flex: 1,
      fontSize: 11,
      color: c.infoSurfaceText,
      lineHeight: 15,
    },
  });
