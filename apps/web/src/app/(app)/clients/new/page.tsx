"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api, ApiError } from "@/lib/api-client";
import { useApiToken } from "@/hooks/use-session";
import { toast } from "@/components/ui/use-toast";

export default function NewClientPage() {
  const router = useRouter();
  const { loading: sessionLoading, requireToken } = useApiToken();
  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const token = requireToken();
    if (!token) return;
    setLoading(true);
    try {
      const client = await api.createClient(token, {
        name,
        industry: industry || undefined,
        notes: notes || undefined,
      });
      toast({ title: "Client created", description: "Add writing samples next." });
      router.push(`/clients/${client.id}`);
    } catch (err) {
      toast({
        title: "Could not create client",
        description: err instanceof ApiError ? err.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">New client profile</h1>
        <p className="mt-1 text-muted-foreground">
          Add a client, then paste 3–5 writing samples on the next screen.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Client details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Client name *</Label>
              <Input
                id="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Acme SaaS Blog"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="industry">Industry</Label>
              <Input
                id="industry"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="B2B SaaS"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Audience, brand guidelines, etc."
                rows={3}
              />
            </div>
            <Button type="submit" disabled={loading || sessionLoading} className="w-full">
              {loading ? "Creating…" : "Create client"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
