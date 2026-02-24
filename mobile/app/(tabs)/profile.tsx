/* Profile Screen */

import { View, Text, Pressable, Alert, Image, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useUser } from '../../src/context/UserContext';

const SUPPORT_PHONE = '+542317471695';

type MenuItemDef = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  action: () => void;
};

export default function ProfileScreen() {
  const { user, loading, logout } = useUser();

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#e95322]">
        <Text className="text-white/80">Cargando…</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View className="flex-1 items-center justify-center bg-[#e95322] px-6">
        <Ionicons name="person-outline" size={64} color="rgba(255,255,255,0.5)" />
        <Text className="mt-4 text-center text-xl font-bold text-white">
          No estás conectado
        </Text>
        <Pressable
          onPress={() => router.push('/login')}
          className="mt-6 rounded-full bg-[#f5cb58] px-10 py-4"
        >
          <Text className="text-center text-base font-bold text-[#391713]">
            Iniciar Sesión
          </Text>
        </Pressable>
      </View>
    );
  }

  const handleLogout = () => {
    Alert.alert('Cerrar Sesión', '¿Estás seguro?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Salir',
        style: 'destructive',
        onPress: async () => {
          await logout();
        },
      },
    ]);
  };

  const openWhatsApp = () => {
    const url = `https://wa.me/${SUPPORT_PHONE.replace(/\D/g, '')}?text=${encodeURIComponent('Hola, necesito ayuda con 9Delivery')}`;
    Linking.openURL(url).catch(() =>
      Alert.alert('Error', 'No se pudo abrir WhatsApp.')
    );
  };

  const MENU_ITEMS: MenuItemDef[] = [
    {
      icon: 'receipt-outline',
      label: 'Mis Pedidos',
      action: () => router.push('/my-orders'),
    },
    {
      icon: 'person-outline',
      label: 'Mi Perfil',
      action: () => router.push('/edit-profile'),
    },
    {
      icon: 'location-outline',
      label: 'Dirección de entrega',
      action: () => router.push('/delivery-address'),
    },
    {
      icon: 'card-outline',
      label: 'Métodos de pago',
      action: () => Alert.alert('Próximamente', 'Los métodos de pago estarán disponibles pronto.'),
    },
    {
      icon: 'chatbubble-outline',
      label: 'Contactanos',
      action: openWhatsApp,
    },
    {
      icon: 'help-circle-outline',
      label: 'Ayuda y FAQ',
      action: () => router.push('/help'),
    },
    {
      icon: 'settings-outline',
      label: 'Configuración',
      action: () => Alert.alert('Próximamente', 'La configuración estará disponible pronto.'),
    },
  ];

  return (
    <View className="flex-1 bg-[#e95322]">
      {/* Profile header */}
      <View className="flex-row items-center gap-4 px-5 pt-16 pb-6">
        <Pressable onPress={() => router.back()} className="mr-2">
          <Ionicons name="chevron-back" size={24} color="white" />
        </Pressable>
        <View className="h-16 w-16 items-center justify-center rounded-full bg-white/20 overflow-hidden">
          <Ionicons name="person" size={32} color="white" />
        </View>
        <View className="flex-1">
          <Text className="text-lg font-bold text-white">
            {user.email?.split('@')[0] || 'Usuario'}
          </Text>
          <Text className="text-sm text-white/70">{user.email}</Text>
        </View>
      </View>

      {/* Admin / Restaurant panel link */}
      {(user.role === 'admin' || user.role === 'restaurant') && (
        <Pressable
          onPress={() => router.push('/(admin)')}
          className="mx-5 mt-2 flex-row items-center gap-3 rounded-2xl bg-[#1a1a2e] p-4"
          style={{ elevation: 3, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } }}
        >
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20">
            <Ionicons name="storefront" size={20} color="#10b981" />
          </View>
          <View className="flex-1">
            <Text className="text-base font-bold text-white">Panel Admin</Text>
            <Text className="text-xs text-white/50">
              {user.role === 'admin' ? 'Gestionar restaurantes y solicitudes' : 'Gestionar tu restaurante'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#10b981" />
        </Pressable>
      )}

      {/* Menu items */}
      <View className="flex-1 px-5 pt-4">
        {MENU_ITEMS.map((item, index) => (
          <Pressable
            key={index}
            onPress={item.action}
            className="flex-row items-center gap-4 py-4 border-b border-white/10"
          >
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-white/15">
              <Ionicons name={item.icon} size={20} color="white" />
            </View>
            <Text className="flex-1 text-base font-medium text-white">
              {item.label}
            </Text>
            <Ionicons name="chevron-forward" size={18} color="rgba(255,255,255,0.5)" />
          </Pressable>
        ))}

        {/* Logout */}
        <Pressable
          onPress={handleLogout}
          className="mt-6 flex-row items-center gap-4 py-4"
        >
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-white/15">
            <Ionicons name="log-out-outline" size={20} color="white" />
          </View>
          <Text className="flex-1 text-base font-medium text-white">
            Cerrar Sesión
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
