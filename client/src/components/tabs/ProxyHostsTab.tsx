import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Plus, Globe, Trash2, Edit2, Eye, Zap, ZapOff, ChevronDown, ChevronRight, Copy, Wifi, Server, Lock } from "lucide-react";
import type { ProxyHost, Certificate } from "@shared/schema";



function proxyFetch(path: string, opts?: RequestInit) {
  return fetch(path, { credentials: "include", ...opts });
}

export default function ProxyHostsTab() {
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [editHost, setEditHost] = useState<ProxyHost | null>(null);
  const [viewConfig, setViewConfig] = useState<{ host: ProxyHost; config: string } | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const { data: hosts = [], isLoading } = useQuery<ProxyHost[]>({
    queryKey: ["/api/hosts"],
    queryFn: () => proxyFetch("/api/hosts").then(r => r.json()),
    refetchInterval: 8000,
  });

  const { data: certs = [] } = useQuery<Certificate[]>({
    queryKey: ["/api/certs"],
    queryFn: () => proxyFetch("/api/certs").then(r => r.json()),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => proxyFetch(`/api/hosts/${id}`, { method: "DELETE" }).then(r => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hosts"] });
      toast({ title: "Host deleted" });
    },
    onError: () => toast({ title: "Delete failed", variant: "destructive" }),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, enable }: { id: number; enable: boolean }) =>
      proxyFetch(`/api/hosts/${id}/${enable ? "enable" : "disable"}`, { method: "POST" }).then(r => r.json()),
    onSuccess: (data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["/api/hosts"] });
      toast({
        title: vars.enable ? "Host enabled" : "Host disabled",
        description: data.nginx_message ? `nginx: ${data.nginx_message}` : undefined,
      });
    },
    onError: () => toast({ title: "Failed to toggle host", variant: "destructive" }),
  });

  const fetchConfig = async (host: ProxyHost) => {
    const r = await proxyFetch(`/api/hosts/${host.id}/config`);
    const data = await r.json();
    setViewConfig({ host, config: data.config });
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-16 rounded-xl bg-muted/40 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold">Proxy Hosts</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {hosts.length} host{hosts.length !== 1 ? "s" : ""} · {hosts.filter(h => h.enabled).length} enabled
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => { setEditHost(null); setShowForm(true); }}
          data-testid="button-add-host"
          className="gap-1.5"
        >
          <Plus size={14} />
          Add Host
        </Button>
      </div>

      {/* Empty state */}
      {hosts.length === 0 && (
        <Card className="py-16 flex flex-col items-center gap-3 text-center">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
            <Globe size={20} className="text-primary" />
          </div>
          <div>
            <p className="font-medium">No proxy hosts yet</p>
            <p className="text-sm text-muted-foreground mt-1 max-w-xs">
              Add your first proxy host to start routing traffic through nginx.
            </p>
          </div>
          <Button size="sm" onClick={() => { setEditHost(null); setShowForm(true); }} className="mt-1 gap-1.5">
            <Plus size={13} /> Add Host
          </Button>
        </Card>
      )}

      {/* Host list */}
      <div className="space-y-2">
        {hosts.map(host => (
          <HostCard
            key={host.id}
            host={host}
            expanded={expandedId === host.id}
            onToggleExpand={() => setExpandedId(expandedId === host.id ? null : host.id)}
            onEdit={() => { setEditHost(host); setShowForm(true); }}
            onDelete={() => deleteMutation.mutate(host.id)}
            onToggle={enable => toggleMutation.mutate({ id: host.id, enable })}
            onViewConfig={() => fetchConfig(host)}
            deleting={deleteMutation.isPending}
            toggling={toggleMutation.isPending}
          />
        ))}
      </div>

      {/* Add/Edit form */}
      <HostFormDialog
        open={showForm}
        onClose={() => setShowForm(false)}
        editHost={editHost}
        certs={certs}
      />

      {/* Config viewer */}
      <Dialog open={!!viewConfig} onOpenChange={() => setViewConfig(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm">
              <Globe size={14} />
              {viewConfig?.host.domain} — nginx config
            </DialogTitle>
            <DialogDescription className="text-xs">Generated config for sites-available</DialogDescription>
          </DialogHeader>
          <div className="relative">
            <pre className="bg-muted/60 rounded-lg p-4 text-xs font-mono overflow-auto max-h-96 whitespace-pre-wrap">
              {viewConfig?.config}
            </pre>
            <Button
              size="icon"
              variant="ghost"
              className="absolute top-2 right-2 h-7 w-7"
              onClick={() => {
                navigator.clipboard.writeText(viewConfig?.config || "");
                toast({ title: "Copied to clipboard" });
              }}
            >
              <Copy size={12} />
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function HostCard({
  host, expanded, onToggleExpand, onEdit, onDelete, onToggle, onViewConfig, deleting, toggling,
}: {
  host: ProxyHost;
  expanded: boolean;
  onToggleExpand: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: (enable: boolean) => void;
  onViewConfig: () => void;
  deleting: boolean;
  toggling: boolean;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3">
        {/* Status dot */}
        <div className={`w-2 h-2 rounded-full flex-shrink-0 ${host.enabled ? "bg-emerald-500" : "bg-muted-foreground/40"}`} />

        {/* Domain + dest */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-sm font-medium truncate">{host.domain}</span>
            {/* Feature pills */}
            {host.websockets && (
              <Badge variant="secondary" className="text-xs px-1.5 py-0 gap-1">
                <Wifi size={9} />WS
              </Badge>
            )}
            {host.tcp_forward && (
              <Badge variant="secondary" className="text-xs px-1.5 py-0 gap-1">
                <Server size={9} />TCP
              </Badge>
            )}
            {host.ssl_mode === "letsencrypt" && (
              <Badge variant="secondary" className="text-xs px-1.5 py-0 gap-1 text-emerald-600 dark:text-emerald-400">
                <Lock size={9} />SSL
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="text-xs text-muted-foreground font-mono">
              {host.forward_scheme}://{host.dest_host}:{host.dest_port}
            </span>
          </div>
        </div>

        {/* Enable toggle */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <Switch
            checked={host.enabled}
            onCheckedChange={v => onToggle(v)}
            disabled={toggling}
            data-testid={`switch-host-${host.id}`}
            className="scale-90"
          />
          <span className={`text-xs hidden sm:block ${host.enabled ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>
            {host.enabled ? "On" : "Off"}
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onViewConfig} data-testid={`button-config-${host.id}`}>
            <Eye size={13} />
          </Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onEdit} data-testid={`button-edit-${host.id}`}>
            <Edit2 size={13} />
          </Button>
          <Button
            size="icon" variant="ghost"
            className="h-7 w-7 text-destructive hover:text-destructive"
            onClick={onDelete}
            disabled={deleting}
            data-testid={`button-delete-${host.id}`}
          >
            <Trash2 size={13} />
          </Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onToggleExpand}>
            {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
          </Button>
        </div>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div className="border-t border-border px-4 py-3 bg-muted/20 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <InfoItem label="SSL Mode" value={host.ssl_mode} />
          <InfoItem label="Forward Scheme" value={host.forward_scheme} />
          <InfoItem label="WebSockets" value={host.websockets ? "Yes" : "No"} />
          <InfoItem label="TCP Forward" value={host.tcp_forward ? `Yes (port ${host.tcp_port})` : "No"} />
          {host.notes && <div className="col-span-2 sm:col-span-4"><InfoItem label="Notes" value={host.notes} /></div>}
          <div className="col-span-2 sm:col-span-4">
            <InfoItem label="Created" value={new Date(host.created_at).toLocaleString()} />
          </div>
        </div>
      )}
    </Card>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-xs font-medium mt-0.5">{value}</p>
    </div>
  );
}

// ─── Host Form Dialog ─────────────────────────────────────────────────────────
function HostFormDialog({
  open, onClose, editHost, certs,
}: {
  open: boolean;
  onClose: () => void;
  editHost: ProxyHost | null;
  certs: Certificate[];
}) {
  const { toast } = useToast();
  const isEdit = !!editHost;

  const [domain, setDomain] = useState(editHost?.domain ?? "");
  const [destHost, setDestHost] = useState(editHost?.dest_host ?? "");
  const [destPort, setDestPort] = useState(String(editHost?.dest_port ?? "80"));
  const [fwdScheme, setFwdScheme] = useState<"http" | "https">(editHost?.forward_scheme ?? "http");
  const [sslMode, setSslMode] = useState<"http" | "letsencrypt" | "custom">(editHost?.ssl_mode ?? "http");
  const [certId, setCertId] = useState(String(editHost?.cert_id ?? ""));
  const [ws, setWs] = useState(editHost?.websockets ?? false);
  const [tcp, setTcp] = useState(editHost?.tcp_forward ?? false);
  const [tcpPort, setTcpPort] = useState(String(editHost?.tcp_port ?? ""));
  const [notes, setNotes] = useState(editHost?.notes ?? "");

  // Reset when opening
  const handleOpen = (o: boolean) => {
    if (o && editHost) {
      setDomain(editHost.domain);
      setDestHost(editHost.dest_host);
      setDestPort(String(editHost.dest_port));
      setFwdScheme(editHost.forward_scheme);
      setSslMode(editHost.ssl_mode);
      setCertId(String(editHost.cert_id ?? ""));
      setWs(editHost.websockets);
      setTcp(editHost.tcp_forward);
      setTcpPort(String(editHost.tcp_port ?? ""));
      setNotes(editHost.notes);
    } else if (o && !editHost) {
      setDomain(""); setDestHost(""); setDestPort("80");
      setFwdScheme("http"); setSslMode("http"); setCertId("");
      setWs(false); setTcp(false); setTcpPort(""); setNotes("");
    }
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const body = {
        domain, dest_host: destHost, dest_port: parseInt(destPort),
        forward_scheme: fwdScheme, ssl_mode: sslMode,
        cert_id: certId ? parseInt(certId) : null,
        websockets: ws, tcp_forward: tcp,
        tcp_port: tcpPort ? parseInt(tcpPort) : null,
        notes,
      };
      if (isEdit) {
        return proxyFetch(`/api/hosts/${editHost!.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }).then(r => r.json());
      }
      return proxyFetch("/api/hosts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }).then(async r => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Failed");
        return d;
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hosts"] });
      toast({ title: isEdit ? "Host updated" : "Host created" });
      onClose();
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  function proxyFetch(path: string, opts?: RequestInit) {
    return fetch(path, { credentials: "include", ...opts });
  }

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose(); handleOpen(v); }}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-sm font-semibold flex items-center gap-2">
            <Globe size={14} />
            {isEdit ? "Edit Proxy Host" : "Add Proxy Host"}
          </DialogTitle>
          <DialogDescription className="text-xs">Configure nginx reverse proxy settings</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* Domain */}
          <div className="space-y-1.5">
            <Label className="text-xs">Domain Name</Label>
            <Input
              placeholder="example.com"
              value={domain}
              onChange={e => setDomain(e.target.value)}
              data-testid="input-domain"
              className="font-mono text-sm"
            />
          </div>

          {/* Destination */}
          <div className="space-y-1.5">
            <Label className="text-xs">Destination</Label>
            <div className="flex gap-2">
              <Select value={fwdScheme} onValueChange={v => setFwdScheme(v as any)}>
                <SelectTrigger className="w-24 text-xs" data-testid="select-scheme">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="http">http</SelectItem>
                  <SelectItem value="https">https</SelectItem>
                </SelectContent>
              </Select>
              <Input
                placeholder="10.0.0.1"
                value={destHost}
                onChange={e => setDestHost(e.target.value)}
                data-testid="input-dest-host"
                className="flex-1 font-mono text-sm"
              />
              <Input
                placeholder="8080"
                value={destPort}
                onChange={e => setDestPort(e.target.value)}
                data-testid="input-dest-port"
                className="w-20 font-mono text-sm"
                type="number"
              />
            </div>
          </div>

          {/* SSL */}
          <div className="space-y-1.5">
            <Label className="text-xs">SSL / HTTPS</Label>
            <Select value={sslMode} onValueChange={v => setSslMode(v as any)}>
              <SelectTrigger className="text-xs" data-testid="select-ssl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="http">HTTP Only (no SSL)</SelectItem>
                <SelectItem value="letsencrypt">Let's Encrypt (HTTPS)</SelectItem>
                <SelectItem value="custom">Custom Certificate</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Cert picker (custom only) */}
          {sslMode === "custom" && (
            <div className="space-y-1.5">
              <Label className="text-xs">Certificate</Label>
              <Select value={certId} onValueChange={setCertId}>
                <SelectTrigger className="text-xs" data-testid="select-cert">
                  <SelectValue placeholder="Select certificate" />
                </SelectTrigger>
                <SelectContent>
                  {certs.filter(c => c.status === "active").map(c => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.domain} ({c.provider})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Toggles */}
          <div className="grid grid-cols-2 gap-4 p-3 bg-muted/30 rounded-lg">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium">WebSockets</p>
                <p className="text-xs text-muted-foreground">Upgrade support</p>
              </div>
              <Switch checked={ws} onCheckedChange={setWs} data-testid="switch-ws" className="scale-90" />
            </div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium">TCP Forward</p>
                <p className="text-xs text-muted-foreground">Raw TCP proxy</p>
              </div>
              <Switch checked={tcp} onCheckedChange={setTcp} data-testid="switch-tcp" className="scale-90" />
            </div>
          </div>

          {/* TCP port */}
          {tcp && (
            <div className="space-y-1.5">
              <Label className="text-xs">TCP Port</Label>
              <Input
                placeholder="9000"
                value={tcpPort}
                onChange={e => setTcpPort(e.target.value)}
                data-testid="input-tcp-port"
                type="number"
                className="font-mono text-sm"
              />
              <p className="text-xs text-muted-foreground">
                TCP forward config is added as a comment in the nginx file (requires stream module).
              </p>
            </div>
          )}

          {/* Notes */}
          <div className="space-y-1.5">
            <Label className="text-xs">Notes (optional)</Label>
            <Textarea
              placeholder="Internal notes..."
              value={notes}
              onChange={e => setNotes(e.target.value)}
              data-testid="input-notes"
              className="text-xs resize-none"
              rows={2}
            />
          </div>

          <div className="flex gap-2 pt-1">
            <Button variant="outline" onClick={onClose} className="flex-1 text-sm">
              Cancel
            </Button>
            <Button
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending || !domain || !destHost || !destPort}
              className="flex-1 text-sm"
              data-testid="button-save-host"
            >
              {saveMutation.isPending ? "Saving..." : isEdit ? "Update Host" : "Create Host"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
