import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { RefreshCw, CheckCircle2, XCircle, Terminal, FolderOpen, Info } from "lucide-react";
import type { NginxInfo } from "@shared/schema";


function proxyFetch(path: string, opts?: RequestInit) {
  return fetch(path, { credentials: "include", ...opts });
}

export default function SettingsTab() {
  const { toast } = useToast();

  const { data: nginxInfo, isLoading, refetch } = useQuery<NginxInfo>({
    queryKey: ["/api/system/nginx"],
    queryFn: () => proxyFetch("/api/system/nginx").then(r => r.json()),
  });

  const reloadMutation = useMutation({
    mutationFn: () => proxyFetch("/api/system/reload", { method: "POST" }).then(r => r.json()),
    onSuccess: (data) => {
      toast({
        title: data.ok ? "nginx reloaded" : "Reload failed",
        description: data.message,
        variant: data.ok ? "default" : "destructive",
      });
      refetch();
    },
    onError: () => toast({ title: "Failed to reload nginx", variant: "destructive" }),
  });

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-5">
      <div>
        <h2 className="text-base font-semibold">Settings</h2>
        <p className="text-xs text-muted-foreground mt-0.5">System status and nginx management</p>
      </div>

      {/* nginx status card */}
      <Card className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal size={15} className="text-muted-foreground" />
            <span className="text-sm font-medium">nginx Status</span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => reloadMutation.mutate()}
            disabled={reloadMutation.isPending}
            data-testid="button-reload-nginx"
            className="gap-1.5 h-7 text-xs"
          >
            <RefreshCw size={11} className={reloadMutation.isPending ? "animate-spin" : ""} />
            Reload nginx
          </Button>
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {[...Array(3)].map((_, i) => <div key={i} className="h-5 bg-muted/40 rounded animate-pulse" />)}
          </div>
        ) : nginxInfo ? (
          <div className="space-y-3">
            <StatusRow
              label="nginx Available"
              value={nginxInfo.available ? "Installed" : "Not found"}
              ok={nginxInfo.available}
            />
            {nginxInfo.available && (
              <>
                <StatusRow
                  label="Version"
                  value={nginxInfo.version}
                  ok={true}
                  mono
                />
                <StatusRow
                  label="Config Test"
                  value={nginxInfo.config_test ? "Pass" : "Fail"}
                  ok={nginxInfo.config_test}
                />
              </>
            )}
            {!nginxInfo.available && (
              <div className="bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 rounded-lg p-3 text-xs">
                nginx is not installed or not in PATH. Configs are still generated in the data directory.
                Install nginx and ensure it's in your system PATH for live reloading.
              </div>
            )}
          </div>
        ) : null}
      </Card>

      {/* Paths card */}
      <Card className="p-4 space-y-3">
        <div className="flex items-center gap-2">
          <FolderOpen size={15} className="text-muted-foreground" />
          <span className="text-sm font-medium">Config Paths</span>
        </div>
        {nginxInfo && (
          <div className="space-y-2">
            <PathRow label="sites-available" path={nginxInfo.sites_available} />
            <PathRow label="sites-enabled" path={nginxInfo.sites_enabled} />
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          In production, update the paths in <code className="font-mono text-xs">backend/main.py</code> to point to your real nginx config directories (e.g. <code className="font-mono">/etc/nginx/sites-available</code>).
        </p>
      </Card>

      {/* Info card */}
      <Card className="p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Info size={15} className="text-muted-foreground" />
          <span className="text-sm font-medium">About</span>
        </div>
        <div className="space-y-1.5 text-xs text-muted-foreground">
          <p>
            <strong className="text-foreground">Nginx Proxy Manager</strong> — a self-hosted reverse proxy manager built with React + TypeScript + Vite (frontend) and Python Flask (backend).
          </p>
          <p>Features: HTTP/HTTPS proxying, WebSocket upgrade support, raw TCP forward config, Let's Encrypt certificate issuance via certbot, custom certificate upload, enable/disable via sites-enabled symlinks.</p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {["React", "TypeScript", "Vite", "Flask", "nginx", "certbot"].map(t => (
              <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}

function StatusRow({ label, value, ok, mono }: { label: string; value: string; ok: boolean; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="flex items-center gap-1.5">
        {ok
          ? <CheckCircle2 size={12} className="text-emerald-500" />
          : <XCircle size={12} className="text-destructive" />
        }
        <span className={`text-xs font-medium ${mono ? "font-mono" : ""}`}>{value}</span>
      </div>
    </div>
  );
}

function PathRow({ label, path }: { label: string; path: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <code className="text-xs font-mono text-foreground/80 break-all">{path}</code>
    </div>
  );
}
