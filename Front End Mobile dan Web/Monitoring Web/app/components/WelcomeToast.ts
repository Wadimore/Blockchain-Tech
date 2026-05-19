"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

type Role = "admin" | "akademik" | "dokter";

type WelcomeToastProps = {
  role: Role;
};

function getCookie(name: string) {
  if (typeof document === "undefined") return "";

  const value =
    document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${name}=`))
      ?.split("=")[1] || "";

  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export default function WelcomeToast({ role }: WelcomeToastProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const welcome = searchParams.get("welcome");

    if (welcome !== "1") return;

    const namaUser = getCookie("user_name") || "User";

    const roleLabel =
      role === "admin"
        ? "Administrator"
        : role === "akademik"
        ? "Akademik"
        : "Dokter";

    toast.success(`Selamat datang, ${namaUser}!`, {
      description: `Anda berhasil masuk sebagai ${roleLabel}.`,
      duration: 4000,
    });

    const cleanPath =
      role === "admin"
        ? "/dashboard-admin"
        : role === "akademik"
        ? "/dashboard-akademik"
        : "/dashboard-dokter";

    router.replace(cleanPath);
  }, [role, router, searchParams]);

  return null;
}