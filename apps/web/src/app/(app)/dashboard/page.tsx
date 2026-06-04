"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Plus, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { api } from "@/lib/api-client";
import { useSession } from "@/hooks/use-session";
import type { ClientSummary } from "@/lib/types";

export default function DashboardPage() {
  const { token, loading: sessionLoading } = useSession();
  const [clients, setClients] = useState<ClientSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    api
      .listClients(token)
      .then(setClients)
      .catch(() => setClients([]))
      .finally(() => setLoading(false));
  }, [token]);

  if (sessionLoading || loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-muted-foreground">Loading dashboard…</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold">Dashboard</h1>
          <p className="mt-1 text-muted-foreground">
            {clients.length} client voice{clients.length !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" asChild>
            <Link href="/rewrite">
              <PenLine className="h-4 w-4" />
              Rewrite
            </Link>
          </Button>
          <Button asChild>
            <Link href="/clients/new">
              <Plus className="h-4 w-4" />
              New client
            </Link>
          </Button>
        </div>
      </div>

      {clients.length === 0 ? (
        <EmptyState
          title="No client voices yet"
          description="Create a client profile and add 3–5 writing samples to build their voice."
          actionLabel="Add your first client"
          actionHref="/clients/new"
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {clients.map((client) => (
            <Link key={client.id} href={`/clients/${client.id}`}>
              <Card className="h-full transition-shadow hover:shadow-md">
                <CardHeader>
                  <CardTitle className="text-lg">{client.name}</CardTitle>
                  <CardDescription>
                    {client.industry || "No industry set"}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-secondary px-2 py-1">
                      {client.sample_count} samples
                    </span>
                    <span
                      className={`rounded-full px-2 py-1 ${
                        client.has_voice_profile
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {client.has_voice_profile ? "Voice ready" : "Needs analysis"}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
