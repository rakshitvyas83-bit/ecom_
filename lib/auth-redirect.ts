export function getSafeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/";
  }
  return value;
}

export function getOAuthReturnPath(value: string | null | undefined): string {
  const next = getSafeNextPath(value);
  const pathname = next.split(/[?#]/, 1)[0];
  return pathname === "/checkout" ? "/cart" : next;
}
