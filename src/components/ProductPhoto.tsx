import { useRef } from "react";
import { useLanguage } from "../hooks/useLanguage";
import type { LocalizedProduct } from "../lib/productUtils";
import { squarePhoto } from "../lib/photo";
import { storage } from "../lib/storage";
export function ProductPhoto({
  product,
  editable = false,
}: {
  product?: LocalizedProduct;
  editable?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const { t } = useLanguage();
  const pic = product?.photo ? (
    <img className="product-thumb" alt="" src={product.photo} />
  ) : (
    <span className="product-thumb material-symbols-outlined" aria-hidden>
      bakery_dining
    </span>
  );
  if (!editable || !product) return pic;
  return (
    <div className="photo-editor">
      <button
        type="button"
        title={t("changePhoto")}
        aria-label={t("changePhoto") + " " + product.name}
        onClick={() => input.current?.click()}
      >
        {pic}
        <span className="material-symbols-outlined" aria-hidden>
          photo_camera
        </span>
      </button>
      <input
        hidden
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={async (e) => {
          const file = e.currentTarget.files?.[0];
          e.currentTarget.value = "";
          if (!file) return;
          try {
            await storage.update("product_menu", product.id, {
              photo: await squarePhoto(file),
            });
          } catch (e) {
            alert(e instanceof Error ? e.message : t("syncError"));
          }
        }}
      />
      {product.photo && (
        <button
          type="button"
          className="remove-photo"
          aria-label={t("deletePhoto")}
          title={t("deletePhoto")}
          onClick={async () => {
            if (confirm(t("deletePhoto") + "?"))
              try {
                await storage.update("product_menu", product.id, {
                  photo: null,
                });
              } catch {
                alert(t("syncError"));
              }
          }}
        >
          <span className="material-symbols-outlined">delete</span>
        </button>
      )}
    </div>
  );
}
