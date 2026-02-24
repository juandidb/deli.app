/* Mi Perfil — Edit user profile info */

import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '../src/context/UserContext';
import { getSupabaseClient } from '../src/services/supabaseClient';

export default function EditProfileScreen() {
  const { user, setUser } = useUser();
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber ?? '');
  const [busy, setBusy] = useState(false);

  async function handleSave() {
    if (!user) return;
    setBusy(true);
    try {
      const sb = getSupabaseClient();
      const { error } = await sb
        .from('profiles')
        .update({ phone_number: phoneNumber.trim() || null })
        .eq('id', user.id);
      if (error) throw error;
      setUser({ ...user, phoneNumber: phoneNumber.trim() || null });
      Alert.alert('Listo', 'Perfil actualizado.');
      router.back();
    } catch (e: any) {
      Alert.alert('Error', e.message ?? 'No se pudo guardar');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View className="flex-1 bg-[#e95322]">
      {/* Header */}
      <View className="flex-row items-center gap-3 px-5 pt-14 pb-4">
        <Pressable onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="white" />
        </Pressable>
        <Text className="text-xl font-bold text-white">Mi Perfil</Text>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView className="flex-1 px-5" contentContainerStyle={{ paddingBottom: 40 }}>
          {/* Email (read-only) */}
          <View className="mb-4">
            <Text className="text-xs font-semibold text-white/60 uppercase mb-1.5">Email</Text>
            <View className="rounded-xl bg-white/10 border border-white/15 px-4 py-3">
              <Text className="text-white/70">{user?.email ?? '-'}</Text>
            </View>
            <Text className="text-xs text-white/40 mt-1">El email no se puede cambiar.</Text>
          </View>

          {/* Role (read-only) */}
          <View className="mb-4">
            <Text className="text-xs font-semibold text-white/60 uppercase mb-1.5">Rol</Text>
            <View className="rounded-xl bg-white/10 border border-white/15 px-4 py-3">
              <Text className="text-white/70 capitalize">{user?.role || 'cliente'}</Text>
            </View>
          </View>

          {/* Phone number */}
          <View className="mb-4">
            <Text className="text-xs font-semibold text-white/60 uppercase mb-1.5">
              Teléfono de contacto
            </Text>
            <TextInput
              className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-white"
              placeholderTextColor="rgba(255,255,255,0.4)"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              placeholder="+54 9 11 1234-5678"
              keyboardType="phone-pad"
            />
          </View>

          {/* Save */}
          <Pressable
            onPress={handleSave}
            disabled={busy}
            className="mt-2 rounded-xl bg-[#f5cb58] py-4 items-center"
            style={{ opacity: busy ? 0.6 : 1 }}
          >
            <Text className="font-bold text-[#391713]">
              {busy ? 'Guardando…' : 'Guardar cambios'}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
