// A phone is a login name only. Supabase handles passwords and sessions
// through the existing email provider. This reserved domain cannot receive mail.
export function loginAddress(value: string, method?: "phone" | "email") {
  const input = value.trim();
  const domain = "@phone.invalid";
  if (method === "email" || (!method && input.includes("@"))) {
    if (!input.includes("@") || input.toLowerCase().endsWith(domain))
      throw Error("Use a valid email address.");
    return input;
  }
  let phone = input.replace(/[\s().-]/g, "");
  if (/^0[79]\d{8}$/.test(phone)) phone = "+251" + phone.slice(1);
  if (/^251[79]\d{8}$/.test(phone)) phone = "+" + phone;
  if (!/^\+[1-9]\d{7,14}$/.test(phone))
    throw Error(
      "Use a local mobile number like 0912345678 or include the country code, for example +251912345678.",
    );
  return phone.slice(1) + domain;
}
