"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, LoaderCircle, MessageCircle, PanelLeftClose, PanelLeftOpen, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAppShell } from "@/components/layout/app-shell-context";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AiWritingWorkspace } from "@/features/ai/components/ai-writing-workspace";
import { NoteChatWorkspace } from "@/features/ai/components/note-chat-workspace";
import { useCategories } from "@/features/categories/hooks/use-categories";
import { NoteEditor, type NoteEditorHandle, type NoteEditorSelection } from "@/features/notes/components/editor/note-editor";
import { SaveStatus } from "@/features/notes/components/editor/save-status";
import { NoteActions } from "@/features/notes/components/note-actions";
import { NoteBackgroundPicker } from "@/features/notes/components/note-background-picker";
import { useNoteAutosave, useUnsavedChangesWarning } from "@/features/notes/hooks/use-note-autosave";
import { useCreateNote } from "@/features/notes/hooks/use-notes";
import { noteSchema, type NoteFormValues } from "@/features/notes/schemas/note.schema";
import type { Note, NoteBackgroundColor, NotePayload } from "@/features/notes/types/note.types";
import { getEditorContent } from "@/features/notes/utils/editor-content";
import { formatNoteUpdatedAt } from "@/features/notes/utils/format-note-updated-at";
import { normalizeApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useSettingsPreferences } from "@/features/settings/hooks/use-settings-preferences";

const noteBackgroundClasses: Record<NoteBackgroundColor, string> = {
  DEFAULT: "bg-note-default",
  YELLOW: "bg-note-yellow",
  GREEN: "bg-note-green",
  BLUE: "bg-note-blue",
  PINK: "bg-note-pink",
  PURPLE: "bg-note-purple",
  GRAY: "bg-note-gray",
};

function getDefaultValues(note?: Note): NoteFormValues {
  const editorContent = getEditorContent(note?.contentJson, note?.plainText ?? "");

  return {
    title: note?.title ?? "",
    contentJson: editorContent.contentJson,
    plainText: note?.plainText ?? "",
    categoryId: note?.category?.id ?? null,
    backgroundColor: note?.backgroundColor ?? "DEFAULT",
  };
}

export function NoteForm({ note }: { note?: Note }) {
  const router = useRouter();
  const { sidebarVisible, toggleSidebar } = useAppShell();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdNoteId, setCreatedNoteId] = useState<number | null>(null);
  const [editorRevision, setEditorRevision] = useState(0);
  const [savedContentJson, setSavedContentJson] = useState(() => note?.contentJson ?? "");
  const [assistantPanel, setAssistantPanel] = useState<"writing" | "chat" | null>(null);
  const [editorSelection, setEditorSelection] = useState<NoteEditorSelection>({ from: 1, hasSelection: false, text: "", to: 1 });
  const editorRef = useRef<NoteEditorHandle>(null);
  const { editorWidth } = useSettingsPreferences();
  const { data: categories = [], isLoading: categoriesLoading } = useCategories();
  const createNote = useCreateNote();
  const form = useForm<NoteFormValues>({
    resolver: zodResolver(noteSchema),
    defaultValues: getDefaultValues(note),
    mode: "onChange",
  });
  const [title, contentJson, plainText, categoryId, backgroundColor] = useWatch({
    control: form.control,
    name: ["title", "contentJson", "plainText", "categoryId", "backgroundColor"],
  });
  const autosavePayload = useMemo<NotePayload>(() => ({
    title: title ?? "",
    contentJson: contentJson ?? "",
    plainText: plainText ?? "",
    categoryId: categoryId ?? null,
    backgroundColor: backgroundColor ?? "DEFAULT",
  }), [backgroundColor, categoryId, contentJson, plainText, title]);
  const handleAutosaveSuccess = useCallback((payload: NotePayload) => {
    setSavedContentJson(payload.contentJson);
    form.reset(payload);
  }, [form]);
  const handleVersionRestored = useCallback((restoredNote: Note) => {
    setSavedContentJson(restoredNote.contentJson);
    form.reset(getDefaultValues(restoredNote));
    setEditorRevision((revision) => revision + 1);
  }, [form]);
  const autosave = useNoteAutosave({
    enabled: Boolean(note) && form.formState.isValid,
    isDirty: form.formState.isDirty,
    noteId: note?.id ?? 0,
    onSaved: handleAutosaveSuccess,
    payload: autosavePayload,
  });
  const isCreating = createNote.isPending;
  const hasUnsavedChanges = form.formState.isDirty || (Boolean(note) && autosave.status === "saving");
  useUnsavedChangesWarning(hasUnsavedChanges);

  useEffect(() => {
    if (createdNoteId === null) return;

    const frame = window.requestAnimationFrame(() => router.replace(`/notes/${createdNoteId}`));
    return () => window.cancelAnimationFrame(frame);
  }, [createdNoteId, router]);

  async function onSubmit(values: NoteFormValues) {
    setSubmitError(null);

    if (note) {
      await autosave.saveNow();
      return;
    }

    try {
      const savedNote = await createNote.mutateAsync(values);
      handleAutosaveSuccess({
        title: savedNote.title,
        contentJson: savedNote.contentJson,
        plainText: savedNote.plainText,
        categoryId: savedNote.category?.id ?? null,
        backgroundColor: savedNote.backgroundColor,
      });
      setCreatedNoteId(savedNote.id);
      toast.success("Note created");
    } catch (error) {
      const apiError = normalizeApiError(error);
      const fieldErrors = apiError.validationErrors;

      if (fieldErrors?.title) form.setError("title", { type: "server", message: fieldErrors.title });
      if (fieldErrors?.plainText) form.setError("plainText", { type: "server", message: fieldErrors.plainText });
      if (fieldErrors?.categoryId) form.setError("categoryId", { type: "server", message: fieldErrors.categoryId });
      if (fieldErrors?.backgroundColor) form.setError("backgroundColor", { type: "server", message: fieldErrors.backgroundColor });
      setSubmitError(apiError.message);
    }
  }

  const saveStatus = isCreating
    ? "Saving…"
    : form.formState.isDirty
      ? "Unsaved changes"
      : note
        ? "Saved"
        : "Not saved yet";
  const wordCount = plainText?.trim() ? plainText.trim().split(/\s+/).length : 0;
  const characterCount = plainText?.length ?? 0;

  return (
    <form className={cn("mx-auto w-full", note && assistantPanel ? "max-w-[100rem]" : editorWidth === "wide" ? "max-w-[90rem]" : "max-w-6xl")} onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <div className="sticky top-0 z-30 mb-3 flex items-center justify-between gap-2 border-b bg-background/95 pb-3 pt-1 backdrop-blur-sm">
        <div className="flex min-w-0 items-center gap-1">
          <Button type="button" variant="ghost" size="icon" className="hidden size-9 text-muted-foreground lg:inline-flex" onClick={toggleSidebar} aria-label={sidebarVisible ? "Hide sidebar" : "Show sidebar"} title={sidebarVisible ? "Hide sidebar" : "Show sidebar"}>
            {sidebarVisible ? <PanelLeftClose aria-hidden="true" /> : <PanelLeftOpen aria-hidden="true" />}
          </Button>
          <Button asChild variant="ghost" size="sm" className="h-9 px-2 text-muted-foreground sm:px-3">
            <Link href="/notes"><ArrowLeft aria-hidden="true" /><span className="hidden sm:inline">Back</span></Link>
          </Button>
        </div>
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          {note && <Button type="button" variant={assistantPanel === "writing" ? "secondary" : "outline"} size="sm" className="h-9 px-2.5" onClick={() => setAssistantPanel((current) => current === "writing" ? null : "writing")} aria-expanded={assistantPanel === "writing"}><Sparkles aria-hidden="true" /><span className="hidden sm:inline">AI Writing</span></Button>}
          {note && <Button type="button" variant={assistantPanel === "chat" ? "secondary" : "outline"} size="sm" className="h-9 px-2.5" onClick={() => setAssistantPanel((current) => current === "chat" ? null : "chat")} aria-expanded={assistantPanel === "chat"}><MessageCircle aria-hidden="true" /><span className="hidden sm:inline">Chat</span></Button>}
          {note && <NoteActions note={note} onVersionRestored={handleVersionRestored} versionHistoryDisabled={hasUnsavedChanges} />}
          {note ? (
            <div className="hidden sm:block"><SaveStatus error={autosave.error} hasUnsavedChanges={hasUnsavedChanges} onRetry={() => void autosave.saveNow()} status={autosave.status} /></div>
          ) : (
            <span className="hidden px-2 text-xs text-muted-foreground sm:inline" aria-live="polite">{saveStatus}</span>
          )}
          <Button type="submit" size="sm" className="h-9 px-3 sm:min-w-24" disabled={isCreating || (Boolean(note) && (!form.formState.isDirty || !form.formState.isValid || autosave.status === "saving"))}>
            {isCreating && <LoaderCircle className="animate-spin" aria-hidden="true" />}
            <span className="hidden sm:inline">{note ? "Save now" : "Create note"}</span>
            <span className="sm:hidden">{note ? "Save" : "Create"}</span>
          </Button>
        </div>
      </div>

      {submitError && <div className="mb-5 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive" role="alert">{submitError}</div>}

      <div className={cn(note && assistantPanel && "xl:grid xl:grid-cols-[minmax(0,1fr)_23rem] xl:items-start xl:gap-5")}>
      <div className={cn("min-w-0 overflow-x-clip rounded-xl border shadow-card transition-colors", noteBackgroundClasses[backgroundColor ?? "DEFAULT"])}>
        <div className="rounded-t-xl border-b bg-background/65 px-4 py-3 backdrop-blur-sm sm:px-5">
          <div className="flex flex-col gap-2 sm:grid sm:grid-cols-[minmax(0,1fr)_12rem_auto] sm:items-center sm:gap-3">
            <div className="min-w-0">
              <Label htmlFor="note-title" className="sr-only">Note title</Label>
              <Input
                id="note-title"
                autoFocus={!note}
                maxLength={255}
                placeholder="Untitled note"
                className="h-10 border-0 bg-transparent px-0 text-xl font-semibold tracking-tight shadow-none hover:border-0 focus-visible:ring-0 sm:text-2xl"
                aria-invalid={Boolean(form.formState.errors.title)}
                {...form.register("title")}
              />
            </div>
            <div className="flex items-center gap-2 sm:contents">
              <div className="min-w-0 flex-1">
                <Label htmlFor="note-category" className="sr-only">Category</Label>
                <select
                  id="note-category"
                  className="h-9 w-full min-w-0 rounded-lg border bg-surface px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                  value={categoryId ?? ""}
                  disabled={categoriesLoading || isCreating}
                  onChange={(event) => form.setValue("categoryId", event.target.value ? Number(event.target.value) : null, { shouldDirty: true, shouldValidate: true })}
                  aria-invalid={Boolean(form.formState.errors.categoryId)}
                >
                  <option value="">Uncategorized</option>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </div>
              <NoteBackgroundPicker value={backgroundColor ?? "DEFAULT"} disabled={isCreating} onChange={(value) => form.setValue("backgroundColor", value, { shouldDirty: true, shouldValidate: true })} />
            </div>
          </div>
          {(form.formState.errors.title || form.formState.errors.categoryId) && <p className="mt-2 text-xs text-destructive" role="alert">{form.formState.errors.title?.message ?? form.formState.errors.categoryId?.message}</p>}
        </div>

        <NoteEditor
          key={editorRevision}
          ref={editorRef}
          contentJson={contentJson ?? ""}
          fallbackPlainText={plainText ?? ""}
          disabled={isCreating}
          onReadyPlainText={(editorPlainText) => form.setValue("plainText", editorPlainText, { shouldDirty: false })}
          onSelectionChange={setEditorSelection}
          savedContentJson={savedContentJson}
          onChange={({ contentJson: nextContentJson, plainText: nextPlainText }) => {
            form.setValue("contentJson", nextContentJson, { shouldDirty: true, shouldValidate: true });
            form.setValue("plainText", nextPlainText, { shouldDirty: true, shouldValidate: true });
          }}
        />
        {(form.formState.errors.contentJson || form.formState.errors.plainText) && (
          <p className="border-t px-5 py-3 text-xs text-destructive sm:px-8" role="alert">
            {form.formState.errors.contentJson?.message ?? form.formState.errors.plainText?.message}
          </p>
        )}

        {note && (
          <footer className="flex flex-col gap-1.5 rounded-b-xl border-t bg-background/45 px-5 py-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-2 sm:block">
              <span>Last updated {formatNoteUpdatedAt(note.updatedAt)}</span>
              <div className="sm:hidden">
                <SaveStatus error={autosave.error} hasUnsavedChanges={hasUnsavedChanges} onRetry={() => void autosave.saveNow()} status={autosave.status} />
              </div>
            </div>
            <span aria-label={`${wordCount} words and ${characterCount} characters`}>
              {wordCount.toLocaleString()} words <span aria-hidden="true">·</span> {characterCount.toLocaleString()} characters
            </span>
          </footer>
        )}
      </div>
      {note && assistantPanel === "writing" && (
        <AiWritingWorkspace
          categories={categories}
          disabled={hasUnsavedChanges}
          documentKey={contentJson ?? ""}
          fullText={plainText ?? ""}
          noteId={note.id}
          onApplyCategory={(nextCategoryId) => form.setValue("categoryId", nextCategoryId, { shouldDirty: true, shouldValidate: true })}
          onApplyTitle={(nextTitle) => form.setValue("title", nextTitle.slice(0, 255), { shouldDirty: true, shouldValidate: true })}
          onInsertBelow={(selection, text) => editorRef.current?.insertBelow(selection, text)}
          onOpenChange={(open) => setAssistantPanel(open ? "writing" : null)}
          onReplace={(selection, text) => editorRef.current?.replaceTarget(selection, text)}
          open
          selection={editorSelection}
        />
      )}
      {note && assistantPanel === "chat" && (
        <NoteChatWorkspace noteId={note.id} noteTitle={note.title} onOpenChange={(open) => setAssistantPanel(open ? "chat" : null)} open />
      )}
      </div>
    </form>
  );
}
