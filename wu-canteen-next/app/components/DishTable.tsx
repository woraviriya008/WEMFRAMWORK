"use client";

import { useEffect, useState } from "react";
import { useStaffProfile } from "@/lib/useStaffProfile";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faUserLock,
  faPenToSquare,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import DishDetailModal from "@/components/DishDetailModal";
import DishDialog from "@/components/DishDialog";
import DeleteConfirmDialog from "@/components/DeleteConfirmDialog";

export type DishRow = {
  id: string;
  name: string;
  price: number;
  categories: { name: string } | null;
  image_url: string | null;
  spice_level: number | null;
  sugar_level: number | null;
  dish_ingredients?: { ingredient: string }[] | null;
  dish_allergens?: { allergen: string }[] | null;
  chefs?: { name: string } | null;
  calories?: number | null;
  is_active: boolean;
};

export default function DishTable({ refreshKey }: { refreshKey?: number }) {
  const { isAdmin } = useStaffProfile();
  const [dishes, setDishes] = useState<DishRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDish, setSelectedDish] = useState<DishRow | null>(null);
  const [editingDishId, setEditingDishId] = useState<string | null>(null);
  const [removingDish, setRemovingDish] = useState<DishRow | null>(null);
  const [reactivatingId, setReactivatingId] = useState<string | null>(null);
  const [internalRefresh, setInternalRefresh] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadDishes() {
      setLoading(true);
      try {
        const res = await fetch("/api/dishes");
        const data = await res.json();

        if (cancelled) return;

        if (!res.ok) {
          setError(data.error ?? "Something went wrong.");
          setLoading(false);
          return;
        }

        let items: DishRow[] = [];
        if (Array.isArray(data)) {
          items = data;
        } else if (data && Array.isArray(data.dishes)) {
          items = data.dishes;
        } else if (data && Array.isArray(data.data)) {
          items = data.data;
        }

        setDishes(items);
        setLoading(false);
      } catch {
        if (!cancelled) {
          setError("Failed to fetch dishes.");
          setLoading(false);
        }
      }
    }

    loadDishes();

    return () => {
      cancelled = true;
    };
  }, [refreshKey, internalRefresh]);

  async function handleConfirmRemove() {
    if (!removingDish) return;
    try {
      const res = await fetch(`/api/dishes/${removingDish.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        setRemovingDish(null);
        return;
      }
      setRemovingDish(null);
      setInternalRefresh((k) => k + 1);
    } catch {
      setError("Failed to remove dish.");
      setRemovingDish(null);
    }
  }

  async function handleReactivate(dish: DishRow) {
    setReactivatingId(dish.id);
    try {
      const res = await fetch(`/api/dishes/${dish.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        setReactivatingId(null);
        return;
      }
      setReactivatingId(null);
      setInternalRefresh((k) => k + 1);
    } catch {
      setError("Failed to reactivate dish.");
      setReactivatingId(null);
    }
  }

  if (loading) return <p className="text-gray-500">Loading dishes...</p>;
  if (error)
    return <p className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>;

  return (
    <>
      <table className="w-full overflow-hidden rounded-lg bg-white shadow sm:rounded-lg">
        <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
          <tr>
            <th className="px-4 py-3" />
            <th className="px-4 py-3">Dish</th>
            <th className="px-4 py-3">Category</th>
            <th className="px-4 py-3">Price</th>
            <th className="px-4 py-3">Spice / Sugar</th>
            <th className="px-4 py-3 text-center">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
          {dishes.map((dish) => (
            <tr
              key={dish.id}
              onClick={() => setSelectedDish(dish)}
              className={`cursor-pointer border-t border-gray-100 hover:bg-gray-50 ${
                !dish.is_active ? "opacity-50" : ""
              }`}
            >
              <td className="px-4 py-3">
                {dish.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={dish.image_url}
                    alt={dish.name}
                    className="h-10 w-10 rounded object-cover"
                  />
                ) : (
                  <div className="h-10 w-10 rounded bg-gray-100" />
                )}
              </td>
              <td className="px-4 py-3 font-medium text-gray-900">
                {dish.name}
                {!dish.is_active && (
                  <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500">
                    Inactive
                  </span>
                )}
              </td>
              <td className="px-4 py-3 text-gray-500">
                {dish.categories?.name}
              </td>
              <td className="px-4 py-3">฿{dish.price}</td>
              <td className="px-4 py-3 text-gray-500">
                {!!dish.spice_level && "🌶️".repeat(dish.spice_level)}
                {!!dish.sugar_level && "🍬".repeat(dish.sugar_level)}
                {!dish.spice_level && !dish.sugar_level && "—"}
              </td>
              <td
                className="px-4 py-3 text-center"
                onClick={(e) => e.stopPropagation()}
              >
                {isAdmin ? (
                  <>
                    <button
                      onClick={() => setEditingDishId(dish.id)}
                      title="Edit"
                      className="mr-4 text-purple-600 hover:text-purple-700"
                    >
                      <FontAwesomeIcon icon={faPenToSquare} />
                    </button>
                    {dish.is_active ? (
                      <button
                        onClick={() => setRemovingDish(dish)}
                        title="Remove"
                        className="text-red-600 hover:text-red-700"
                      >
                        <FontAwesomeIcon icon={faTrash} />
                      </button>
                    ) : (
                      <button
                        onClick={() => handleReactivate(dish)}
                        disabled={reactivatingId === dish.id}
                        className="text-sm text-green-600 hover:text-green-700 disabled:opacity-50"
                      >
                        {reactivatingId === dish.id
                          ? "Restoring..."
                          : "Reactivate"}
                      </button>
                    )}
                  </>
                ) : (
                  <span className="text-xs text-gray-400">
                    <FontAwesomeIcon icon={faUserLock} />
                  </span>
                )}
              </td>
            </tr>
          ))}
          {dishes.length === 0 && (
            <tr>
              <td
                colSpan={6}
                className="px-4 py-8 text-center text-sm text-gray-500"
              >
                No dishes found.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {selectedDish && (
        <DishDetailModal
          dish={selectedDish}
          onClose={() => setSelectedDish(null)}
        />
      )}

      {editingDishId && (
        <DishDialog
          dishId={editingDishId}
          onClose={() => setEditingDishId(null)}
          onSaved={() => setInternalRefresh((k) => k + 1)}
        />
      )}

      {removingDish && (
        <DeleteConfirmDialog
          dishName={removingDish.name}
          onClose={() => setRemovingDish(null)}
          onConfirm={handleConfirmRemove}
        />
      )}
    </>
  );
}
