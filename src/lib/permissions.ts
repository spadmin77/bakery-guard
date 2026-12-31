import type { User } from "../context/AuthContext";
import type { Language } from "../translations";
import type { Page } from "./pages";

type Feature = { requires?: Page | string; label: Record<Language, string> };
const feature = (requires: string | undefined, en: string, am: string, om: string): Feature => ({
  requires,
  label: { en, am, om },
});

// Same keys as bakery_private.permission_keys. The database enforces every one.
export const features = {
  "waste.record": feature("waste", "Record waste", "ብክነት መመዝገብ", "Qisaasama galmeessuu"),
  "products.manage": feature("products", "Add, edit or delete products", "ምርቶችን መጨመር፣ ማስተካከል ወይም መሰረዝ", "Oomishaalee dabaluu, gulaaluu ykn haquu"),
  "products.price": feature("products.manage", "Change prices", "ዋጋ መቀየር", "Gatii jijjiiruu"),
  "targets.manage": feature("targets", "Set production targets", "የምርት ግብ ማውጣት", "Galma oomishaa kaa’uu"),
  "inventory.add": feature("inventory", "Add materials", "ጥሬ ዕቃ መጨመር", "Meeshaalee dabaluu"),
  "inventory.edit": feature("inventory", "Edit or delete materials", "ጥሬ ዕቃ ማስተካከል ወይም መሰረዝ", "Meeshaalee gulaaluu ykn haquu"),
  "batches.submit": feature("production", "Submit production batches", "የምርት ዙር ማስገባት", "Oomisha galchuu"),
  "batches.review": feature(undefined, "Approve or decline batches", "የምርት ዙሮችን ማጽደቅ ወይም ውድቅ ማድረግ", "Oomisha mirkaneessuu ykn diduu"),
  "batches.delete": feature("production", "Delete unused confirmed batches", "ያልተነኩ የጸደቁ ዙሮችን መሰረዝ", "Oomisha mirkanaa’e kan hin tuqamne haquu"),
  "orders.create": feature("orders", "Take orders and deposits", "ትዕዛዝና ቅድመ ክፍያ መቀበል", "Ajajaa fi kaffaltii duraa fudhachuu"),
  "orders.prepare": feature("orders", "Start orders and mark them ready", "ትዕዛዝ መጀመርና ዝግጁ ማድረግ", "Ajaja jalqabuu fi qophaa’uu isaa mallatteessuu"),
  "orders.complete": feature("orders", "Hand over orders and collect payment", "ትዕዛዝ ማስረከብና ክፍያ መቀበል", "Ajaja kennuu fi kaffaltii fudhachuu"),
  "sales.record": feature("cashier", "Sell at checkout", "በሽያጭ መደብ መሸጥ", "Kaffaltii irratti gurguruu"),
  "sales.history": feature("cashier", "See everyone’s sales", "የሁሉንም ሽያጭ ማየት", "Gurgurtaa hundaa ilaaluu"),
  "sales.reverse": feature("sales.history", "Reverse direct sales", "ቀጥታ ሽያጭ መመለስ", "Gurgurtaa kallattii deebisuu"),
  "expenses.record": feature("expenses", "Record expenses", "ወጪ መመዝገብ", "Baasii galmeessuu"),
  "petty.record": feature("financials", "Post petty cash entries", "የጥቃቅን ገንዘብ ግቤት መመዝገብ", "Maallaqa xixiqqaa galmeessuu"),
  "day.close": feature(undefined, "Lock the current day", "የዛሬን ቀን መቆለፍ", "Guyyaa har’aa cufuu"),
  "day.reopen": feature(undefined, "Reopen the current day", "የዛሬን ቀን መክፈት", "Guyyaa har’aa banuu"),
  "chat.send": feature("dailyhub", "Send team chat messages", "የቡድን መልዕክት መላክ", "Ergaa garee erguu"),
  "staff.manage": feature(undefined, "Add, rename or suspend bakers and salespeople", "ጋጋሪዎችንና ሻጮችን መጨመር፣ ስም መቀየር ወይም ማገድ", "Tolchitootaa fi gurgurtoota dabaluu, maqaa jijjiiruu ykn dhorkuu"),
  "branding.manage": feature(undefined, "Change the business name and logo", "የንግዱን ስምና ሎጎ መቀየር", "Maqaa fi mallattoo daldalaa jijjiiruu"),
} satisfies Record<string, Feature>;
export type FeatureKey = keyof typeof features;
export type Permission = Page | FeatureKey;
export const featureKeys = Object.keys(features) as FeatureKey[];
export const requirement = (key: Permission) =>
  (features as Record<string, Feature>)[key]?.requires as Permission | undefined;

type Member = Pick<User, "role" | "page_access" | "can_review_batches" | "permissions">;

// Rules of a database that has not had the permissions migration yet.
const legacyPages: Record<string, string[]> = {
  Baker: ["production", "orders", "waste", "products", "inventory", "stock", "dailyhub"],
  Salesperson: ["cashier", "orders", "stock", "waste", "expenses", "dailyhub"],
};
const ownerOnly = ["sales.reverse", "batches.delete", "petty.record", "day.reopen", "staff.manage", "branding.manage"];
const managers = ["sales.history", "batches.review", "products.manage", "products.price", "inventory.edit", "day.close"];
function legacy(user: Member, key: Permission): boolean {
  if (!(key in features)) return (user.page_access ?? legacyPages[user.role])?.includes(key) ?? true;
  const parent = requirement(key);
  if ((parent && !legacy(user, parent)) || ownerOnly.includes(key)) return false;
  if (managers.includes(key))
    return user.role === "Manager" && (key !== "batches.review" || user.can_review_batches !== false);
  if (key === "orders.create" || key === "orders.complete") return user.role !== "Baker";
  return key !== "orders.prepare" || user.role !== "Salesperson";
}

export function can(user: Member | null | undefined, key: Permission): boolean {
  if (!user) return false;
  if (user.role === "Owner") return true;
  return user.permissions ? user.permissions.includes(key) : legacy(user, key);
}

// Matches the database rule: only the owner approves a batch they submitted.
export function canApproveBatch(
  user: Pick<User, "id" | "role"> | null,
  batch: { submitted_by?: string | null },
) {
  return user?.role === "Owner" || batch.submitted_by !== user?.id;
}
