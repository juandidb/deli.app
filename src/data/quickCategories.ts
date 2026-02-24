import type { LucideIcon } from 'lucide-react'

import {
  IconPizza,
  IconSandwich,
  IconUtensils,
  IconSalad,
  IconCoffee,
  IconIceCream,
} from '../components/Icons'
import { canonicalCategoryLabel } from '../utils/categories'

export type QuickCategory = {
  icon: LucideIcon
  label: string
  value: string
  color: string
}

function makeQuickCategory(icon: LucideIcon, label: string, color: string): QuickCategory {
  const canonical = canonicalCategoryLabel(label) || label
  return { icon, label, value: canonical, color }
}

export const quickCategories: QuickCategory[] = [
  makeQuickCategory(IconPizza, 'Pizza', 'from-orange-500 to-red-500'),
  makeQuickCategory(IconSandwich, 'Hamburguesas', 'from-amber-500 to-orange-500'),
  makeQuickCategory(IconUtensils, 'Parrilla', 'from-rose-500 to-pink-500'),
  makeQuickCategory(IconSalad, 'Saludable', 'from-emerald-500 to-green-500'),
  makeQuickCategory(IconCoffee, 'Cafetería', 'from-amber-600 to-yellow-600'),
  makeQuickCategory(IconIceCream, 'Postres', 'from-pink-500 to-purple-500'),
]

export const quickCategoryValues: string[] = Array.from(
  new Set(
    quickCategories
      .map((cat) => cat.value.trim())
      .filter((value) => value && value.toLowerCase() !== 'otros'),
  ),
)
