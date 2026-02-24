/* Ayuda y FAQ */

import { View, Text, ScrollView, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';

const FAQ_ITEMS = [
  {
    question: '¿Cómo hago un pedido?',
    answer:
      'Elegí un restaurante, agregá los platos que quieras al carrito y completá el formulario de pedido. Te vamos a contactar por WhatsApp para confirmar.',
  },
  {
    question: '¿Cuáles son los métodos de pago?',
    answer:
      'Podés pagar en efectivo al recibir el pedido o por transferencia bancaria. El detalle se coordina con el restaurante.',
  },
  {
    question: '¿Cuánto tarda la entrega?',
    answer:
      'El tiempo de entrega depende de cada restaurante. Podés ver el tiempo estimado en la ficha de cada uno.',
  },
  {
    question: '¿Puedo cancelar un pedido?',
    answer:
      'Si tu pedido todavía está en estado "pendiente", contactanos y vemos de cancelarlo. Una vez aceptado, la cancelación depende del restaurante.',
  },
  {
    question: '¿Cómo me registro como restaurante?',
    answer:
      'Desde tu perfil, contactanos por WhatsApp y te guiamos para dar de alta tu restaurante en la plataforma.',
  },
  {
    question: '¿Hay costo de envío?',
    answer:
      'Cada restaurante define su propio costo de envío. Lo podés ver antes de hacer el pedido. Algunos ofrecen solo retiro en local.',
  },
  {
    question: '¿Cómo cambio mi dirección de entrega?',
    answer:
      'Andá a tu perfil → "Dirección de entrega" y actualizala. También podés cambiarla al momento de hacer un pedido.',
  },
];

export default function HelpScreen() {
  return (
    <View className="flex-1 bg-[#e95322]">
      {/* Header */}
      <View className="flex-row items-center gap-3 px-5 pt-14 pb-4">
        <Pressable onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="white" />
        </Pressable>
        <Text className="text-xl font-bold text-white">Ayuda y FAQ</Text>
      </View>

      <ScrollView className="flex-1 px-5" contentContainerStyle={{ paddingBottom: 40 }}>
        <Text className="text-sm text-white/60 mb-4">
          Preguntas frecuentes sobre 9Delivery
        </Text>

        {FAQ_ITEMS.map((item, index) => (
          <FaqItem key={index} question={item.question} answer={item.answer} />
        ))}

        {/* Contact support */}
        <View className="mt-6 rounded-2xl bg-white/10 border border-white/15 p-5 items-center">
          <Ionicons name="chatbubble-ellipses-outline" size={32} color="rgba(255,255,255,0.6)" />
          <Text className="mt-2 text-base font-bold text-white">¿No encontrás tu respuesta?</Text>
          <Text className="mt-1 text-sm text-white/60 text-center">
            Contactanos por WhatsApp y te ayudamos.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

function FaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);

  return (
    <Pressable
      onPress={() => setOpen(!open)}
      className="mb-3 rounded-xl bg-white/10 border border-white/10 overflow-hidden"
    >
      <View className="flex-row items-center gap-3 p-4">
        <View className="flex-1">
          <Text className="text-sm font-semibold text-white">{question}</Text>
        </View>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={18}
          color="rgba(255,255,255,0.5)"
        />
      </View>
      {open && (
        <View className="px-4 pb-4 border-t border-white/5">
          <Text className="text-sm text-white/70 leading-5 mt-2">{answer}</Text>
        </View>
      )}
    </Pressable>
  );
}
