export type UserProfile = {
  id?: number;
  name: string;
  username: string;
  email: string;
  phone: string;
  photo: string;
  role: string;
};

type ProfilePayload = Record<string, any>;

export function unwrapProfilePayload(payload: any): ProfilePayload {
  return payload?.data || payload?.user || payload || {};
}

export function normalizePhotoUrl(photo: unknown, backendUrl: string): string {
  const value = String(photo || "").trim();
  if (!value) return "";
  if (/^(https?:|data:|blob:)/i.test(value)) return value;

  const base = backendUrl.replace(/\/+$/, "");
  const path = value.replace(/^\/+/, "");
  return `${base}/${path.startsWith("uploads/") ? path : `uploads/${path}`}`;
}

export function mapUserProfile(
  payload: any,
  fallbackRole: string,
  backendUrl: string
): UserProfile {
  const user = unwrapProfilePayload(payload);
  const numericId = Number(user.id);

  return {
    id: Number.isFinite(numericId) && numericId > 0 ? numericId : undefined,
    name: user.name || "",
    username: user.username || "",
    email: user.email || "",
    phone: user.phone || "",
    photo: normalizePhotoUrl(user.photoUrl || user.photo, backendUrl),
    role: user.role || fallbackRole,
  };
}

export function getProfileDisplayName(
  profile: Pick<UserProfile, "name" | "username">,
  fallback: string
): string {
  return profile.username || profile.name || fallback;
}

export function getInitials(value: string, fallback: string): string {
  const cleanValue = value.trim();
  if (!cleanValue) return fallback;

  const parts = cleanValue.split(/\s+/);
  const initials =
    parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}` : parts[0].slice(0, 2);

  return initials.toUpperCase();
}

export function formatRoleLabel(role: string, fallback: string): string {
  return (role || fallback).replace(/_/g, " ");
}

export function persistDisplayNameCookie(
  profile: Pick<UserProfile, "name" | "username">,
  fallback: string
) {
  if (typeof document === "undefined") return;
  const displayName = getProfileDisplayName(profile, fallback);
  document.cookie = `user_name=${encodeURIComponent(displayName)}; path=/; max-age=86400; SameSite=Lax`;
}
