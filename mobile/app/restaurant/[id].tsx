/* Restaurant Detail — Menú + agregar al carrito */

import { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  Pressable,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../../src/context/CartContext';
import { getRestaurantById } from '../../src/services/api';
import type { Restaurant, MenuItem } from '../../src/types/domain';
import { formatNumber } from '../../src/utils/formatNumber';
import { CATEGORY_MAP } from '../(tabs)/index';

function MenuItemCard({
  item,
  onAdd,
  qty,
}: {
  item: MenuItem;
  onAdd: () => void;
  qty: number;
}) {
  return (
    <View className="mb-4 overflow-hidden rounded-2xl bg-white" style={{ elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } }}>
      {item.image && (
        <Image
          source={{ uri: item.image }}
          className="h-44 w-full"
          resizeMode="cover"
        />
      )}
      <View className="p-4">
        <View className="flex-row items-start justify-between">
          <View className="flex-1">
            <View className="flex-row items-center gap-2">
              <Text className="text-lg font-bold text-[#391713]">{item.name}</Text>
              {item.extras && item.extras.length > 0 && (
                <Text className="text-xs text-[#391713]/40">
                  +{item.extras.length} extra{item.extras.length > 1 ? 's' : ''}
                </Text>
              )}
            </View>
            {item.description ? (
              <Text className="mt-1 text-sm text-[#391713]/50" numberOfLines={2}>
                {item.description}
              </Text>
            ) : null}
          </View>
          <Pressable className="ml-2">
            <Ionicons name="heart-outline" size={22} color="#e95322" />
          </Pressable>
        </View>
        <View className="mt-3 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            {!item.available && (
              <View className="rounded-full bg-red-100 px-2 py-0.5">
                <Text className="text-xs text-red-600">No disponible</Text>
              </View>
            )}
          </View>
          <View className="flex-row items-center gap-3">
            {qty > 0 && (
              <View className="h-6 w-6 items-center justify-center rounded-full bg-[#e95322]">
                <Text className="text-xs font-bold text-white">{qty}</Text>
              </View>
            )}
            <Pressable
              onPress={onAdd}
              disabled={!item.available}
              className={`h-10 w-10 items-center justify-center rounded-full ${
                item.available ? 'bg-[#e95322]' : 'bg-gray-200'
              }`}
            >
              <Ionicons
                name="add"
                size={22}
                color={item.available ? '#fff' : '#999'}
              />
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

export default function RestaurantDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { addItem, state } = useCart();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    getRestaurantById(id)
      .then((r) => {
        setRestaurant(r);
        if (!r) setError('Restaurante no encontrado');
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Error'))
      .finally(() => setLoading(false));
  }, [id]);

  const qtyByItemId = useMemo(() => {
    const map: Record<string, number> = {};
    for (const it of state.items) map[it.itemId] = (map[it.itemId] ?? 0) + it.quantity;
    return map;
  }, [state.items]);

  const groupedMenu = useMemo(() => {
    if (!restaurant) return [];
    const bucket: Record<string, MenuItem[]> = {};
    restaurant.menu.forEach((item) => {
      const cat = item.category || 'Otros';
      bucket[cat] = bucket[cat] ? [...bucket[cat], item] : [item];
    });
    const declared = restaurant.categories || [];
    const extras = Object.keys(bucket)
      .filter((c) => !declared.includes(c))
      .sort();
    const ordered = [...declared, ...extras].filter(
      (c) => bucket[c]?.length
    );
    return ordered.map((category) => ({ category, items: bucket[category] }));
  }, [restaurant]);

  const filteredMenu = useMemo(() => {
    if (!activeCategory) return groupedMenu;
    return groupedMenu.filter((g) => g.category === activeCategory);
  }, [groupedMenu, activeCategory]);

  const cartCount = state.items.reduce((acc, it) => acc + it.quantity, 0);

  const handleAdd = (item: MenuItem) => {
    if (!restaurant) return;
    const result = addItem({
      restaurantId: restaurant.id,
      item: {
        id: item.id,
        name: item.name,
        price: item.price,
        image: item.image,
        extras: item.extras,
      },
    });
    if (!result.ok) {
      Alert.alert('Carrito', result.error);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#f5cb58]">
        <ActivityIndicator size="large" color="#e95322" />
        <Text className="mt-3 text-[#391713]/50">Cargando menú…</Text>
      </View>
    );
  }

  if (error || !restaurant) {
    return (
      <View className="flex-1 items-center justify-center bg-[#f5cb58] px-6">
        <Ionicons name="alert-circle-outline" size={48} color="#e95322" />
        <Text className="mt-3 text-center text-base text-[#e95322]">
          {error ?? 'Restaurante no encontrado'}
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="mt-4 rounded-full bg-[#e95322] px-6 py-3"
        >
          <Text className="text-sm font-semibold text-white">Volver</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-[#e95322]">
      {/* Top header with search */}
      <View className="flex-row items-center justify-between px-5 pt-14 pb-4">
        <View className="flex-row items-center rounded-full bg-white/90 px-4 py-2.5 flex-1 mr-3">
          <Ionicons name="search" size={18} color="#391713" />
          <Text className="ml-2 text-sm text-[#391713]/40">Buscar...</Text>
        </View>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="close" size={24} color="white" />
        </Pressable>
      </View>

      {/* Category tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 12 }}
        style={{ flexGrow: 0 }}
      >
        {restaurant.categories.map((cat) => {
          const mapped = CATEGORY_MAP[cat];
          const icon = (mapped?.icon || 'restaurant-outline') as any;
          const label = mapped?.label || cat;
          return (
            <Pressable
              key={cat}
              onPress={() => setActiveCategory(activeCategory === cat ? null : cat)}
              className={`mr-4 items-center`}
            >
              <View
                className={`h-14 w-14 items-center justify-center rounded-full ${
                  activeCategory === cat ? 'bg-[#f5cb58]' : 'bg-white/20'
                }`}
              >
                <Ionicons
                  name={icon}
                  size={22}
                  color={activeCategory === cat ? '#e95322' : '#fff'}
                />
              </View>
              <Text className={`mt-1 text-xs ${activeCategory === cat ? 'font-bold text-white' : 'text-white/70'}`}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Sort by */}
      <View className="flex-row items-center justify-between px-5 mb-2">
        <Text className="text-sm font-medium text-white/80">Ordenar por</Text>
        <Ionicons name="filter-outline" size={18} color="rgba(255,255,255,0.7)" />
      </View>

      {/* Menu items */}
      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ paddingBottom: cartCount > 0 ? 100 : 30 }}
      >
        {filteredMenu.map((group) => (
          <View key={group.category} className="mb-4">
            <Text className="mb-3 text-lg font-bold text-white">
              {group.category}
            </Text>
            {group.items.map((item) => (
              <MenuItemCard
                key={item.id}
                item={item}
                onAdd={() => handleAdd(item)}
                qty={qtyByItemId[item.id] ?? 0}
              />
            ))}
          </View>
        ))}
      </ScrollView>

      {/* Floating cart button */}
      {cartCount > 0 && (
        <Pressable
          onPress={() => router.push('/(tabs)/cart')}
          className="absolute bottom-6 left-5 right-5 flex-row items-center justify-between rounded-full bg-[#f5cb58] px-6 py-4"
          style={{ elevation: 8, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } }}
        >
          <View className="flex-row items-center gap-2">
            <Ionicons name="cart" size={22} color="#391713" />
            <Text className="text-base font-bold text-[#391713]">
              {cartCount} item{cartCount > 1 ? 's' : ''}
            </Text>
          </View>
          <Text className="text-base font-bold text-[#391713]">
            Ver carrito →
          </Text>
        </Pressable>
      )}
    </View>
  );
}
