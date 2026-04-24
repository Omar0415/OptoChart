// Shared type definitions for the app.

export type TemplateSection = {
  name: string;
  instructions: string; // what Claude should put in this section
};

export type Template = {
  id: string;
  name: string;
  isStarter: boolean;
  isDefault: boolean;
  sections: TemplateSection[];
  createdAt: number; // epoch ms
};

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

// Draft shape Claude proposes while helping build a template.
// We normalize this into a real Template when the user saves.
export type TemplateDraft = {
  name: string;
  sections: TemplateSection[];
};

// Result of generating a chart — keys are section names from the template.
export type ChartResult = {
  sections: Record<string, string>;
};
