"use client";

import { ArrowDownUp, Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { NoteSort } from "@/features/notes/types/note.types";
import { noteSortOptions } from "@/features/notes/utils/notes-search-params";

type NotesSortProps = {
  onSortChange: (sort: NoteSort) => void;
  sort: NoteSort;
};

const mobileSortLabels: Record<NoteSort, string> = {
  UPDATED_DESC: "Updated",
  UPDATED_ASC: "Oldest edit",
  CREATED_DESC: "Newest",
  CREATED_ASC: "Oldest",
  TITLE_ASC: "A–Z",
  TITLE_DESC: "Z–A",
};

export function NotesSort({ onSortChange, sort }: NotesSortProps) {
  const mobileLabel = mobileSortLabels[sort] ?? "Sort";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="h-11 min-w-0 flex-1 gap-2 bg-background px-3 sm:h-10 sm:flex-none">
          <ArrowDownUp aria-hidden="true" />
          <span className="truncate sm:hidden">{mobileLabel}</span>
          <span className="hidden sm:inline">Sort</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {noteSortOptions.map((option) => (
          <DropdownMenuItem key={option.value} onSelect={() => onSortChange(option.value)} className="justify-between gap-3">
            {option.label}
            {sort === option.value && <Check className="size-4 text-primary" aria-hidden="true" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
