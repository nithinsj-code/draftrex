"use client";

import { useEffect, useState } from "react";
import { Copy, Loader2, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { VoiceCard } from "@/components/voice-card";
import { EmptyState } from "@/components/empty-state";
import { api, ApiError, ACTIVE_CLIENT_KEY } from "@/lib/api-client";
import { useApiToken } from "@/hooks/use-session";
import type { ClientDetail, ClientSummary } from "@/lib/types";
import { toast } from "@/components/ui/use-toast";

export default function RewritePage() {
  const { token, requireToken } = useApiToken();
  const [clients, setClients] = useState<ClientSummary[]>([]);
  const [profiles, setProfiles] = useState<Record<string, ClientDetail["voice_profile"]>>({});
  const [activeId, setActiveId] = useState<string | null>(null);
  const [inputText, setInputText] = useState("");
  const [outputText, setOutputText] = useState("");
  const [loading, setLoading] = useState(true);
  const [rewriting, setRewriting] = useState(false);
  const [waking, setWaking] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(ACTIVE_CLIENT_KEY);
    if (stored) setActiveId(stored);
  }, []);

  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        const list = await api.listClients(token);
        setClients(list);
        const ready = list.filter((c) => c.has_voice_profile);
        if (ready.length && !activeId) {
          setActiveId(ready[0].id);
        }
        for (const c of ready) {
          const detail = await api.getClient(token, c.id);
          if (detail.voice_profile) {
            setProfiles((prev) => ({ ...prev, [c.id]: detail.voice_profile }));
          }
        }
      } catch {
        setClients([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [token, activeId]);

  function selectClient(id: string) {
    setActiveId(id);
    localStorage.setItem(ACTIVE_CLIENT_KEY, id);
  }

  async function handleRewrite() {
    const accessToken = requireToken();
    if (!accessToken || !activeId) return;
    if (!inputText.trim()) {
      toast({ title: "Paste content to rewrite", variant: "destructive" });
      return;
    }

    setRewriting(true);
    setWaking(false);
    try {
      const result = await api.rewrite(accessToken, activeId, inputText);
      setOutputText(result.output_text);
      toast({ title: "Rewrite complete" });
    } catch (err) {
      if (err instanceof ApiError && err.status === 503) {
        setWaking(true);
      }
      toast({
        title: "Rewrite failed",
        description: err instanceof ApiError ? err.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setRewriting(false);
    }
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(outputText);
    toast({ title: "Copied to clipboard" });
  }

  const readyClients = clients.filter((c) => c.has_voice_profile);

  if (loading) {
    return <p className="py-24 text-center text-muted-foreground">Loading…</p>;
  }

  if (clients.length === 0) {
    return (
      <EmptyState
        title="No clients yet"
        description="Create a client and analyze their voice before rewriting."
        actionLabel="Add client"
        actionHref="/clients/new"
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">Rewrite</h1>
        <p className="mt-1 text-muted-foreground">
          Select a client voice, paste your draft, and match their style.
        </p>
      </div>

      {waking && (
        <div className="rounded-lg border border-border bg-secondary/50 px-4 py-3 text-sm text-muted-foreground">
          Server is waking up (Render free tier). This may take up to 30 seconds…
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <aside className="space-y-3 lg:col-span-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Client voice
          </p>
          {clients.map((client) => (
            <VoiceCard
              key={client.id}
              client={client}
              profile={profiles[client.id]}
              selected={activeId === client.id}
              onSelect={() => selectClient(client.id)}
            />
          ))}
        </aside>

        <div className="space-y-4 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Your draft</CardTitle>
              <CardDescription>Paste content or an AI draft to rewrite</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Paste your draft here…"
                rows={14}
                className="min-h-[280px] font-mono text-sm"
              />
              <Button
                className="mt-4 w-full"
                onClick={handleRewrite}
                disabled={rewriting || !activeId || readyClients.length === 0}
              >
                {rewriting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Rewriting…
                  </>
                ) : (
                  <>
                    <PenLine className="h-4 w-4" />
                    Rewrite in client voice
                  </>
                )}
              </Button>
              {readyClients.length === 0 && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Analyze at least one client&apos;s voice first.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-4">
          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg">Output</CardTitle>
                <CardDescription>Edit before copying</CardDescription>
              </div>
              {outputText && (
                <Button variant="outline" size="sm" onClick={handleCopy}>
                  <Copy className="h-4 w-4" />
                  Copy
                </Button>
              )}
            </CardHeader>
            <CardContent>
              <Textarea
                value={outputText}
                onChange={(e) => setOutputText(e.target.value)}
                placeholder="Rewritten content will appear here…"
                rows={14}
                className="min-h-[280px] text-sm"
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
