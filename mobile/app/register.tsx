/* Register Screen */

import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { sbSignUp } from '../src/services/supabaseApi';
import { useUser } from '../src/context/UserContext';

export default function RegisterScreen() {
  const { login } = useUser();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleRegister = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Campos vacíos', 'Completá todos los campos.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Error', 'La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await sbSignUp(email.trim(), password);
      if (error) {
        Alert.alert('Error', error.message);
        return;
      }
      if (data.user) {
        login({ id: data.user.id, email: data.user.email ?? '' });
        Alert.alert(
          'Cuenta creada',
          'Revisá tu email para confirmar la cuenta.',
          [{ text: 'OK', onPress: () => router.replace('/(tabs)') }]
        );
      }
    } catch (e) {
      Alert.alert('Error', 'No se pudo registrar. Intentá de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-[#f5cb58]"
    >
      {/* Top yellow header */}
      <View className="px-5 pt-14 pb-6">
        <View className="flex-row items-center">
          <Pressable onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color="#e95322" />
          </Pressable>
          <Text className="ml-4 text-2xl font-bold text-[#e95322]">
            Nueva Cuenta
          </Text>
        </View>
      </View>

      {/* White/light content area */}
      <ScrollView
        className="flex-1 rounded-t-3xl bg-[#f5f5f5]"
        contentContainerStyle={{ padding: 24, paddingBottom: 60 }}
        keyboardShouldPersistTaps="handled"
      >
        <View>
          <Text className="mb-2 text-sm font-medium text-[#391713]">
            Nombre completo
          </Text>
          <TextInput
            value={fullName}
            onChangeText={setFullName}
            placeholder="Tu nombre"
            placeholderTextColor="rgba(57,23,19,0.35)"
            className="mb-5 rounded-2xl border border-[#f3e9b5] bg-[#f3e9b5] px-4 py-3.5 text-base text-[#391713]"
          />

          <Text className="mb-2 text-sm font-medium text-[#391713]">
            Contraseña
          </Text>
          <View className="mb-5 flex-row items-center rounded-2xl border border-[#f3e9b5] bg-[#f3e9b5] px-4">
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Mínimo 6 caracteres"
              placeholderTextColor="rgba(57,23,19,0.35)"
              secureTextEntry={!showPassword}
              className="flex-1 py-3.5 text-base text-[#391713]"
            />
            <Pressable onPress={() => setShowPassword(!showPassword)}>
              <Ionicons
                name={showPassword ? 'eye-off' : 'eye'}
                size={20}
                color="#391713"
              />
            </Pressable>
          </View>

          <Text className="mb-2 text-sm font-medium text-[#391713]">
            Email
          </Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="ejemplo@ejemplo.com"
            placeholderTextColor="rgba(57,23,19,0.35)"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            className="mb-5 rounded-2xl border border-[#f3e9b5] bg-[#f3e9b5] px-4 py-3.5 text-base text-[#391713]"
          />

          <Text className="mb-2 text-sm font-medium text-[#391713]">
            Número de teléfono
          </Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            placeholder="+ 123 456 789"
            placeholderTextColor="rgba(57,23,19,0.35)"
            keyboardType="phone-pad"
            className="mb-5 rounded-2xl border border-[#f3e9b5] bg-[#f3e9b5] px-4 py-3.5 text-base text-[#391713]"
          />

          <Text className="mb-4 text-center text-xs text-[#391713]/40">
            Al continuar, aceptás los{' '}
            <Text className="font-medium text-[#391713]/60">
              Términos de Uso
            </Text>{' '}
            y{' '}
            <Text className="font-medium text-[#391713]/60">
              Políticas de Privacidad
            </Text>
            .
          </Text>

          <Pressable
            onPress={handleRegister}
            disabled={loading}
            className="rounded-full bg-[#e95322] py-4"
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-center text-lg font-bold text-white">
                Registrarse
              </Text>
            )}
          </Pressable>

          <Text className="mt-5 text-center text-sm text-[#391713]/40">
            o registrate con
          </Text>

          {/* Social signup icons */}
          <View className="mt-4 flex-row items-center justify-center gap-4">
            <Pressable className="h-12 w-12 items-center justify-center rounded-2xl bg-[#ffdecf]">
              <Ionicons name="logo-google" size={22} color="#e95322" />
            </Pressable>
            <Pressable className="h-12 w-12 items-center justify-center rounded-2xl bg-[#ffdecf]">
              <Ionicons name="logo-facebook" size={22} color="#e95322" />
            </Pressable>
            <Pressable className="h-12 w-12 items-center justify-center rounded-2xl bg-[#ffdecf]">
              <Ionicons name="finger-print" size={22} color="#e95322" />
            </Pressable>
          </View>

          <Pressable
            onPress={() => router.replace('/login')}
            className="mt-5"
          >
            <Text className="text-center text-sm text-[#391713]/50">
              ¿Ya tenés cuenta?{' '}
              <Text className="font-semibold text-[#e95322]">
                Iniciá Sesión
              </Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
