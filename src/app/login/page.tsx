"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useDemo } from "@/components/demo-provider";
import { LoginScreen } from "@/components/login-screen";

export default function LoginPage() {
  const router = useRouter();
  const { authenticated, login } = useDemo();

  useEffect(() => {
    if (authenticated) router.replace("/");
  }, [authenticated, router]);

  return <LoginScreen onLogin={login} />;
}
