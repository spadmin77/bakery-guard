let token = "";
export async function api(
  action: string,
  value?: unknown,
  options: {
    table?: string;
    id?: string;
    filter?: string;
    offset?: number;
  } = {},
) {
  const session = token;
  const response = await fetch("/api/guard", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(session ? { Authorization: "Bearer " + session } : {}),
    },
    body: JSON.stringify({ action, value, ...options }),
  });
  const result = await response.json();
  if (!response.ok) {
    if (response.status === 401 && session && session === token) {
      token = "";
      window.dispatchEvent(new Event("session-ended"));
    }
    throw Error(result.error || "Server error");
  }
  return result;
}
export function setSession(value: string) {
  token = value;
}
