/* Cart / Checkout Screen */

import { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../../src/context/CartContext';
import { useUser } from '../../src/context/UserContext';
import { getRestaurantById } from '../../src/services/api';
import { openWhatsApp } from '../../src/utils/whatsapp';
import { formatNumber } from '../../src/utils/formatNumber';

export default function CartScreen() {
  const { state, removeItem, setQuantity, setNote, clear, total } = useCart();
  const { user } = useUser();

  const [customerName, setCustomerName] = useState(user?.email ?? '');
  const [customerAddress, setCustomerAddress] = useState(
    user?.deliveryAddress ?? ''
  );
  const [generalNote, setGeneralNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<
    'efectivo' | 'transferencia'
  >('efectivo');
  const [sending, setSending] = useState(false);

  if (state.items.length === 0) {
    return (
      <View className="flex-1 bg-[#e95322]">
        <View className="items-center pt-20">
          <View className="h-14 w-14 items-center justify-center rounded-full bg-white/20">
            <Ionicons name="cart" size={28} color="#fff" />
          </View>
          <Text className="mt-4 text-2xl font-bold text-white">Cart</Text>
        </View>

        <View className="mt-6 items-center border-t border-white/20 pt-6">
          <Text className="text-lg text-white/80">Tu carrito está vacío</Text>
        </View>

        <View className="mt-auto items-center justify-center pb-32">
          <Text className="text-center text-xl font-bold text-white">
            ¿Querés agregar{'\n'}algo?
          </Text>
        </View>
      </View>
    );
  }

  const handleCheckout = async () => {
    if (!customerName.trim()) {
      Alert.alert('Falta tu nombre', 'Ingresá tu nombre para continuar.');
      return;
    }
    if (!customerAddress.trim()) {
      Alert.alert('Falta la dirección', 'Ingresá tu dirección de entrega.');
      return;
    }
    if (!state.restaurantId) return;

    setSending(true);
    try {
      const restaurant = await getRestaurantById(state.restaurantId);
      if (!restaurant) {
        Alert.alert('Error', 'No se encontró el restaurante.');
        return;
      }

      openWhatsApp(restaurant.phone, {
        customerName: customerName.trim(),
        customerAddress: customerAddress.trim(),
        restaurantName: restaurant.name,
        lines: state.items.map((it) => ({
          quantity: it.quantity,
          name: it.name,
          unitPrice: it.unitPrice,
          note: it.note,
          extras: it.extras,
        })),
        total,
        generalNote: generalNote.trim(),
        paymentMethod,
      });

      clear();
    } catch (e) {
      Alert.alert('Error', 'No se pudo enviar el pedido. Intentá de nuevo.');
    } finally {
      setSending(false);
    }
  };

  return (
    <View className="flex-1 bg-[#e95322]">
      {/* Header */}
      <View className="items-center pt-14 pb-4">
        <View className="h-14 w-14 items-center justify-center rounded-full bg-white/20">
          <Ionicons name="cart" size={28} color="#fff" />
        </View>
        <Text className="mt-2 text-2xl font-bold text-white">Cart</Text>
      </View>

      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Items count */}
        <View className="border-b border-white/20 pb-3">
          <Text className="text-base text-white/80">
            Tenés {state.items.length} producto{state.items.length > 1 ? 's' : ''} en el carrito
          </Text>
        </View>

        {/* Items */}
        {state.items.map((item) => {
          const extrasTotal = item.extras
            ? item.extras.reduce((s, e) => s + e.price, 0)
            : 0;
          const lineTotal = (item.unitPrice + extrasTotal) * item.quantity;

          return (
            <View
              key={item.itemId}
              className="border-b border-white/10 py-4"
            >
              <View className="flex-row items-center gap-3">
                {item.image && (
                  <Image
                    source={{ uri: item.image }}
                    className="h-16 w-16 rounded-xl"
                    resizeMode="cover"
                  />
                )}
                <View className="flex-1">
                  <Text className="text-base font-bold text-white">
                    {item.name}
                  </Text>
                  <Text className="text-sm text-white/70">
                    ${formatNumber(item.unitPrice)}
                  </Text>
                  {item.extras && item.extras.length > 0 && (
                    <Text className="mt-0.5 text-xs text-white/50">
                      {item.extras.map((e) => e.name).join(', ')}
                    </Text>
                  )}
                </View>
                <View className="items-end">
                  <View className="flex-row items-center gap-2">
                    <Pressable
                      onPress={() => setQuantity(item.itemId, item.quantity - 1)}
                      className="h-7 w-7 items-center justify-center rounded-full bg-white/20"
                    >
                      <Text className="text-white font-bold">−</Text>
                    </Pressable>
                    <Text className="min-w-[20px] text-center text-base font-bold text-white">
                      {item.quantity}
                    </Text>
                    <Pressable
                      onPress={() => setQuantity(item.itemId, item.quantity + 1)}
                      className="h-7 w-7 items-center justify-center rounded-full bg-white/20"
                    >
                      <Text className="text-white font-bold">+</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            </View>
          );
        })}

        {/* Totals */}
        <View className="mt-6 rounded-2xl bg-white/10 p-4">
          <View className="flex-row justify-between mb-2">
            <Text className="text-base font-semibold text-white">Subtotal</Text>
            <Text className="text-base text-white">${formatNumber(total)}</Text>
          </View>
          <View className="flex-row justify-between mb-2">
            <Text className="text-base font-semibold text-white">Envío</Text>
            <Text className="text-base text-white">$0</Text>
          </View>
          <View className="border-t border-white/20 pt-2 mt-2 flex-row justify-between">
            <Text className="text-lg font-bold text-white">Total</Text>
            <Text className="text-lg font-bold text-white">
              ${formatNumber(total)}
            </Text>
          </View>
        </View>

        {/* Checkout form */}
        <View className="mt-6">
          <Text className="mb-2 text-sm font-semibold text-white">Tu nombre</Text>
          <TextInput
            value={customerName}
            onChangeText={setCustomerName}
            placeholder="Nombre completo"
            placeholderTextColor="rgba(255,255,255,0.5)"
            className="mb-4 rounded-2xl bg-white/10 px-4 py-3 text-base text-white"
          />

          <Text className="mb-2 text-sm font-semibold text-white">
            Dirección de entrega
          </Text>
          <TextInput
            value={customerAddress}
            onChangeText={setCustomerAddress}
            placeholder="Tu dirección"
            placeholderTextColor="rgba(255,255,255,0.5)"
            className="mb-4 rounded-2xl bg-white/10 px-4 py-3 text-base text-white"
          />

          <Text className="mb-2 text-sm font-semibold text-white">Observación</Text>
          <TextInput
            value={generalNote}
            onChangeText={setGeneralNote}
            placeholder="Algo que quieras aclarar…"
            placeholderTextColor="rgba(255,255,255,0.5)"
            multiline
            className="mb-4 rounded-2xl bg-white/10 px-4 py-3 text-base text-white"
          />

          <Text className="mb-2 text-sm font-semibold text-white">Método de pago</Text>
          <View className="flex-row gap-3">
            <Pressable
              onPress={() => setPaymentMethod('efectivo')}
              className={`flex-1 rounded-2xl border-2 px-3 py-3 ${
                paymentMethod === 'efectivo'
                  ? 'border-white bg-white/20'
                  : 'border-white/20 bg-white/5'
              }`}
            >
              <Text className="text-center text-sm font-semibold text-white">
                💵 Efectivo
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setPaymentMethod('transferencia')}
              className={`flex-1 rounded-2xl border-2 px-3 py-3 ${
                paymentMethod === 'transferencia'
                  ? 'border-white bg-white/20'
                  : 'border-white/20 bg-white/5'
              }`}
            >
              <Text className="text-center text-sm font-semibold text-white">
                🏦 Transferencia
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {/* Bottom checkout button */}
      <View className="px-5 pb-24 pt-3">
        <Pressable
          onPress={handleCheckout}
          disabled={sending}
          className="rounded-full bg-[#f5cb58] py-4"
        >
          <Text className="text-center text-lg font-bold text-[#391713]">
            {sending ? 'Enviando…' : 'Checkout'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
