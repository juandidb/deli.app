import '../global.css';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { UserProvider } from '../src/context/UserContext';
import { CartProvider } from '../src/context/CartContext';
import { View } from 'react-native';

export default function RootLayout() {
  return (
    <UserProvider>
      <CartProvider>
        <View className="flex-1 bg-[#f5cb58]">
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: '#f5cb58' },
              animation: 'slide_from_right',
            }}
          />
        </View>
      </CartProvider>
    </UserProvider>
  );
}
