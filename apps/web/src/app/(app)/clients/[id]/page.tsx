"use client";

import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Loader2, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api, ApiError } from "@/lib/api-client";
import { useApiToken } from "@/hooks/use-session";
import type { ClientDetail } from "@/lib/types";
import { toast } from "@/components/ui/use-toast";

export default function ClientDetailPage() {
  const params = useParams();
  const clientId = params.id as string;
  const { token, requireToken } = useApiToken();
  const [client, setClient] = useState<ClientDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [sampleTitle, setSampleTitle] = useState("");
  const [sampleContent, setSampleContent] = useState("");
  const [addingSample, setAddingSample] = useState(false);

  const loadClient = useCallback(async () => {
    if (!token) return;
    try {
      const data = await api.getClient(token, clientId);
      setClient(data);
    } catch {
      setClient(null);
    } finally {
      setLoading(false);
    }
  }, [token, clientId]);

  useEffect(() => {
    loadClient();
  }, [loadClient]);

  async function handleAddSample(e: React.FormEvent) {
    e.preventDefault();
    const accessToken = requireToken();
    if (!accessToken || !client) return;
    if (client.sample_count >= 5) {
      toast({ title: "Maximum 5 samples", variant: "destructive" });
      return;
    }
    setAddingSample(true);
    try {
      await api.addSample(accessToken, clientId, {
        title: sampleTitle || undefined,
        content: sampleContent,
      });
      setSampleTitle("");
      setSampleContent("");
      toast({ title: "Sample added" });
      await loadClient();
    } catch (err) {
      toast({
        title: "Failed to add sample",
        description: err instanceof ApiError ? err.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setAddingSample(false);
    }
  }

  async function handleDeleteSample(sampleId: string) {
    const accessToken = requireToken();
    if (!accessToken) return;
    try {
      await api.deleteSample(accessToken, clientId, sampleId);
      toast({ title: "Sample removed" });
      await loadClient();
    } catch (err) {
      toast({
        title: "Failed to remove sample",
        description: err instanceof ApiError ? err.message : "Unknown error",
        variant: "destructive",
      });
    }
  }

  async function handleAnalyze() {
    const accessToken = requireToken();
    if (!accessToken) return;
    setAnalyzing(true);
    try {
      await api.analyze(accessToken, clientId);
      toast({ title: "Voice profile ready", description: "You can rewrite content in this voice." });
      await loadClient();
    } catch (err) {
      toast({
        title: "Analysis failed",
        description: err instanceof ApiError ? err.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setAnalyzing(false);
    }
  }

  if (loading) {
    return <p className="py-24 text-center text-muted-foreground">Loading client…</p>;
  }

  if (!client) {
    return <p className="py-24 text-center text-muted-foreground">Client not found.</p>;
  }

  const canAnalyze = client.sample_count >= 3 && client.sample_count <= 5;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold">{client.name}</h1>
        {client.industry && (
          <p className="mt-1 text-muted-foreground">{client.industry}</p>
        )}
        {client.notes && (
          <p className="mt-2 text-sm text-muted-foreground">{client.notes}</p>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Writing samples</CardTitle>
            <CardDescription>
              Add 3–5 samples ({client.sample_count}/5). Paste published work for best results.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {client.samples.map((sample, i) => (
              <div
                key={sample.id}
                className="rounded-lg border border-border p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium">
                    {sample.title || `Sample ${i + 1}`}
                  </p>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeleteSample(sample.id)}
                  >
                    <Trash2 className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </div>
                <p className="mt-2 line-clamp-4 text-xs text-muted-foreground">
                  {sample.content}
                </p>
              </div>
            ))}

            {client.sample_count < 5 && (
              <form onSubmit={handleAddSample} className="space-y-3 border-t border-border pt-4">
                <div className="space-y-2">
                  <Label>Sample title (optional)</Label>
                  <Input
                    value={sampleTitle}
                    onChange={(e) => setSampleTitle(e.target.value)}
                    placeholder="Blog post intro"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Content *</Label>
                  <Textarea
                    required
                    minLength={50}
                    value={sampleContent}
                    onChange={(e) => setSampleContent(e.target.value)}
                    placeholder="Paste at least 50 characters of client writing…"
                    rows={6}
                  />
                </div>
                <Button type="submit" disabled={addingSample} variant="secondary">
                  {addingSample ? "Adding…" : "Add sample"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Voice profile</CardTitle>
              <CardDescription>
                {client.has_voice_profile
                  ? `Analyzed ${client.voice_analyzed_at ? new Date(client.voice_analyzed_at).toLocaleDateString() : ""}`
                  : "Analyze samples to create a reusable voice profile."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                onClick={handleAnalyze}
                disabled={!canAnalyze || analyzing}
                className="w-full"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing voice…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {client.has_voice_profile ? "Re-analyze voice" : "Analyze voice"}
                  </>
                )}
              </Button>
              {!canAnalyze && (
                <p className="text-xs text-muted-foreground">
                  Add at least 3 samples before analyzing.
                </p>
              )}

              {client.voice_profile && (
                <div className="space-y-3 rounded-lg bg-secondary/50 p-4 text-sm">
                  <p>
                    <span className="font-medium">Tone:</span> {client.voice_profile.tone}
                  </p>
                  <p>
                    <span className="font-medium">Summary:</span>{" "}
                    {client.voice_profile.summary}
                  </p>
                  {client.voice_profile.banned_phrases.length > 0 && (
                    <p>
                      <span className="font-medium">Avoid:</span>{" "}
                      {client.voice_profile.banned_phrases.join(", ")}
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
