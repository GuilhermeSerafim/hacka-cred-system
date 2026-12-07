import { Redirect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AccountScreen } from '@hacka-cred/conta';
import { useAuth } from '../../contexts/AuthContext';
import { useAppTheme } from '../../contexts/ThemeContext';
import { useBanking } from '../../lib/useBanking';

export default function Account() {
  const { token } = useAuth();
  const { mode, colors } = useAppTheme();
  const request = useBanking();
  const router = useRouter();
  if (!token) return <Redirect href="/user/login" />;
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
    <AccountScreen request={request} onBack={() => router.replace('/home')} mode={mode} />
  </SafeAreaView>;
}
