"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/components/ui/use-toast";

export function useSession() {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();

    async function load() {
      const { data } = await supabase.auth.getSession();
      setToken(data.session?.access_token ?? null);
      setLoading(false);
    }

    load();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setToken(session?.access_token ?? null);
      setLoading(false);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  return { token, loading };
}

/** Returns access token or null after showing a toast if session is not ready. */
export function useApiToken() {
  const { token, loading } = useSession();

  function requireToken(): string | null {
    if (loading) {
      toast({
        title: "Please wait",
        description: "Loading your session…",
      });
      return null;
    }
    if (!token) {
      toast({
        title: "Not signed in",
        description: "Sign in again to continue.",
        variant: "destructive",
      });
      return null;
    }
    return token;
  }

  return { token, loading, requireToken };
}
