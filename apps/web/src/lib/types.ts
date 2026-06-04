export interface VoiceProfileData {
  tone: string;
  sentence_length: string;
  vocabulary_level: string;
  humor_level: string;
  formatting_habits: string;
  punctuation_style: string;
  transition_words: string[];
  example_usage: string;
  cta_style: string;
  banned_phrases: string[];
  preferred_phrases: string[];
  summary: string;
}

export interface ClientSummary {
  id: string;
  name: string;
  industry: string | null;
  notes: string | null;
  sample_count: number;
  has_voice_profile: boolean;
  created_at: string;
  updated_at: string;
}

export interface Sample {
  id: string;
  client_id: string;
  title: string | null;
  content: string;
  sort_order: number;
  created_at: string;
}

export interface ClientDetail extends ClientSummary {
  samples: Sample[];
  voice_profile: VoiceProfileData | null;
  voice_analyzed_at: string | null;
}

export interface MeProfile {
  id: string;
  display_name: string | null;
  email: string | null;
  client_count: number;
  created_at: string | null;
}
