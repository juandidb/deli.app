/* Admin — Restaurant Management */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Image,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useUser } from '../../src/context/UserContext';
import {
  getMyRestaurants,
  getAllRestaurantsForAdmin,
  upsertRestaurant,
  deleteRestaurant,
  upsertMenuItem,
  deleteMenuItem,
  uploadCoverImage,
  uploadMenuItemImage,
} from '../../src/services/adminApi';
import type { Restaurant, MenuItem, MenuExtra } from '../../src/types/domain';

function newId(prefix: string) {
  return `${prefix}${Math.random().toString(16).slice(2, 10)}`;
}

export default function AdminRestaurantsScreen() {
  const { user } = useUser();
  const isAdmin = user?.role === 'admin';

  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const selected = useMemo(
    () => restaurants.find((r) => r.id === selectedId) ?? null,
    [restaurants, selectedId]
  );

  const fetchRestaurants = useCallback(async () => {
    try {
      const data = isAdmin ? await getAllRestaurantsForAdmin() : await getMyRestaurants();
      setRestaurants(data);
      if (data.length > 0 && !data.find((r) => r.id === selectedId)) {
        setSelectedId(data[0].id);
      }
    } catch (e: any) {
      setNotice(`Error: ${e.message ?? e}`);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAdmin, selectedId]);

  useEffect(() => {
    fetchRestaurants();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchRestaurants();
  }, [fetchRestaurants]);

  /* ---- Restaurant CRUD ---- */

  function updateRestaurant(patch: Partial<Restaurant>) {
    if (!selected) return;
    setRestaurants((prev) =>
      prev.map((r) => (r.id === selected.id ? { ...r, ...patch } : r))
    );
  }

  function updateMenuItem(itemId: string, patch: Partial<MenuItem>) {
    if (!selected) return;
    setRestaurants((prev) =>
      prev.map((r) => {
        if (r.id !== selected.id) return r;
        return { ...r, menu: r.menu.map((m) => (m.id === itemId ? { ...m, ...patch } : m)) };
      })
    );
  }

  function addRestaurant() {
    if (!isAdmin && restaurants.length >= 1) {
      setNotice('Solo podés tener un restaurante por cuenta.');
      return;
    }
    const id = newId('rest');
    const draft: Restaurant = {
      id,
      name: '',
      categories: [],
      phone: '+549',
      address: '',
      hours: '',
      image: '',
      menu: [],
    };
    setRestaurants((prev) => [draft, ...prev]);
    setSelectedId(id);
    setNotice('Restaurante creado. Editá los datos y guardá.');
  }

  function handleDeleteRestaurant() {
    if (!selected) return;
    Alert.alert('Eliminar restaurante', `¿Eliminar "${selected.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await deleteRestaurant(selected.id);
            await fetchRestaurants();
            setNotice('Restaurante eliminado.');
          } catch (e: any) {
            setNotice(`Error: ${e.message}`);
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  }

  function addMenuItem() {
    if (!selected) return;
    const item: MenuItem = {
      id: newId('item'),
      name: '',
      price: 0,
      description: '',
      available: true,
      category: '',
      image: '',
      extras: [],
    };
    setRestaurants((prev) =>
      prev.map((r) => (r.id === selected.id ? { ...r, menu: [item, ...r.menu] } : r))
    );
    setNotice('Plato agregado. Editalo y guardá.');
  }

  function handleDeleteMenuItem(itemId: string) {
    Alert.alert('Eliminar plato', '¿Estás seguro?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await deleteMenuItem(itemId);
            await fetchRestaurants();
            setNotice('Plato eliminado.');
          } catch (e: any) {
            setNotice(`Error: ${e.message}`);
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  }

  function addExtraToItem(itemId: string) {
    if (!selected) return;
    const extra: MenuExtra = { id: newId('extra'), name: '', price: 0 };
    setRestaurants((prev) =>
      prev.map((r) => {
        if (r.id !== selected.id) return r;
        return {
          ...r,
          menu: r.menu.map((m) =>
            m.id === itemId ? { ...m, extras: [...(m.extras ?? []), extra] } : m
          ),
        };
      })
    );
  }

  function updateExtra(itemId: string, extraId: string, patch: Partial<MenuExtra>) {
    if (!selected) return;
    setRestaurants((prev) =>
      prev.map((r) => {
        if (r.id !== selected.id) return r;
        return {
          ...r,
          menu: r.menu.map((m) => {
            if (m.id !== itemId) return m;
            return {
              ...m,
              extras: (m.extras ?? []).map((ex) =>
                ex.id === extraId ? { ...ex, ...patch } : ex
              ),
            };
          }),
        };
      })
    );
  }

  function removeExtra(itemId: string, extraId: string) {
    if (!selected) return;
    setRestaurants((prev) =>
      prev.map((r) => {
        if (r.id !== selected.id) return r;
        return {
          ...r,
          menu: r.menu.map((m) => {
            if (m.id !== itemId) return m;
            return {
              ...m,
              extras: (m.extras ?? []).filter((ex) => ex.id !== extraId),
            };
          }),
        };
      })
    );
  }

  /* ---- Image upload ---- */

  async function pickAndUploadCoverImage() {
    if (!selected) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (result.canceled) return;
    const uri = result.assets[0].uri;
    setBusy(true);
    try {
      const publicUrl = await uploadCoverImage(selected.id, uri);
      updateRestaurant({ image: publicUrl });
      setNotice('Portada actualizada.');
    } catch (e: any) {
      setNotice(`Error al subir: ${e.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function pickAndUploadMenuImage(itemId: string) {
    if (!selected) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (result.canceled) return;
    const uri = result.assets[0].uri;
    setBusy(true);
    try {
      const publicUrl = await uploadMenuItemImage(selected.id, itemId, uri);
      updateMenuItem(itemId, { image: publicUrl });
      setNotice('Imagen del plato actualizada.');
    } catch (e: any) {
      setNotice(`Error al subir: ${e.message}`);
    } finally {
      setBusy(false);
    }
  }

  /* ---- Save ---- */

  async function save() {
    setBusy(true);
    setNotice(null);
    try {
      for (const r of restaurants) {
        if (!r.name.trim()) throw new Error('Completá el nombre del restaurante.');
        await upsertRestaurant(r);
        for (const item of r.menu) {
          if (!item.name.trim()) throw new Error('Completá el nombre de cada plato.');
          await upsertMenuItem(r.id, item);
        }
      }
      await fetchRestaurants();
      setNotice('Cambios guardados.');
    } catch (e: any) {
      setNotice(`Error: ${e.message}`);
    } finally {
      setBusy(false);
    }
  }

  /* ---- Render ---- */

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#0f1419]">
        <ActivityIndicator size="large" color="#10b981" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-[#0f1419]">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#10b981" />}
      >
        {/* Header */}
        <View className="px-5 pt-14 pb-4">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-2xl font-bold text-white">Panel Admin</Text>
              <Text className="text-sm text-white/50 mt-1">Gestioná tu restaurante</Text>
            </View>
            <Pressable
              onPress={() => router.push('/(tabs)')}
              className="rounded-full bg-white/10 px-4 py-2"
            >
              <Text className="text-sm font-medium text-white/80">Volver</Text>
            </Pressable>
          </View>

          {/* User info */}
          <View className="mt-4 flex-row items-center gap-3 rounded-2xl bg-white/5 border border-white/10 p-4">
            <View className="h-10 w-10 items-center justify-center rounded-full bg-emerald-500/20">
              <Ionicons name="person" size={20} color="#10b981" />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-medium text-white">{user?.email}</Text>
              <View className="mt-1 self-start rounded-full bg-emerald-500/20 border border-emerald-500/40 px-2 py-0.5">
                <Text className="text-xs font-bold text-emerald-400 uppercase">{user?.role}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Notice */}
        {notice && (
          <View className="mx-5 mb-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3">
            <Text className="text-sm text-emerald-400">{notice}</Text>
          </View>
        )}

        {/* Actions */}
        <View className="flex-row gap-3 px-5 mb-4">
          <Pressable
            onPress={save}
            disabled={busy}
            className="flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 px-4"
            style={{ opacity: busy ? 0.5 : 1 }}
          >
            <Ionicons name="save-outline" size={18} color="white" />
            <Text className="font-bold text-white">
              {busy ? 'Guardando…' : 'Guardar'}
            </Text>
          </Pressable>
          <Pressable
            onPress={addRestaurant}
            disabled={busy}
            className="flex-row items-center gap-2 rounded-xl bg-white/10 border border-white/20 py-3 px-4"
          >
            <Ionicons name="add" size={18} color="white" />
            <Text className="font-medium text-white">Nuevo</Text>
          </Pressable>
        </View>

        {/* Restaurant selector */}
        {restaurants.length > 1 && (
          <View className="mx-5 mb-4">
            <Text className="text-xs font-semibold text-white/50 uppercase mb-2">
              Restaurante activo
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {restaurants.map((r) => (
                <Pressable
                  key={r.id}
                  onPress={() => setSelectedId(r.id)}
                  className={`mr-2 rounded-xl px-4 py-2 border ${
                    r.id === selectedId
                      ? 'bg-emerald-500/20 border-emerald-500/50'
                      : 'bg-white/5 border-white/10'
                  }`}
                >
                  <Text
                    className={`text-sm font-medium ${
                      r.id === selectedId ? 'text-emerald-400' : 'text-white/70'
                    }`}
                  >
                    {r.name || 'Sin nombre'}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Selected restaurant form */}
        {selected ? (
          <View className="px-5">
            {/* Restaurant data */}
            <View className="rounded-2xl bg-white/5 border border-white/10 p-5 mb-4">
              <View className="flex-row items-center gap-2 mb-4">
                <Ionicons name="storefront" size={20} color="#10b981" />
                <Text className="text-base font-bold text-white">Datos del restaurante</Text>
              </View>

              <FieldLabel label="Nombre">
                <TextInput
                  className="rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-white"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={selected.name}
                  onChangeText={(v) => updateRestaurant({ name: v })}
                  placeholder="Ej: La Parrilla de Don José"
                />
              </FieldLabel>

              <FieldLabel label="Teléfono (WhatsApp)">
                <View className="flex-row rounded-xl border border-white/15 overflow-hidden">
                  <View className="bg-white/10 px-3 items-center justify-center">
                    <Text className="text-sm font-bold text-white">+549</Text>
                  </View>
                  <TextInput
                    className="flex-1 bg-white/5 px-4 py-3 text-white"
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    value={selected.phone.startsWith('+549') ? selected.phone.slice(4) : selected.phone}
                    onChangeText={(v) => updateRestaurant({ phone: `+549${v}` })}
                    placeholder="11 2345-6789"
                    keyboardType="phone-pad"
                  />
                </View>
              </FieldLabel>

              <FieldLabel label="Dirección">
                <TextInput
                  className="rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-white"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={selected.address}
                  onChangeText={(v) => updateRestaurant({ address: v })}
                  placeholder="Av. San Martín 1234"
                />
              </FieldLabel>

              <FieldLabel label="Horarios de atención">
                <TextInput
                  className="rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-white"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={selected.hours}
                  onChangeText={(v) => updateRestaurant({ hours: v })}
                  placeholder="09:00-18:00"
                />
              </FieldLabel>

              <View className="flex-row gap-3">
                <View className="flex-1">
                  <FieldLabel label="Costo envío ($)">
                    <TextInput
                      className="rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-white"
                      placeholderTextColor="rgba(255,255,255,0.3)"
                      value={selected.deliveryCost?.toString() ?? ''}
                      onChangeText={(v) => updateRestaurant({ deliveryCost: Number(v) || 0 })}
                      keyboardType="numeric"
                      placeholder="500"
                    />
                  </FieldLabel>
                </View>
                <View className="flex-1">
                  <FieldLabel label="Tiempo entrega">
                    <TextInput
                      className="rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-white"
                      placeholderTextColor="rgba(255,255,255,0.3)"
                      value={selected.estimatedTime ?? ''}
                      onChangeText={(v) => updateRestaurant({ estimatedTime: v })}
                      placeholder="30-45"
                    />
                  </FieldLabel>
                </View>
              </View>

              <FieldLabel label="Categorías (separadas por coma)">
                <TextInput
                  className="rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-white"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={selected.categories.join(', ')}
                  onChangeText={(v) =>
                    updateRestaurant({
                      categories: v
                        .split(',')
                        .map((c) => c.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="Pizzas, Hamburguesas"
                />
              </FieldLabel>

              {/* Only takeaway toggle */}
              <Pressable
                onPress={() => updateRestaurant({ onlyTakeaway: !selected.onlyTakeaway })}
                className="flex-row items-center gap-3 rounded-xl bg-white/5 border border-white/10 p-4 mt-3"
              >
                <View
                  className={`h-6 w-6 rounded-md items-center justify-center ${
                    selected.onlyTakeaway ? 'bg-emerald-500' : 'bg-white/10 border border-white/20'
                  }`}
                >
                  {selected.onlyTakeaway && <Ionicons name="checkmark" size={16} color="white" />}
                </View>
                <Text className="text-sm text-white">Solo retiro (sin delivery)</Text>
              </Pressable>

              {/* Cover image */}
              <View className="mt-4">
                <Text className="text-xs font-semibold text-white/50 uppercase mb-2">Imagen de portada</Text>
                {selected.image ? (
                  <Image
                    source={{ uri: selected.image }}
                    className="h-32 w-full rounded-xl"
                    resizeMode="cover"
                  />
                ) : (
                  <View className="h-32 w-full rounded-xl bg-white/5 border border-dashed border-white/20 items-center justify-center">
                    <Ionicons name="image-outline" size={32} color="rgba(255,255,255,0.3)" />
                  </View>
                )}
                <View className="flex-row gap-2 mt-2">
                  <Pressable
                    onPress={pickAndUploadCoverImage}
                    className="rounded-xl bg-emerald-500/20 border border-emerald-500/40 px-4 py-2"
                  >
                    <Text className="text-sm font-medium text-emerald-400">Subir imagen</Text>
                  </Pressable>
                  {selected.image ? (
                    <Pressable
                      onPress={() => updateRestaurant({ image: '' })}
                      className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-2"
                    >
                      <Text className="text-sm font-medium text-rose-400">Eliminar</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>

              {/* Delete restaurant */}
              <Pressable
                onPress={handleDeleteRestaurant}
                className="mt-4 flex-row items-center justify-center gap-2 rounded-xl bg-rose-500/10 border border-rose-500/30 py-3"
              >
                <Ionicons name="trash-outline" size={16} color="#f87171" />
                <Text className="text-sm font-medium text-rose-400">Eliminar restaurante</Text>
              </Pressable>
            </View>

            {/* Menu section */}
            <View className="rounded-2xl bg-white/5 border border-white/10 p-5 mb-4">
              <View className="flex-row items-center justify-between mb-4">
                <View className="flex-row items-center gap-2">
                  <Ionicons name="restaurant" size={20} color="#10b981" />
                  <Text className="text-base font-bold text-white">Menú</Text>
                  <Text className="text-sm text-white/40">({selected.menu.length})</Text>
                </View>
                <Pressable
                  onPress={addMenuItem}
                  className="flex-row items-center gap-1 rounded-xl bg-emerald-500 px-4 py-2"
                >
                  <Ionicons name="add" size={16} color="white" />
                  <Text className="text-sm font-bold text-white">Plato</Text>
                </Pressable>
              </View>

              {selected.menu.length === 0 ? (
                <View className="items-center py-6">
                  <Ionicons name="clipboard-outline" size={40} color="rgba(255,255,255,0.2)" />
                  <Text className="mt-2 text-sm text-white/40">Sin platos todavía</Text>
                </View>
              ) : (
                selected.menu.map((m) => (
                  <MenuItemCard
                    key={m.id}
                    item={m}
                    onUpdate={(patch) => updateMenuItem(m.id, patch)}
                    onDelete={() => handleDeleteMenuItem(m.id)}
                    onUploadImage={() => pickAndUploadMenuImage(m.id)}
                    onAddExtra={() => addExtraToItem(m.id)}
                    onUpdateExtra={(exId, p) => updateExtra(m.id, exId, p)}
                    onRemoveExtra={(exId) => removeExtra(m.id, exId)}
                  />
                ))
              )}
            </View>
          </View>
        ) : (
          <View className="mx-5 items-center py-12 rounded-2xl bg-white/5 border border-white/10">
            <Ionicons name="storefront-outline" size={48} color="rgba(255,255,255,0.2)" />
            <Text className="mt-3 text-base font-bold text-white">Sin restaurante</Text>
            <Text className="mt-1 text-sm text-white/40">Creá uno nuevo para empezar.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

/* ---- Field label helper ---- */

function FieldLabel({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View className="mb-3">
      <Text className="text-xs font-semibold text-white/50 uppercase mb-1.5">{label}</Text>
      {children}
    </View>
  );
}

/* ---- Menu item card ---- */

function MenuItemCard({
  item,
  onUpdate,
  onDelete,
  onUploadImage,
  onAddExtra,
  onUpdateExtra,
  onRemoveExtra,
}: {
  item: MenuItem;
  onUpdate: (patch: Partial<MenuItem>) => void;
  onDelete: () => void;
  onUploadImage: () => void;
  onAddExtra: () => void;
  onUpdateExtra: (extraId: string, patch: Partial<MenuExtra>) => void;
  onRemoveExtra: (extraId: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <View className="mb-3 rounded-xl bg-white/5 border border-white/10 overflow-hidden">
      {/* Header */}
      <Pressable
        onPress={() => setExpanded(!expanded)}
        className="flex-row items-center p-4 gap-3"
      >
        {item.image ? (
          <Image source={{ uri: item.image }} className="h-12 w-12 rounded-lg" resizeMode="cover" />
        ) : (
          <View className="h-12 w-12 rounded-lg bg-white/10 items-center justify-center">
            <Ionicons name="image-outline" size={20} color="rgba(255,255,255,0.3)" />
          </View>
        )}
        <View className="flex-1">
          <Text className="text-sm font-bold text-white" numberOfLines={1}>
            {item.name || 'Sin nombre'}
          </Text>
          <Text className="text-xs text-emerald-400 font-bold">${item.price}</Text>
        </View>
        <View className="flex-row items-center gap-2">
          <View
            className={`h-2 w-2 rounded-full ${
              item.available ? 'bg-emerald-400' : 'bg-rose-400'
            }`}
          />
          <Ionicons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={18}
            color="rgba(255,255,255,0.4)"
          />
        </View>
      </Pressable>

      {/* Expanded form */}
      {expanded && (
        <View className="px-4 pb-4 border-t border-white/5">
          <FieldLabel label="Nombre del plato">
            <TextInput
              className="rounded-xl bg-white/5 border border-white/15 px-4 py-2.5 text-white text-sm"
              placeholderTextColor="rgba(255,255,255,0.3)"
              value={item.name}
              onChangeText={(v) => onUpdate({ name: v })}
              placeholder="Ej: Pizza Napolitana"
            />
          </FieldLabel>

          <View className="flex-row gap-3">
            <View className="flex-1">
              <FieldLabel label="Precio ($)">
                <TextInput
                  className="rounded-xl bg-white/5 border border-white/15 px-4 py-2.5 text-white text-sm"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={item.price.toString()}
                  onChangeText={(v) => onUpdate({ price: Number(v) || 0 })}
                  keyboardType="numeric"
                />
              </FieldLabel>
            </View>
            <View className="flex-1">
              <FieldLabel label="Categoría">
                <TextInput
                  className="rounded-xl bg-white/5 border border-white/15 px-4 py-2.5 text-white text-sm"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={item.category}
                  onChangeText={(v) => onUpdate({ category: v })}
                  placeholder="Pizzas"
                />
              </FieldLabel>
            </View>
          </View>

          <FieldLabel label="Descripción">
            <TextInput
              className="rounded-xl bg-white/5 border border-white/15 px-4 py-2.5 text-white text-sm"
              placeholderTextColor="rgba(255,255,255,0.3)"
              value={item.description}
              onChangeText={(v) => onUpdate({ description: v })}
              placeholder="Ingredientes o detalle…"
              multiline
            />
          </FieldLabel>

          {/* Extras */}
          <View className="mb-3">
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-xs font-semibold text-white/50 uppercase">Extras opcionales</Text>
              <Pressable onPress={onAddExtra} className="rounded-lg bg-white/10 px-3 py-1">
                <Text className="text-xs text-white/70">+ Extra</Text>
              </Pressable>
            </View>
            {(item.extras ?? []).map((ex) => (
              <View key={ex.id} className="flex-row items-center gap-2 mb-2">
                <TextInput
                  className="flex-1 rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-white text-xs"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={ex.name}
                  onChangeText={(v) => onUpdateExtra(ex.id, { name: v })}
                  placeholder="Nombre"
                />
                <TextInput
                  className="w-20 rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-white text-xs"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={ex.price.toString()}
                  onChangeText={(v) => onUpdateExtra(ex.id, { price: Number(v) || 0 })}
                  keyboardType="numeric"
                  placeholder="$"
                />
                <Pressable onPress={() => onRemoveExtra(ex.id)} className="p-1">
                  <Ionicons name="close-circle" size={20} color="#f87171" />
                </Pressable>
              </View>
            ))}
          </View>

          {/* Available toggle */}
          <Pressable
            onPress={() => onUpdate({ available: !item.available })}
            className="flex-row items-center gap-3 mb-3"
          >
            <View
              className={`h-5 w-5 rounded items-center justify-center ${
                item.available ? 'bg-emerald-500' : 'bg-white/10 border border-white/20'
              }`}
            >
              {item.available && <Ionicons name="checkmark" size={14} color="white" />}
            </View>
            <Text className="text-sm text-white/80">Disponible</Text>
          </Pressable>

          {/* Image & delete actions */}
          <View className="flex-row gap-2">
            <Pressable
              onPress={onUploadImage}
              className="flex-1 flex-row items-center justify-center gap-1 rounded-xl bg-white/10 border border-white/15 py-2.5"
            >
              <Ionicons name="camera-outline" size={16} color="rgba(255,255,255,0.7)" />
              <Text className="text-xs text-white/70">Imagen</Text>
            </Pressable>
            <Pressable
              onPress={onDelete}
              className="flex-1 flex-row items-center justify-center gap-1 rounded-xl bg-rose-500/10 border border-rose-500/30 py-2.5"
            >
              <Ionicons name="trash-outline" size={16} color="#f87171" />
              <Text className="text-xs text-rose-400">Eliminar</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}
