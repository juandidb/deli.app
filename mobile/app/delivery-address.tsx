/* Dirección de entrega — Edit delivery address */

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

export default function DeliveryAddressScreen() {
  const { user, setUser } = useUser();
  const [address, setAddress] = useState(user?.deliveryAddress ?? '');
  const [phone, setPhone] = useState(user?.phoneNumber ?? '');
  const [busy, setBusy] = useState(false);

  async function handleSave() {
    if (!user) return;
    if (!address.trim()) {
      Alert.alert('Error', 'Ingresá tu dirección de entrega.');
      return;
    }
    setBusy(true);
    try {
      const sb = getSupabaseClient();
      const { error } = await sb
        .from('profiles')
        .update({
          delivery_address: address.trim(),
          phone_number: phone.trim() || null,
          address_confirmed: true,
        })
        .eq('id', user.id);
      if (error) throw error;
      setUser({
        ...user,
        deliveryAddress: address.trim(),
        phoneNumber: phone.trim() || null,
      });
      Alert.alert('Listo', 'Dirección guardada.');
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
        <Text className="text-xl font-bold text-white">Dirección de entrega</Text>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView className="flex-1 px-5" contentContainerStyle={{ paddingBottom: 40 }}>
          {/* Address */}
          <View className="mb-4">
            <Text className="text-xs font-semibold text-white/60 uppercase mb-1.5">
              Dirección
            </Text>
            <TextInput
              className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-white"
              placeholderTextColor="rgba(255,255,255,0.4)"
              value={address}
              onChangeText={setAddress}
              placeholder="Av. San Martín 1234, Junín"
              multiline
            />
          </View>

          {/* Phone */}
          <View className="mb-4">
            <Text className="text-xs font-semibold text-white/60 uppercase mb-1.5">
              Teléfono de contacto
            </Text>
            <TextInput
              className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-white"
              placeholderTextColor="rgba(255,255,255,0.4)"
              value={phone}
              onChangeText={setPhone}
              placeholder="+54 9 11 1234-5678"
              keyboardType="phone-pad"
            />
          </View>

          {/* Tips */}
          <View className="rounded-xl bg-white/10 border border-white/15 p-4 mb-6">
            <View className="flex-row items-center gap-2 mb-2">
              <Ionicons name="information-circle-outline" size={18} color="rgba(255,255,255,0.7)" />
              <Text className="text-sm font-semibold text-white/80">Tips</Text>
            </View>
            <Text className="text-xs text-white/60 leading-5">
              • Incluí calle, número y entre calles{'\n'}
              • Agregá piso/depto si corresponde{'\n'}
              • Indicá una referencia si es difícil de encontrar
            </Text>
          </View>

          {/* Save */}
          <Pressable
            onPress={handleSave}
            disabled={busy}
            className="rounded-xl bg-[#f5cb58] py-4 items-center"
            style={{ opacity: busy ? 0.6 : 1 }}
          >
            <Text className="font-bold text-[#391713]">
              {busy ? 'Guardando…' : 'Guardar dirección'}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
