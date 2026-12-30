import { canOpen } from "../../lib/pages";
import { managesOperations } from "../../types";
import { PageHeader } from "../../components/PageHeader";
import React, { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../hooks/useLanguage";
import { storage } from "../../lib/storage";
import { useRealtime } from "../../hooks/useRealtime";
import { LoadingScreen } from "../../components/ui/LoadingScreen";
import { vibrateShort } from "../../lib/haptics";

import type { StoreItem } from "../../types";
import { Link } from "react-router-dom";

export const Store: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const inventory = useRealtime<StoreItem[]>("store_inventory");
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<StoreItem | null>(null);
  const [formItem, setFormItem] = useState({
    item_name: "",
    tag: "Ingredient",
    uom: "kg",
    price: "",
    qty: "",
  });
  const canManage = managesOperations(user?.role);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      saving ||
      !formItem.item_name.trim() ||
      !formItem.uom.trim() ||
      !formItem.price ||
      !formItem.qty
    )
      return;

    setSaving(true);
    vibrateShort();
    try {
      if (editingItem) {
        await storage.update("store_inventory", editingItem.id, {
          version: editingItem.version,
          item_name: formItem.item_name,
          tag: formItem.tag,
          uom: formItem.uom,
          price: parseFloat(formItem.price),
          qty: parseFloat(formItem.qty),
        });
      } else {
        const newItem = {
          id: crypto.randomUUID(),
          item_name: formItem.item_name,
          tag: formItem.tag,
          uom: formItem.uom,
          price: parseFloat(formItem.price),
          qty: parseFloat(formItem.qty),
        };
        await storage.add("store_inventory", newItem);
      }
      setFilter("All");
      setSearchQuery("");
      setIsModalOpen(false);
    } catch (e: any) {
      console.error("Store save failed:", e);
      alert(e.message || t("syncError"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (saving || !window.confirm(t("confirmDeleteItem"))) return;
    setSaving(true);
    try {
      vibrateShort();
      await storage.delete("store_inventory", id, editingItem?.version);
      setIsModalOpen(false);
    } catch (e: any) {
      console.error("Store delete failed:", e);
      alert(e.message || t("syncError"));
    } finally {
      setSaving(false);
    }
  };

  const openAdd = () => {
    setEditingItem(null);
    setFormItem({
      item_name: "",
      tag: "Ingredient",
      uom: "kg",
      price: "",
      qty: "",
    });
    setIsModalOpen(true);
    vibrateShort();
  };

  const openEdit = (item: StoreItem) => {
    setEditingItem(item);
    setFormItem({
      item_name: item.item_name,
      tag: item.tag,
      uom: item.uom ?? "",
      price: String(item.price ?? 0),
      qty: item.qty.toString(),
    });
    setIsModalOpen(true);
    vibrateShort();
  };

  const tags = ["All", "Ingredient", "Packaging", "Equipment", "Production"];

  if (!inventory) return <LoadingScreen />;
  const filtered = inventory.filter((item) => {
    const matchesTag = filter === "All" || item.tag === filter;
    const matchesSearch = item.item_name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    return matchesTag && matchesSearch;
  });

  return (
    <div className="bg-background-light dark:bg-background-dark text-slate-900 dark:text-slate-100 min-h-screen pb-24 font-manrope">
      {/* Top Header */}
      <PageHeader title={t("inventory")}>
        <button className="action" onClick={openAdd}>
          <span className="material-symbols-outlined" aria-hidden>
            add
          </span>
          {t("addItem")}
        </button>
      </PageHeader>

      <main className="w-full max-w-7xl mx-auto px-4 md:px-8 space-y-8">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <strong>
            {t("totalValue")} · {t("etb")}{" "}
            {inventory
              .reduce((sum, i) => sum + i.qty * i.price, 0)
              .toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </strong>
          {canOpen(user, "stock") && <Link className="secondary" to="/stock">
            {t("stock")} →
          </Link>}
        </div>
        <div className="space-y-6">
          <div className="relative group">
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("searchProducts")}
              className="w-full pl-12 pr-4 py-4 rounded-[2rem] glass border-2 border-transparent focus:border-primary/30 focus:outline-none font-bold text-slate-900 dark:text-slate-100 transition-all premium-shadow"
            />
          </div>

          <div className="flex overflow-x-auto gap-3 pb-2 scrollbar-none">
            {tags.map((tag) => (
              <button
                key={tag}
                onClick={() => {
                  vibrateShort();
                  setFilter(tag);
                }}
                className={`px-6 py-2.5 rounded-full font-bold text-sm whitespace-nowrap transition-all shadow-sm ${
                  filter === tag
                    ? "bg-primary text-white border-primary shadow-primary/20"
                    : "glass text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 focus:outline-none"
                }`}
              >
                {tag === "All" ? t("all") : tag}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,220px),1fr))] gap-2">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="glass rounded-2xl p-6 premium-shadow flex flex-col justify-between relative group"
            >
              {canManage && (
                <button
                  aria-label={t("edit") + " " + item.item_name}
                  onClick={() => openEdit(item)}
                  className="absolute top-1 right-1 p-2 text-slate-400 hover:text-primary hover:bg-primary/10 rounded-full transition-colors opacity-100 focus:outline-none"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    edit
                  </span>
                </button>
              )}

              <div className="mb-2 pr-10">
                <span className="inline-block px-3 py-1 rounded-full text-[10px] uppercase font-extrabold tracking-widest mb-1 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                  {item.tag}
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 leading-tight">
                  {item.item_name}
                </h3>
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-1 pt-1 border-t border-slate-100 dark:border-slate-800/50">
                <div className="flex items-baseline gap-1 min-w-0 break-all">
                  <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                    {item.qty}
                  </p>
                  <span className="text-sm font-bold text-slate-500">
                    {item.uom}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-xs font-semibold text-primary break-words">
                    {t("etb")} {Number(item.price).toFixed(2)}{" "}
                    <span className="text-slate-400">/ {item.uom}</span>
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
            onClick={() => setIsModalOpen(false)}
          ></div>

          <div className="relative max-h-[90dvh] overflow-y-auto w-full max-w-lg bg-background-light dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl p-6 md:p-8 shadow-2xl animate-slide-up sm:animate-zoom-in">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                {editingItem ? t("editItem") : t("addItem")}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors focus:outline-none"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                  {t("item")}
                </label>
                <input
                  type="text"
                  name="item_name"
                  value={formItem.item_name}
                  onChange={(e) =>
                    setFormItem({ ...formItem, item_name: e.target.value })
                  }
                  placeholder={t("egFlour")}
                  required
                  className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                    {t("tag")}
                  </label>
                  <select
                    name="tag"
                    value={formItem.tag}
                    onChange={(e) =>
                      setFormItem({ ...formItem, tag: e.target.value })
                    }
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                  >
                    <option value="Ingredient">{t("ingredient")}</option>
                    <option value="Packaging">{t("packaging")}</option>
                    <option value="Equipment">{t("equipment")}</option>
                    <option value="Production">{t("production")}</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                    {t("unit")}
                  </label>
                  <input
                    type="text"
                    name="uom"
                    value={formItem.uom}
                    onChange={(e) =>
                      setFormItem({ ...formItem, uom: e.target.value })
                    }
                    placeholder="kg, pcs, g"
                    required
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                    {t("price")}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    name="price"
                    value={formItem.price}
                    onChange={(e) =>
                      setFormItem({ ...formItem, price: e.target.value })
                    }
                    placeholder="0.00"
                    required
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                    {t("qty")}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    name="qty"
                    value={formItem.qty}
                    onChange={(e) =>
                      setFormItem({ ...formItem, qty: e.target.value })
                    }
                    placeholder="0.0"
                    required
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                {editingItem && (
                  <button
                    type="button"
                    onClick={() => handleDelete(editingItem.id)}
                    className="flex-1 py-4 rounded-xl bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 font-bold hover:bg-red-100 dark:hover:bg-red-500/20 transition-colors"
                  >
                    {t("delete")}
                  </button>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-[2] py-4 rounded-xl bg-primary text-white font-bold shadow-lg shadow-primary/20 hover:opacity-90 active:scale-95 transition-all"
                >
                  {t("save")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
