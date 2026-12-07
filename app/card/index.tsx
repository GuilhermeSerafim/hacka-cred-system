import { Redirect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CardEntry } from '../../lib/federation/CardEntry';
import { useAuth } from '../../contexts/AuthContext';
import { useAppTheme } from '../../contexts/ThemeContext';
import { useBanking } from '../../lib/useBanking';

export default function Card() {
  const { token } = useAuth();
  const { mode, colors } = useAppTheme();
  const request = useBanking();
  const router = useRouter();
  if (!token) return <Redirect href="/user/login" />;
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
    <CardEntry request={request} onBack={() => router.replace('/home')} mode={mode} />
  </SafeAreaView>;
}
