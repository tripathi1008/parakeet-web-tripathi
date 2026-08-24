"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import {
  Plus,
  Save,
  Trash2,
  X,
  ChevronDown,
  FolderKanban,
} from "lucide-react";
import {
  Button,
  Field,
  Input,
  Textarea,
  Select,
  Spinner,
} from "@/components/ui";
import { cn } from "@/lib/utils";
import { TEMPLATE_CATEGORIES } from "@/lib/templates-client";
import { createTemplateAction, updateTemplateAction, deleteTemplateAction } from "@/app/(app)/templates/actions";

const CATEGORIES = TEMPLATE_CATEGORIES;

interface Template {
  id: string;
  name: string;
  content: string;
  category: string;
}

export function TemplateSelector({
  templates,
  onApply,
}: {
  templates: Template[];
  onApply: (content: string) => void;
}) {
  const router = useRouter();
  const [showDialog, setShowDialog] = React.useState(false);
  const [editing, setEditing] = React.useState<Template | null>(null);
  const [formData, setFormData] = React.useState({ name: "", content: "", category: "general" });

  const openCreate = () => {
    setEditing(null);
    setFormData({ name: "", content: "", category: "general" });
    setShowDialog(true);
  };

  const openEdit = (t: Template) => {
    setEditing(t);
    setFormData({ name: t.name, content: t.content, category: t.category });
    setShowDialog(true);
  };

  const close = () => {
    setShowDialog(false);
    setEditing(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      await updateTemplateAction(
        Object.assign(new FormData(), { id: editing.id, ...formData })
      );
    } else {
      await createTemplateAction(
        Object.assign(new FormData(), formData)
      );
    }
    close();
    router.refresh();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this template?")) return;
    const fd = new FormData();
    fd.append("id", id);
    await deleteTemplateAction(fd);
    router.refresh();
  };

  const grouped = templates.reduce((acc, t) => {
    (acc[t.category] ??= []).push(t);
    return acc;
  }, {} as Record<string, Template[]>);

  return (
    <>
      <Button variant="outline" size="sm" onClick={openCreate} className="gap-1.5">
        <Plus className="h-3.5 w-3.5" />
        Template
      </Button>

      {templates.length > 0 && (
        <div className="relative">
          <Button variant="outline" size="sm" onClick={() => {}}>
            <FolderKanban className="h-3.5 w-3.5 mr-1" />
            <ChevronDown className="h-3.5 w-3.5 ml-1" />
          </Button>
          <div className="absolute right-0 top-full z-50 mt-1 w-72 rounded-xl border border-border bg-card p-2 shadow-lg">
            {CATEGORIES.map((cat) => {
              const items = grouped[cat.value];
              if (!items?.length) return null;
              return (
                <div key={cat.value} className="mb-2">
                  <p className="px-2 py-1 text-[11px] font-medium text-muted-foreground uppercase">
                    {cat.label}
                  </p>
                  {items.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => { onApply(t.content); }}
                      className="w-full text-left px-2 py-1.5 rounded-lg text-[12.5px] text-foreground hover:bg-hover transition-colors flex items-center justify-between gap-2"
                    >
                      <span className="truncate font-medium">{t.name}</span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => { e.stopPropagation(); openEdit(t); }}
                          className="p-1 rounded hover:bg-hover"
                          title="Edit"
                        >
                          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDelete(t.id); }}
                          className="p-1 rounded hover:bg-error/10 hover:text-error"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {showDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-2xl max-h-[90vh] overflow-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">{editing ? "Edit Template" : "New Template"}</h2>
              <button onClick={close} className="rounded-lg p-1 text-muted-foreground hover:bg-hover"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Field label="Name">
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. STAR Story"
                  required
                />
              </Field>
              <Field label="Category">
                <Select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Content (instructions for the model)">
                <Textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  rows={6}
                  placeholder="e.g. Answer in STAR format (Situation, Task, Action, Result). Use specific metrics."
                  required
                />
              </Field>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={close}>Cancel</Button>
                <Button type="submit" size="sm">
                  <Save className="h-3.5 w-3.5 mr-1.5" />
                  {editing ? "Save" : "Create"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? <Spinner className="h-3.5 w-3.5" /> : children}
    </Button>
  );
}