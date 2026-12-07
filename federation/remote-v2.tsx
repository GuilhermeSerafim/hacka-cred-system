import { CardScreen, type CardScreenProps } from '@hacka-cred/cartao';
import { Text, View } from 'react-native';

export function CardEntry(props: CardScreenProps) {
  return (
    <View style={{ flex: 1 }}>
      <View style={{ backgroundColor: '#143744', paddingHorizontal: 24, paddingVertical: 10 }}>
        <Text accessibilityRole="header" style={{ color: 'white', fontWeight: '700' }}>Resumo da fatura</Text>
      </View>
      <CardScreen {...props} />
    </View>
  );
}
