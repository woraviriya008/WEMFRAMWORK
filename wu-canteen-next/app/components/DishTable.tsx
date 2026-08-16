"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useStaffProfile } from "@/lib/useStaffProfile";
import DishDetailModal from "@/components/DishDetailModal";

export type DishRow = {
  id: string;
  name: string;
  price: number;
  categories: { name: string } | null;
  image_url: string | null;
  spice_level: number | null;
  sugar_level: number | null;
  calories?: number | null;
  chefs?: { name: string } | null;
  dish_ingredients?: { ingredient: string }[];
  dish_allergens?: { allergen: string }[];
};

export default function DishTable({ refreshKey }: { refreshKey?: number }) {
  const { isAdmin } = useStaffProfile();
  const [dishes, setDishes] = useState<DishRow[]>([]);
  const [selectedDish, setSelectedDish] = useState<DishRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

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

        // --- แก้ไข: ตรวจสอบและดึง Array ออกมาให้ถูกต้องก่อนเซ็ตลง State ---
        let items: DishRow[] = [];
        if (Array.isArray(data)) {
          items = data; // กรณี API ส่ง Array กลับมาตรงๆ
        } else if (data && Array.isArray(data.data)) {
          items = data.data; // กรณี API ห่อมาใน { data: [...] }
        } else if (data && Array.isArray(data.dishes)) {
          items = data.dishes; // กรณี API ห่อมาใน { dishes: [...] }
        } else {
          console.error("API response is not an array:", data);
        }

        setDishes(items);
        setLoading(false);
      } catch (err) {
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
  }, [refreshKey]);

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete "${name}"? This can't be undone.`)) return;
    
    setDeletingId(id);
    const res = await fetch(`/api/dishes/${id}`, { method: "DELETE" });
    const data = await res.json();
    
    if (!res.ok) {
      setError(data.error ?? "Something went wrong.");
      setDeletingId(null);
      return;
    }
    
    setDishes((prev) => prev.filter((d) => d.id !== id));
    setDeletingId(null);
  }

  if (loading) return <p className="text-gray-500">Loading dishes...</p>;
  if (error) return <p className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>;

  return (
    <>
      <table className="w-full overflow-hidden rounded-lg bg-white shadow">
        <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
          <tr>
            <th className="px-4 py-3" />
            <th className="px-4 py-3">Dish</th>
            <th className="px-4 py-3">Category</th>
            <th className="px-4 py-3">Price</th>
            <th className="px-4 py-3">Spice / Sugar</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody>
          {/* แก้ไข: เช็คซ้ำอีกรอบว่า dishes เป็น Array แน่ๆ ก่อนจะสั่ง map */}
          {Array.isArray(dishes) && dishes.map((dish) => (
            <tr
              key={dish.id}
              onClick={() => setSelectedDish(dish)}
              className="cursor-pointer border-t border-gray-100 transition-colors hover:bg-gray-50"
            >
              <td className="px-4 py-3">
                {dish.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={dish.image_url} alt={dish.name} className="h-10 w-10 rounded object-cover" />
                ) : (
                  <div className="h-10 w-10 rounded bg-gray-100" />
                )}
              </td>
              <td className="px-4 py-3 font-medium text-gray-900">{dish.name}</td>
              <td className="px-4 py-3 text-gray-500">{dish.categories?.name}</td>
              <td className="px-4 py-3">฿{dish.price}</td>
              <td className="px-4 py-3 text-gray-500">
                {!!dish.spice_level && "🌶️".repeat(dish.spice_level)}
                {!!dish.sugar_level && "🍬".repeat(dish.sugar_level)}
                {!dish.spice_level && !dish.sugar_level && "—"}
              </td>
              <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                {isAdmin ? (
                  <>
                    <Link href={`/admin/${dish.id}/edit`} className="mr-4 text-sm text-purple-600 hover:text-purple-700">
                      Edit
                    </Link>
                    <button
                      onClick={() => handleDelete(dish.id, dish.name)}
                      disabled={deletingId === dish.id}
                      className="text-sm text-red-600 hover:text-red-700 disabled:opacity-50"
                    >
                      {deletingId === dish.id ? "Deleting..." : "Delete"}
                    </button>
                  </>
                ) : (
                  <span className="text-xs text-gray-400">Admin only</span>
                )}
              </td>
            </tr>
          ))}
          {/* แจ้งเตือนผู้ใช้หากไม่มีข้อมูล */}
          {(!dishes || dishes.length === 0) && (
            <tr>
              <td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-500">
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
    </>
  );
}