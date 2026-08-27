"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faIceCream,
  faMartiniGlass,
  faStar,
  faUtensils,
} from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { supabase } from "@/lib/supabase";
import type { Category } from "@/types/database";

type CategoryWithCount = Category & { dish_count: number };

const CATEGORY_ICONS: Record<string, IconDefinition> = {
  "thai-classics": faUtensils,
  "exclusive-specials": faStar,
  "dessert-delights": faIceCream,
  "drinks-beverages": faMartiniGlass,
};

export default function MenuPage() {
  const [categories, setCategories] = useState<CategoryWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadCategories() {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from("categories")
        .select("*, dishes(count)")
        .eq("dishes.is_active", true)
        .order("sort_order", { ascending: true });

      if (cancelled) return;

      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }

      const withCounts: CategoryWithCount[] = (data ?? []).map((cat) => ({
        ...cat,
        dish_count: cat.dishes?.[0]?.count ?? 0,
      }));

      setCategories(withCounts);
      setLoading(false);
    }

    loadCategories();

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <p className="text-gray-500">Loading menu...</p>;

  if (error)
    return (
      <p className="rounded-lg bg-red-50 p-4 text-red-700">
        Couldn&apos;t load the menu: {error}
      </p>
    );

  return (
    <>
      <h2 className="mb-4 text-2xl font-bold">Menu</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {categories.map((cat) => {
          const icon = CATEGORY_ICONS[cat.slug] ?? faUtensils;

          return (
            <Link
              key={cat.slug}
              href={`/menu/${cat.slug}`}
              className="group flex items-center gap-4 rounded-lg border border-sky-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:bg-gray-50 hover:shadow-md"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-100 text-lg text-violet-700">
                <FontAwesomeIcon icon={icon} className="text-xl" />
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold text-gray-800">{cat.name}</h3>
                <p className="text-sm text-gray-500">{cat.dish_count} items</p>
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}