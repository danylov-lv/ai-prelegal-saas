export interface CatalogEntry {
  slug: string;
  name: string;
  description: string;
}

export interface FieldDef {
  key: string;
  label: string;
  group: string;
  required: boolean;
}

export type FormData = Record<string, string>;

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  messages: ChatMessage[];
  document_type: string | null;
  form_data: FormData;
}

export interface ChatResponse {
  reply: string;
  document_type: string | null;
  form_data: FormData;
  is_complete: boolean;
  missing_fields: string[];
  suggested_document_type: string | null;
}

export interface RenderedRun {
  text: string;
  empty: boolean;
  bold: boolean;
}

export interface RenderedBlock {
  depth: number;
  marker: string;
  style: string;
  runs: RenderedRun[];
}

export interface CoverField {
  label: string;
  value: string;
}

export interface RenderedCover {
  groups: Record<string, CoverField[]>;
  signatories: CoverField[];
}

export interface RenderedDoc {
  title: string;
  cover: RenderedCover;
  sections: RenderedBlock[];
  attribution: string;
  disclaimer: string;
}

export interface UserOut {
  id: number;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: UserOut;
}

export interface SavedDocumentSummary {
  id: number;
  title: string;
  document_type: string;
  created_at: number;
}

export interface SavedDocumentDetail extends SavedDocumentSummary {
  form_data: FormData;
}
