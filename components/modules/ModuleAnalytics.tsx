"use client";

import { useMemo, useState } from "react";
import { TrendingUp, Eye, MousePointerClick, UserPlus, Phone, Plus } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/toast";
import { useData } from "@/lib/store/DataContext";
import type { LeadStatus } from "@/lib/types";

const STATUS: LeadStatus[] = ["Inquiry", "Viewing", "Negotiation", "Closed", "Lost"];
const STATUS_VARIANT: Record<LeadStatus, "default" | "accent" | "info" | "success" | "danger" | "muted"> = {
  Inquiry: "info",
  Viewing: "accent",
  Negotiation: "default",
  Closed: "success",
  Lost: "danger",
};

const CHART_COLORS = ["#f59e0b", "#3b82f6", "#10b981", "#ef4444"];

const performanceData = [
  { day: "Mon", reach: 1240, clicks: 180 },
  { day: "Tue", reach: 980, clicks: 142 },
  { day: "Wed", reach: 2100, clicks: 320 },
  { day: "Thu", reach: 1650, clicks: 251 },
  { day: "Fri", reach: 2400, clicks: 402 },
  { day: "Sat", reach: 3200, clicks: 510 },
  { day: "Sun", reach: 2800, clicks: 460 },
];

const funnelData = [
  { name: "Inquiry", value: 64 },
  { name: "Viewing", value: 28 },
  { name: "Negotiation", value: 12 },
  { name: "Closed", value: 5 },
];

export default function ModuleAnalytics() {
  const { toast } = useToast();
  const { leads, addLead, advanceLead } = useData();
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState({
    listingTitle: "",
    clientName: "",
    clientPhone: "",
    sourcePlatform: "WhatsApp",
    status: "Inquiry" as LeadStatus,
    notes: "",
  });

  const stats = useMemo(
    () => [
      { label: "Total Reach", value: "14,360", icon: Eye, delta: "+12%" },
      { label: "Engagement", value: "2,265", icon: MousePointerClick, delta: "+8%" },
      { label: "Leads Captured", value: String(leads.length), icon: UserPlus, delta: "+5" },
      { label: "Conversion", value: "6.4%", icon: TrendingUp, delta: "+0.8%" },
    ],
    [leads.length],
  );

  const advance = (id: string) => {
    advanceLead(id);
  };

  const saveLead = () => {
    if (!draft.clientName.trim() || !draft.listingTitle.trim()) {
      toast("error", "Missing fields", "Client name and listing title are required.");
      return;
    }
    addLead(draft);
    setModalOpen(false);
    setDraft({ listingTitle: "", clientName: "", clientPhone: "", sourcePlatform: "WhatsApp", status: "Inquiry", notes: "" });
    toast("success", "Lead added", "Lead pipeline updated.");
  };

  return (
    <div className="grid gap-6 p-6">
      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-ink-500">{s.label}</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-ink-800">{s.value}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-ink-100">
                  <Icon className="h-5 w-5 text-gold-400" strokeWidth={1.75} />
                </div>
              </div>
              <div className="mt-3">
                <Badge variant="success">{s.delta}</Badge>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Weekly Reach & Clicks</CardTitle>
            <CardDescription>Campaign performance across platforms.</CardDescription>
          </CardHeader>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={performanceData} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="day" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} width={40} />
                <Tooltip
                  contentStyle={{ background: "#18181b", border: "1px solid #27272a", borderRadius: 12 }}
                  labelStyle={{ color: "#d4d4d8" }}
                />
                <Bar dataKey="reach" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="clicks" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Lead Funnel</CardTitle>
            <CardDescription>Pipeline distribution.</CardDescription>
          </CardHeader>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={funnelData} dataKey="value" innerRadius={55} outerRadius={90} paddingAngle={3}>
                  {funnelData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: "#18181b", border: "1px solid #27272a", borderRadius: 12 }}
                  labelStyle={{ color: "#d4d4d8" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            {funnelData.map((f, i) => (
              <span key={f.name} className="flex items-center gap-1.5 text-xs text-ink-500">
                <span className="h-2 w-2 rounded-full" style={{ background: CHART_COLORS[i] }} />
                {f.name}
              </span>
            ))}
          </div>
        </Card>
      </div>

      {/* Lead pipeline */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Lead Tracker</CardTitle>
            <CardDescription>Convert inquiries into closed deals.</CardDescription>
          </div>
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> Add lead
          </Button>
        </CardHeader>
        {leads.length === 0 ? (
          <EmptyState
            icon={UserPlus}
            title="No leads yet"
            description="Capture inquiries from your campaigns to build the pipeline."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-200 text-xs uppercase tracking-wider text-ink-500">
                  <th className="px-5 py-3">Client</th>
                  <th className="px-2 py-3">Listing</th>
                  <th className="px-2 py-3">Source</th>
                  <th className="px-2 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr key={lead.id} className="border-b border-ink-200/60 last:border-0 hover:bg-ink-50">
                    <td className="px-5 py-3">
                      <p className="font-medium text-ink-700">{lead.clientName}</p>
                      <p className="flex items-center gap-1 text-xs text-ink-500">
                        <Phone className="h-3 w-3" /> {lead.clientPhone}
                      </p>
                    </td>
                    <td className="max-w-52 truncate px-2 py-3 text-ink-600">{lead.listingTitle}</td>
                    <td className="px-2 py-3">
                      <Badge variant="muted">{lead.sourcePlatform}</Badge>
                    </td>
                    <td className="px-2 py-3">
                      <Badge variant={STATUS_VARIANT[lead.status]}>{lead.status}</Badge>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => advance(lead.id)}
                        disabled={lead.status === "Closed" || lead.status === "Lost"}
                      >
                        Advance
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add lead"
        description="Capture a new inquiry in the pipeline."
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={saveLead}>Save lead</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Client name"
            value={draft.clientName}
            onChange={(e) => setDraft((prev) => ({ ...prev, clientName: e.target.value }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Phone"
              value={draft.clientPhone}
              onChange={(e) => setDraft((prev) => ({ ...prev, clientPhone: e.target.value }))}
            />
            <Select
              label="Source"
              value={draft.sourcePlatform}
              onChange={(e) => setDraft((prev) => ({ ...prev, sourcePlatform: e.target.value }))}
              options={["WhatsApp", "Instagram", "Facebook", "LinkedIn", "Walk-in"].map((p) => ({ value: p, label: p }))}
            />
          </div>
          <Input
            label="Listing title"
            value={draft.listingTitle}
            onChange={(e) => setDraft((prev) => ({ ...prev, listingTitle: e.target.value }))}
          />
          <Select
            label="Status"
            value={draft.status}
            onChange={(e) => setDraft((prev) => ({ ...prev, status: e.target.value as LeadStatus }))}
            options={STATUS.map((s) => ({ value: s, label: s }))}
          />
          <Textarea
            label="Notes"
            value={draft.notes}
            onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))}
            rows={3}
          />
        </div>
      </Modal>
    </div>
  );
}
