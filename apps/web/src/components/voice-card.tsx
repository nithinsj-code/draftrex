"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ClientSummary, VoiceProfileData } from "@/lib/types";

interface VoiceCardProps {
  client: ClientSummary;
  profile?: VoiceProfileData | null;
  selected: boolean;
  onSelect: () => void;
}

export function VoiceCard({ client, profile, selected, onSelect }: VoiceCardProps) {
  const ready = client.has_voice_profile;

  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={!ready}
      className={cn(
        "w-full rounded-xl border p-4 text-left transition-all",
        selected
          ? "border-primary bg-primary/5 ring-2 ring-primary/30"
          : "border-border bg-card hover:border-primary/40",
        !ready && "cursor-not-allowed opacity-60",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h4 className="font-medium text-foreground">{client.name}</h4>
          {client.industry && (
            <p className="text-xs text-muted-foreground">{client.industry}</p>
          )}
        </div>
        {selected && ready && (
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Check className="h-3.5 w-3.5" />
          </span>
        )}
      </div>

      {ready && profile ? (
        <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
          {profile.summary}
        </p>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">
          {client.sample_count}/5 samples · Analyze voice to enable
        </p>
      )}

      {ready && profile && (
        <div className="mt-3 flex flex-wrap gap-1">
          <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] text-secondary-foreground">
            {profile.tone.split(",")[0]}
          </span>
          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
            {profile.vocabulary_level.split(" ")[0]}
          </span>
        </div>
      )}
    </button>
  );
}
