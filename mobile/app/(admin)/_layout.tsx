import { Tabs, Redirect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '../../src/context/UserContext';
import { View, Text, ActivityIndicator } from 'react-native';

export default function AdminTabsLayout() {
  const { user, loading } = useUser();

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#1a1a2e]">
        <ActivityIndicator size="large" color="#10b981" />
        <Text className="mt-3 text-white/60">Cargando…</Text>
      </View>
    );
  }

  const isAdmin = user?.role === 'admin';
  const isRestaurant = user?.role === 'restaurant';

  if (!user || (!isAdmin && !isRestaurant)) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#1a1a2e',
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          borderTopWidth: 0,
          height: 65,
          paddingBottom: 10,
          paddingTop: 8,
          position: 'absolute',
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarActiveTintColor: '#10b981',
        tabBarInactiveTintColor: 'rgba(255,255,255,0.4)',
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Restaurantes',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="storefront-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: 'Pedidos',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="receipt-outline" size={size} color={color} />
          ),
        }}
      />
      {isAdmin ? (
        <Tabs.Screen
          name="requests"
          options={{
            title: 'Solicitudes',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="mail-outline" size={size} color={color} />
            ),
          }}
        />
      ) : (
        <Tabs.Screen
          name="requests"
          options={{
            href: null, // hide for non-admin
          }}
        />
      )}
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Cuenta',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-circle-outline" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
