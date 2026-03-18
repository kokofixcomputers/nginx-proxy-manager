import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Shield, Trash2, RefreshCw, AlertCircle, CheckCircle2, Clock, ChevronRight, ChevronDown } from "lucide-react";
import type { Certificate } from "@shared/schema";


function proxyFetch(path: string, opts?: RequestInit) {
  return fetch(path, { credentials: "include", ...opts });
}

function statusBadge(status: Certificate["status"]) {
  switch (status) {
    case "active": return <Badge className="text-xs gap-1 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"><CheckCircle2 size={9} />Active</Badge>;
    case "simulated": return <Badge className="text-xs gap-1 bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/20"><CheckCircle2 size={9} />Dev Mode</Badge>;
    case "pending": return <Badge className="text-xs gap-1 bg-yellow-500/15 text-yellow-600 dark:text-yellow-400 border-yellow-500/20"><Clock size={9} />Pending</Badge>;
    case "error": return <Badge className="text-xs gap-1 bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/20"><AlertCircle size={9} />Error</Badge>;
    case "timeout": return <Badge className="text-xs gap-1 bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/20"><AlertCircle size={9} />Timeout</Badge>;
    default: return <Badge variant="secondary" className="text-xs">{status}</Badge>;
  }
}

export default function CertificatesTab() {
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const { data: certs = [], isLoading } = useQuery<Certificate[]>({
    queryKey: ["/api/certs"],
    queryFn: () => proxyFetch("/api/certs").then(r => r.json()),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => proxyFetch(`/api/certs/${id}`, { method: "DELETE" }).then(r => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/certs"] });
      toast({ title: "Certificate deleted" });
    },
    onError: () => toast({ title: "Delete failed", variant: "destructive" }),
  });

  const renewMutation = useMutation({
    mutationFn: (id: number) => proxyFetch(`/api/certs/${id}/renew`, { method: "POST" }).then(r => r.json()),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/certs"] });
      toast({ title: data.status === "active" ? "Certificate renewed" : "Renewal result", description: data.error_message });
    },
    onError: () => toast({ title: "Renewal failed", variant: "destructive" }),
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-3">
        {[...Array(2)].map((_, i) => <div key={i} className="h-16 rounded-xl bg-muted/40 animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold">Certificates</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {certs.length} cert{certs.length !== 1 ? "s" : ""} · {certs.filter(c => c.status === "active" || c.status === "simulated").length} active
          </p>
        </div>
        <Button size="sm" onClick={() => setShowForm(true)} data-testid="button-add-cert" className="gap-1.5">
          <Plus size={14} />
          Add Certificate
        </Button>
      </div>

      {certs.length === 0 && (
        <Card className="py-16 flex flex-col items-center gap-3 text-center">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
            <Shield size={20} className="text-primary" />
          </div>
          <div>
            <p className="font-medium">No certificates yet</p>
            <p className="text-sm text-muted-foreground mt-1 max-w-xs">
              Add a Let's Encrypt or custom certificate to enable HTTPS on your proxy hosts.
            </p>
          </div>
          <Button size="sm" onClick={() => setShowForm(true)} className="mt-1 gap-1.5">
            <Plus size={13} /> Add Certificate
          </Button>
        </Card>
      )}

      <div className="space-y-2">
        {certs.map(cert => (
          <Card key={cert.id} className="overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3">
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                cert.status === "active" || cert.status === "simulated" ? "bg-emerald-500" : "bg-muted-foreground/40"
              }`} />

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-sm font-medium">{cert.domain}</span>
                  {statusBadge(cert.status)}
                  <Badge variant="outline" className="text-xs capitalize">{cert.provider}</Badge>
                </div>
                <div className="flex items-center gap-3 mt-0.5">
                  {cert.email && <span className="text-xs text-muted-foreground">{cert.email}</span>}
                  {cert.expires_at && (
                    <span className="text-xs text-muted-foreground">Expires: {cert.expires_at}</span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1">
                {cert.provider === "letsencrypt" && (
                  <Button
                    size="icon" variant="ghost" className="h-7 w-7"
                    onClick={() => renewMutation.mutate(cert.id)}
                    disabled={renewMutation.isPending}
                    data-testid={`button-renew-${cert.id}`}
                  >
                    <RefreshCw size={13} className={renewMutation.isPending ? "animate-spin" : ""} />
                  </Button>
                )}
                <Button
                  size="icon" variant="ghost"
                  className="h-7 w-7 text-destructive hover:text-destructive"
                  onClick={() => deleteMutation.mutate(cert.id)}
                  disabled={deleteMutation.isPending}
                  data-testid={`button-delete-cert-${cert.id}`}
                >
                  <Trash2 size={13} />
                </Button>
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setExpandedId(expandedId === cert.id ? null : cert.id)}>
                  {expandedId === cert.id ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                </Button>
              </div>
            </div>

            {expandedId === cert.id && (
              <div className="border-t border-border px-4 py-3 bg-muted/20 grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div><p className="text-xs text-muted-foreground">Provider</p><p className="text-xs font-medium capitalize">{cert.provider}</p></div>
                <div><p className="text-xs text-muted-foreground">Status</p><p className="text-xs font-medium capitalize">{cert.status}</p></div>
                <div><p className="text-xs text-muted-foreground">Created</p><p className="text-xs font-medium">{new Date(cert.created_at).toLocaleDateString()}</p></div>
                {cert.error_message && (
                  <div className="col-span-2 sm:col-span-3">
                    <p className="text-xs text-muted-foreground">Message</p>
                    <p className="text-xs font-mono text-yellow-600 dark:text-yellow-400 mt-0.5">{cert.error_message}</p>
                  </div>
                )}
                {cert.notes && <div className="col-span-2 sm:col-span-3"><p className="text-xs text-muted-foreground">Notes</p><p className="text-xs font-medium">{cert.notes}</p></div>}
              </div>
            )}
          </Card>
        ))}
      </div>

      <CertFormDialog open={showForm} onClose={() => setShowForm(false)} />
    </div>
  );
}

function CertFormDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const [provider, setProvider] = useState<"letsencrypt" | "custom">("letsencrypt");
  const [domain, setDomain] = useState("");
  const [email, setEmail] = useState("");
  const [certPem, setCertPem] = useState("");
  const [keyPem, setKeyPem] = useState("");
  const [notes, setNotes] = useState("");

  const saveMutation = useMutation({
    mutationFn: async () => {
      const body: any = { provider, domain, email, notes };
      if (provider === "custom") { body.cert = certPem; body.key = keyPem; }
      const r = await proxyFetch("/api/certs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Failed");
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/certs"] });
      const msgs: Record<string, string> = {
        active: "Certificate issued successfully",
        simulated: "Saved (certbot not available in dev mode)",
        error: `Error: ${data.error_message}`,
        pending: "Saved as pending",
      };
      toast({ title: msgs[data.status] ?? "Certificate saved" });
      onClose();
      setDomain(""); setEmail(""); setCertPem(""); setKeyPem(""); setNotes("");
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose(); }}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-sm font-semibold flex items-center gap-2">
            <Shield size={14} />
            Add Certificate
          </DialogTitle>
          <DialogDescription className="text-xs">Issue a Let's Encrypt cert or upload a custom one</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label className="text-xs">Provider</Label>
            <Select value={provider} onValueChange={v => setProvider(v as any)}>
              <SelectTrigger className="text-xs" data-testid="select-cert-provider">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="letsencrypt">Let's Encrypt (auto-issue via certbot)</SelectItem>
                <SelectItem value="custom">Custom Certificate (paste PEM)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Domain</Label>
            <Input
              placeholder="example.com"
              value={domain}
              onChange={e => setDomain(e.target.value)}
              className="font-mono text-sm"
              data-testid="input-cert-domain"
            />
          </div>

          {provider === "letsencrypt" && (
            <div className="space-y-1.5">
              <Label className="text-xs">Email (for Let's Encrypt)</Label>
              <Input
                placeholder="admin@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                type="email"
                data-testid="input-cert-email"
              />
            </div>
          )}

          {provider === "custom" && (
            <>
              <div className="space-y-1.5">
                <Label className="text-xs">Certificate (PEM)</Label>
                <Textarea
                  placeholder="-----BEGIN CERTIFICATE-----&#10;...&#10;-----END CERTIFICATE-----"
                  value={certPem}
                  onChange={e => setCertPem(e.target.value)}
                  className="font-mono text-xs resize-none"
                  rows={5}
                  data-testid="input-cert-pem"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Private Key (PEM)</Label>
                <Textarea
                  placeholder="-----BEGIN PRIVATE KEY-----&#10;...&#10;-----END PRIVATE KEY-----"
                  value={keyPem}
                  onChange={e => setKeyPem(e.target.value)}
                  className="font-mono text-xs resize-none"
                  rows={5}
                  data-testid="input-key-pem"
                />
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs">Notes (optional)</Label>
            <Textarea
              placeholder="..."
              value={notes}
              onChange={e => setNotes(e.target.value)}
              className="text-xs resize-none"
              rows={2}
              data-testid="input-cert-notes"
            />
          </div>

          {provider === "letsencrypt" && (
            <p className="text-xs text-muted-foreground bg-muted/40 rounded-lg p-3">
              Certbot will run <code className="font-mono">certbot certonly --standalone</code> to issue the certificate. Port 80 must be accessible. In dev mode (no certbot), the cert is saved as "simulated".
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <Button variant="outline" onClick={onClose} className="flex-1 text-sm">Cancel</Button>
            <Button
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending || !domain || (provider === "letsencrypt" && !email)}
              className="flex-1 text-sm"
              data-testid="button-save-cert"
            >
              {saveMutation.isPending ? "Issuing..." : provider === "letsencrypt" ? "Issue Certificate" : "Save Certificate"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
