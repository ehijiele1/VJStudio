"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDays, Plus, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/toast";
import { useData } from "@/lib/store/DataContext";
import { cn } from "@/lib/utils";
import type { ScheduledPost } from "@/lib/types";

const PLATFORMS = ["LinkedIn", "Instagram", "Facebook", "WhatsApp Status"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function ModuleContentCalendar() {
  const { toast } = useToast();
  const { scheduledPosts, addScheduledPost, deleteScheduledPost } = useData();
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<Omit<ScheduledPost, "id" | "workspaceId" | "createdById" | "createdAt">>({
    date: new Date().toISOString().slice(0, 10),
    platform: "Instagram",
    caption: "",
  });

  const grid = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [cursor]);

  const monthLabel = cursor.toLocaleDateString("en-NG", { month: "long", year: "numeric" });

  const shiftMonth = (dir: -1 | 1) => {
    setCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() + dir, 1));
  };

  const savePost = async () => {
    if (!draft.caption.trim()) {
      toast("error", "Caption required", "Add a caption before scheduling.");
      return;
    }
    try {
      await addScheduledPost(draft);
      setModalOpen(false);
      setDraft({ ...draft, caption: "" });
      toast("success", "Post scheduled", `${draft.platform} Â· ${draft.date}`);
    } catch (err) {
      toast("error", "Schedule failed", err instanceof Error ? err.message : "Please try again.");
    }
  };

  const deletePost = async (id: string) => {
    await deleteScheduledPost(id);
    toast("info", "Post removed");
  };

  const dateKey = (d: number | null) => (d ? new Date(cursor.getFullYear(), cursor.getMonth(), d).toISOString().slice(0, 10) : null);

  return (
    <div className="grid gap-6 p-6">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Content Calendar</CardTitle>
            <CardDescription>Plan posts across your social channels.</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon-sm" onClick={() => shiftMonth(-1)} aria-label="Previous month">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="min-w-40 text-center text-sm font-semibold text-ink-700">{monthLabel}</span>
            <Button variant="ghost" size="icon-sm" onClick={() => shiftMonth(1)} aria-label="Next month">
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" /> Schedule
            </Button>
          </div>
        </CardHeader>

        <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-ink-200 bg-ink-200">
          {WEEKDAYS.map((day) => (
            <div key={day} className="bg-ink-0 px-2 py-2 text-center text-xs font-medium uppercase tracking-wider text-ink-500">
              {day}
            </div>
          ))}
          {grid.map((day, i) => {
            const key = dateKey(day);
            const dayPosts = key ? scheduledPosts.filter((p) => p.date === key) : [];
            return (
              <button
                key={i}
                onClick={() => {
                  if (!key) return;
                  setDraft((prev) => ({ ...prev, date: key }));
                  setModalOpen(true);
                }}
                className={cn(
                  "flex min-h-24 flex-col items-stretch gap-1 bg-ink-0 p-1.5 text-left transition-colors hover:bg-ink-50",
                  !day && "cursor-default hover:bg-ink-0",
                )}
              >
                <span className={cn("px-1 text-xs", day ? "text-ink-600" : "text-ink-300")}>
                  {day ?? ""}
                </span>
                <AnimatePresence>
                  {dayPosts.map((p) => (
                    <motion.span
                      key={p.id}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className="group flex items-center justify-between gap-1 rounded bg-gold-500/15 px-1.5 py-1 text-[10px] text-gold-400"
                    >
                      <span className="truncate">{p.platform}</span>
                      <Trash2
                        className="h-3 w-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                        onClick={(e) => {
                          e.stopPropagation();
                          deletePost(p.id);
                        }}
                      />
                    </motion.span>
                  ))}
                </AnimatePresence>
              </button>
            );
          })}
        </div>
      </Card>

      {scheduledPosts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Posts</CardTitle>
            <CardDescription>{scheduledPosts.length} scheduled</CardDescription>
          </CardHeader>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[...scheduledPosts]
              .sort((a, b) => a.date.localeCompare(b.date))
              .map((p) => (
                <div key={p.id} className="rounded-xl border border-ink-200 bg-ink-50 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="accent">{p.platform}</Badge>
                    <span className="flex items-center gap-1 text-xs text-ink-500">
                      <CalendarDays className="h-3.5 w-3.5" /> {p.date}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-ink-600">{p.caption}</p>
                </div>
              ))}
          </div>
        </Card>
      )}

      {scheduledPosts.length === 0 && (
        <EmptyState
          icon={CalendarDays}
          title="No posts scheduled"
          description="Pick a day and schedule your first post."
          action={
            <Button onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" /> Schedule a post
            </Button>
          }
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Schedule post"
        description={`Platform Â· ${draft.date}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={savePost}>Schedule</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select
            label="Platform"
            value={draft.platform}
            onChange={(e) => setDraft((prev) => ({ ...prev, platform: e.target.value }))}
            options={PLATFORMS.map((p) => ({ value: p, label: p }))}
          />
          <Input
            label="Date"
            type="date"
            value={draft.date}
            onChange={(e) => setDraft((prev) => ({ ...prev, date: e.target.value }))}
          />
          <Textarea
            label="Caption"
            value={draft.caption}
            onChange={(e) => setDraft((prev) => ({ ...prev, caption: e.target.value }))}
            placeholder="Paste or write the post caption..."
            rows={4}
          />
        </div>
      </Modal>
    </div>
  );
}
