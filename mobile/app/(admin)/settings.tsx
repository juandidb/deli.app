/* Admin — Account / Settings */

import { View, Text, Pressable, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useUser } from '../../src/context/UserContext';

export default function AdminSettingsScreen() {
  const { user, logout } = useUser();

  const handleLogout = () => {
    Alert.alert('Cerrar Sesión', '¿Estás seguro?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Salir',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(tabs)');
        },
      },
    ]);
  };

  return (
    <View className="flex-1 bg-[#0f1419]">
      <View className="px-5 pt-14 pb-6">
        <Text className="text-2xl font-bold text-white">Cuenta</Text>
        <Text className="text-sm text-white/50 mt-1">Administrá tu sesión</Text>
      </View>

      {/* User card */}
      <View className="mx-5 rounded-2xl bg-white/5 border border-white/10 p-5 mb-6">
        <View className="flex-row items-center gap-3">
          <View className="h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20">
            <Ionicons name="person" size={28} color="#10b981" />
          </View>
          <View className="flex-1">
            <Text className="text-base font-bold text-white">
              {user?.email?.split('@')[0] || 'Usuario'}
            </Text>
            <Text className="text-sm text-white/50">{user?.email}</Text>
            <View className="mt-1 self-start rounded-full bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-0.5">
              <Text className="text-xs font-bold text-emerald-400 uppercase">
                {user?.role}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Menu items */}
      <View className="mx-5">
        <Pressable
          onPress={() => router.push('/(tabs)')}
          className="flex-row items-center gap-4 py-4 border-b border-white/5"
        >
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-white/10">
            <Ionicons name="home-outline" size={20} color="white" />
          </View>
          <Text className="flex-1 text-base font-medium text-white">
            Ir al catálogo
          </Text>
          <Ionicons name="chevron-forward" size={18} color="rgba(255,255,255,0.3)" />
        </Pressable>

        <Pressable
          onPress={() => router.push('/(tabs)/profile')}
          className="flex-row items-center gap-4 py-4 border-b border-white/5"
        >
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-white/10">
            <Ionicons name="person-outline" size={20} color="white" />
          </View>
          <Text className="flex-1 text-base font-medium text-white">Mi Perfil</Text>
          <Ionicons name="chevron-forward" size={18} color="rgba(255,255,255,0.3)" />
        </Pressable>

        <Pressable
          onPress={handleLogout}
          className="flex-row items-center gap-4 py-4 mt-4"
        >
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-rose-500/10">
            <Ionicons name="log-out-outline" size={20} color="#f87171" />
          </View>
          <Text className="flex-1 text-base font-medium text-rose-400">
            Cerrar Sesión
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
