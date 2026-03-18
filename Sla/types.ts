
import { Modality } from "@google/genai";

export enum CasePriority {
  LOW = 'Low',
  MEDIUM = 'Medium',
  HIGH = 'High',
  CRITICAL = 'Critical'
}

export enum CaseStatus {
  NEW = 'New',
  IN_PROGRESS = 'In Progress',
  PENDING_APPROVAL = 'Pending Approval',
  RESOLVED = 'Resolved'
}

export enum View {
  DASHBOARD = 'DASHBOARD',
  ACTIVE_CASE = 'ACTIVE_CASE',
  VEO_STUDIO = 'VEO_STUDIO',
  LIVE_SUPERVISOR = 'LIVE_SUPERVISOR',
  KNOWLEDGE_BASE = 'KNOWLEDGE_BASE'
}

export interface TranscriptLine {
  text: string;
  audioUrl?: string;
  timestamp: string;
  role: 'Customer' | 'Agent' | 'System';
}

export interface Case {
  id: string;
  customerName: string;
  customerTier: string;
  timestamp: string;
  status: CaseStatus;
  priority: CasePriority;
  summary: string;
  transcript: TranscriptLine[];
  notes?: string;
  aiAnalysis?: AIAnalysis;
}

export interface AIAnalysis {
  sentiment: string;
  summary: string;
  suggestedAction: string;
  complianceCheck: boolean;
  complianceNotes: string;
  knowledgeLinks?: Array<{title: string, uri: string, source: 'search' | 'maps'}>;
  priority: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'system';
  text: string;
  timestamp: number;
}

// Augment window for Veo API key selection
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }

  interface Window {
    webkitAudioContext: typeof AudioContext;
  }
}
