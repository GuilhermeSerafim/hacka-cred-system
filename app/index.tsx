import { Redirect } from 'expo-router';
import { Image, View } from 'react-native';
import { useAuth } from '../contexts/AuthContext';

export default function Splash() {
  const { isLoading, isLoggedIn } = useAuth();
  if (!isLoading) return <Redirect href={isLoggedIn ? '/home' : '/user/login'} />;
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' }}>
    <Image accessibilityLabel="Portal do Cartão" source={require('../assets/splash.png')} resizeMode="contain" style={{ width: '72%', height: 220 }} />
  </View>;
}
