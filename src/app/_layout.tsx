import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { useAuth } from "../hooks/useAuth";

export default function RootLayout() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const inAuthScreen = (segments as string[])[0] === "auth";

    if (!user && !inAuthScreen) {
      router.replace("/auth/login");
    } else if (user && inAuthScreen) {
      router.replace("/");
    }
  }, [user, loading, segments]);

  if (loading) return null;

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "none",
        }}
      />
      <StatusBar style="dark" />
    </>
  );
}
