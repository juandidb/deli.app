/* Home — Lista de restaurantes */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  Image,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '../../src/context/UserContext';
import { getRestaurants } from '../../src/services/api';
import type { Restaurant } from '../../src/types/domain';

const CATEGORIES = [
  { value: 'Snacks', label: 'Snacks', icon: 'fast-food-outline' as const },
  { value: 'Meal', label: 'Comidas', icon: 'restaurant-outline' as const },
  { value: 'Vegan', label: 'Vegano', icon: 'leaf-outline' as const },
  { value: 'Dessert', label: 'Postres', icon: 'ice-cream-outline' as const },
  { value: 'Drinks', label: 'Bebidas', icon: 'cafe-outline' as const },
];

export const CATEGORY_MAP: Record<string, { label: string; icon: string }> = {
  // English keys (legacy)
  Snacks: { label: 'Snacks', icon: 'fast-food-outline' },
  Meal: { label: 'Comidas', icon: 'restaurant-outline' },
  Vegan: { label: 'Vegano', icon: 'leaf-outline' },
  Dessert: { label: 'Postres', icon: 'ice-cream-outline' },
  Drinks: { label: 'Bebidas', icon: 'cafe-outline' },
  // Spanish keys (from DB)
  Pizzas: { label: 'Pizzas', icon: 'pizza-outline' },
  Hamburguesas: { label: 'Hamburguesas', icon: 'fast-food-outline' },
  Sandwiches: { label: 'Sandwiches', icon: 'fast-food-outline' },
  Empanadas: { label: 'Empanadas', icon: 'flame-outline' },
  Postres: { label: 'Postres', icon: 'ice-cream-outline' },
  Bebidas: { label: 'Bebidas', icon: 'cafe-outline' },
  Ensaladas: { label: 'Ensaladas', icon: 'leaf-outline' },
  Pastas: { label: 'Pastas', icon: 'restaurant-outline' },
  Milanesas: { label: 'Milanesas', icon: 'restaurant-outline' },
  Lomos: { label: 'Lomos', icon: 'restaurant-outline' },
  Combos: { label: 'Combos', icon: 'basket-outline' },
  Otros: { label: 'Otros', icon: 'ellipsis-horizontal-outline' },
};

function RestaurantCard({ restaurant }: { restaurant: Restaurant }) {
  return (
    <Pressable
      onPress={() => router.push(`/restaurant/${restaurant.id}`)}
      className="mr-4 w-40 overflow-hidden rounded-2xl bg-white"
      style={{ elevation: 2, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } }}
    >
      <Image
        source={{ uri: restaurant.image }}
        className="h-28 w-full"
        resizeMode="cover"
      />
      <View className="p-3">
        <Text className="text-sm font-bold text-[#391713]" numberOfLines={1}>
          {restaurant.name}
        </Text>
        <View className="mt-1 flex-row items-center gap-1">
          {restaurant.estimatedTime && (
            <>
              <Ionicons name="time-outline" size={12} color="#e95322" />
              <Text className="text-xs text-[#391713]/60">
                {restaurant.estimatedTime}
              </Text>
            </>
          )}
        </View>
        {restaurant.deliveryCost != null && (
          <Text className="mt-0.5 text-sm font-bold text-[#e95322]">
            ${restaurant.deliveryCost}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

function RestaurantListCard({ restaurant }: { restaurant: Restaurant }) {
  return (
    <Pressable
      onPress={() => router.push(`/restaurant/${restaurant.id}`)}
      className="mb-4 flex-row overflow-hidden rounded-2xl bg-white p-3"
      style={{ elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } }}
    >
      <Image
        source={{ uri: restaurant.image }}
        className="h-24 w-24 rounded-xl"
        resizeMode="cover"
      />
      <View className="ml-3 flex-1 justify-center">
        <Text className="text-base font-bold text-[#391713]">{restaurant.name}</Text>
        <View className="mt-1 flex-row flex-wrap gap-1">
          {restaurant.categories.slice(0, 2).map((cat, i) => (
            <View key={i} className="rounded-full bg-[#f3e9b5] px-2 py-0.5">
              <Text className="text-xs text-[#391713]/70">{CATEGORY_MAP[cat]?.label || cat}</Text>
            </View>
          ))}
        </View>
        <View className="mt-1 flex-row items-center gap-3">
          {restaurant.estimatedTime && (
            <View className="flex-row items-center gap-1">
              <Ionicons name="time-outline" size={12} color="#e95322" />
              <Text className="text-xs text-[#391713]/50">
                {restaurant.estimatedTime}
              </Text>
            </View>
          )}
          {restaurant.deliveryCost != null && (
            <Text className="text-sm font-bold text-[#e95322]">
              ${restaurant.deliveryCost}
            </Text>
          )}
        </View>
      </View>
      <View className="items-center justify-center">
        <Ionicons name="heart-outline" size={20} color="#e95322" />
      </View>
    </Pressable>
  );
}

export default function HomeScreen() {
  const { user, loading: userLoading } = useUser();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      const data = await getRestaurants();
      setRestaurants(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (userLoading) return;
    if (!user) {
      setRestaurants([]);
      setLoading(false);
      return;
    }
    fetchData();
  }, [user, userLoading, fetchData]);

  const filtered = useMemo(() => {
    let result = restaurants;
    const q = query.trim().toLowerCase();
    if (q) {
      result = result.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.categories.some((c) => c.toLowerCase().includes(q)) ||
          r.menu.some((m) => m.name.toLowerCase().includes(q))
      );
    }
    if (selectedCategory) {
      result = result.filter((r) =>
        r.categories.some((c) => c.toLowerCase().includes(selectedCategory.toLowerCase()))
      );
    }
    return result;
  }, [query, restaurants, selectedCategory]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData();
  }, [fetchData]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return { title: 'Buenos días', subtitle: '¡A desayunar! Es hora del desayuno' };
    if (hour < 18) return { title: 'Buenas tardes', subtitle: '¿Qué vas a almorzar hoy?' };
    return { title: 'Buenas noches', subtitle: '¿Qué vas a cenar hoy?' };
  };

  if (userLoading || loading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#f5cb58]">
        <ActivityIndicator size="large" color="#e95322" />
        <Text className="mt-3 text-[#391713]/60">Cargando restaurantes…</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View className="flex-1 items-center justify-center bg-[#f5cb58] px-6">
        <Image
          source={require('../../assets/deliLogo.png')}
          className="h-24 w-24"
          resizeMode="contain"
        />
        <Text className="mt-4 text-center text-3xl font-bold text-[#391713]">
          deli.app
        </Text>
        <Text className="mt-2 text-center text-base text-[#391713]/60">
          Iniciá sesión para ver restaurantes cerca tuyo
        </Text>
        <Pressable
          onPress={() => router.push('/login')}
          className="mt-6 rounded-full bg-[#e95322] px-10 py-4"
        >
          <Text className="text-center text-base font-bold text-white">
            Iniciar Sesión
          </Text>
        </Pressable>
        <Pressable
          onPress={() => router.push('/register')}
          className="mt-3 rounded-full border-2 border-[#e95322] px-10 py-3"
        >
          <Text className="text-center text-base font-semibold text-[#e95322]">
            Crear Cuenta
          </Text>
        </Pressable>
      </View>
    );
  }

  const greeting = getGreeting();

  return (
    <View className="flex-1 bg-[#f5cb58]">
      {/* Header */}
      <View className="px-5 pb-3 pt-14">
        {/* Search bar & icons */}
        <View className="flex-row items-center gap-3">
          <View className="flex-1 flex-row items-center rounded-full bg-white/80 px-4 py-2.5">
            <Ionicons name="search" size={18} color="#391713" />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Buscar..."
              placeholderTextColor="rgba(57,23,19,0.4)"
              className="ml-2 flex-1 text-sm text-[#391713]"
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={18} color="rgba(57,23,19,0.4)" />
              </Pressable>
            )}
          </View>
          <Pressable className="h-10 w-10 items-center justify-center rounded-full bg-[#e95322]/10">
            <Ionicons name="notifications-outline" size={20} color="#e95322" />
          </Pressable>
        </View>

        {/* Greeting */}
        <View className="mt-4">
          <Text className="text-2xl font-bold text-[#391713]">
            {greeting.title}
          </Text>
          <Text className="mt-0.5 text-sm text-[#391713]/50">
            {greeting.subtitle}
          </Text>
        </View>
      </View>

      {/* Main content with light background */}
      <ScrollView
        className="flex-1 rounded-t-3xl bg-[#f5f5f5]"
        contentContainerStyle={{ paddingBottom: 90 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#e95322"
          />
        }
      >
        {/* Categories */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 16 }}
        >
          {CATEGORIES.map((cat) => (
            <Pressable
              key={cat.value}
              onPress={() =>
                setSelectedCategory(
                  selectedCategory === cat.value ? null : cat.value
                )
              }
              className={`mr-4 items-center`}
            >
              <View
                className={`h-16 w-16 items-center justify-center rounded-full ${
                  selectedCategory === cat.value
                    ? 'bg-[#e95322]'
                    : 'bg-[#f5cb58]/30'
                }`}
              >
                <Ionicons
                  name={cat.icon}
                  size={24}
                  color={selectedCategory === cat.value ? '#fff' : '#e95322'}
                />
              </View>
              <Text className="mt-1 text-xs font-medium text-[#391713]">
                {cat.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {error ? (
          <View className="mx-5 rounded-2xl bg-red-50 p-4">
            <Text className="text-sm text-red-600">{error}</Text>
            <Pressable
              onPress={() => {
                setLoading(true);
                fetchData();
              }}
              className="mt-2 self-start rounded-lg bg-red-100 px-4 py-2"
            >
              <Text className="text-sm font-semibold text-red-700">
                Reintentar
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Best Seller Section */}
            {filtered.length > 0 && (
              <View className="mt-2">
                <View className="flex-row items-center justify-between px-5">
                  <Text className="text-lg font-bold text-[#391713]">
                    Más pedidos
                  </Text>
                  <Pressable>
                    <Text className="text-sm text-[#e95322]">Ver todo {'>'}</Text>
                  </Pressable>
                </View>
                <FlatList
                  data={filtered.slice(0, 6)}
                  keyExtractor={(item) => item.id}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12 }}
                  renderItem={({ item }) => <RestaurantCard restaurant={item} />}
                />
              </View>
            )}

            {/* Banner */}
            <View className="mx-5 mt-6 overflow-hidden rounded-2xl bg-[#e95322] p-5">
              <Text className="text-sm text-white/80">
                Descubrí lo nuevo
              </Text>
              <Text className="mt-1 text-2xl font-bold text-white">
                30% OFF
              </Text>
              <Text className="mt-0.5 text-xs text-white/70">
                En tu primer pedido
              </Text>
            </View>

            {/* Recommend Section */}
            {filtered.length > 0 && (
              <View className="mt-6 px-5">
                <Text className="mb-3 text-lg font-bold text-[#391713]">
                  Recomendados
                </Text>
                {filtered.map((r) => (
                  <RestaurantListCard key={r.id} restaurant={r} />
                ))}
              </View>
            )}

            {filtered.length === 0 && (
              <View className="flex-1 items-center justify-center px-6 pt-20">
                <Ionicons name="search-outline" size={48} color="rgba(57,23,19,0.2)" />
                <Text className="mt-3 text-center text-base text-[#391713]/40">
                  No encontramos resultados
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}
