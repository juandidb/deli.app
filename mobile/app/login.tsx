/* Login Screen */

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
  Image,
  ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { sbSignIn } from '../src/services/supabaseApi';
import { useUser } from '../src/context/UserContext';

export default function LoginScreen() {
  const { login } = useUser();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Campos vacíos', 'Ingresá email y contraseña.');
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await sbSignIn(email.trim(), password);
      if (error) {
        Alert.alert('Error', error.message);
        return;
      }
      if (data.user) {
        login({ id: data.user.id, email: data.user.email ?? '' });
        router.replace('/(tabs)');
      }
    } catch (e) {
      Alert.alert('Error', 'No se pudo conectar. Intentá de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-[#f5cb58]"
    >
      {/* Top yellow header area */}
      <View className="px-5 pt-14 pb-6">
        <View className="flex-row items-center">
          <Pressable onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color="#e95322" />
          </Pressable>
          <Text className="ml-4 text-2xl font-bold text-[#e95322]">
            Iniciar Sesión
          </Text>
        </View>
      </View>

      {/* White content area */}
      <ScrollView
        className="flex-1 rounded-t-3xl bg-[#f5f5f5]"
        contentContainerStyle={{ padding: 24, paddingBottom: 60 }}
        keyboardShouldPersistTaps="handled"
      >
        <Text className="text-2xl font-bold text-[#391713]">Bienvenido</Text>
        <Text className="mt-2 text-sm text-[#391713]/50">
          Ingresá a tu cuenta de deli.app
        </Text>

        <View className="mt-8">
          <Text className="mb-2 text-sm font-medium text-[#391713]">
            Email o Número de teléfono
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
            Contraseña
          </Text>
          <View className="mb-2 flex-row items-center rounded-2xl border border-[#f3e9b5] bg-[#f3e9b5] px-4">
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••••"
              placeholderTextColor="rgba(57,23,19,0.35)"
              secureTextEntry={!showPassword}
              autoComplete="password"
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

          <Pressable className="mb-6 self-end">
            <Text className="text-sm text-[#e95322]">
              ¿Olvidaste tu contraseña?
            </Text>
          </Pressable>

          <Pressable
            onPress={handleLogin}
            disabled={loading}
            className="rounded-full bg-[#e95322] py-4"
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-center text-lg font-bold text-white">
                Iniciar Sesión
              </Text>
            )}
          </Pressable>

          <Text className="mt-6 text-center text-sm text-[#391713]/40">
            o iniciá sesión con
          </Text>

          {/* Social login icons */}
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
            onPress={() => router.replace('/register')}
            className="mt-6"
          >
            <Text className="text-center text-sm text-[#391713]/50">
              ¿No tenés cuenta?{' '}
              <Text className="font-semibold text-[#e95322]">Registrate</Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
