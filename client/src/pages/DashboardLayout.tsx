import { useState } from "react";
import { useLocation } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { useAuth } from "@/components/AuthProvider";
import { useTheme } from "@/components/ThemeProvider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import ProxyHostsTab from "@/components/tabs/ProxyHostsTab";
import CertificatesTab from "@/components/tabs/CertificatesTab";
import SettingsTab from "@/components/tabs/SettingsTab";
import { Server, Shield, Settings, Moon, Sun, LogOut, Activity, Globe } from "lucide-react";
import type { ProxyHost, Certificate } from "@shared/schema";

type Tab = "hosts" | "certs" | "settings";

export default function DashboardLayout() {
  const [location, navigate] = useHashLocation();
  const { username, logout } = useAuth();
  const { theme, toggle } = useTheme();

  const activeTab: Tab =
    location.includes("/certs") ? "certs" :
    location.includes("/settings") ? "settings" :
    "hosts";

  const { data: hosts = [] } = useQuery<ProxyHost[]>({
    queryKey: ["/api/hosts"],
    queryFn: () => apiRequest("GET", "/api/hosts").then(r => r.json()),
    refetchInterval: 10000,
  });
  const { data: certs = [] } = useQuery<Certificate[]>({
    queryKey: ["/api/certs"],
    queryFn: () => apiRequest("GET", "/api/certs").then(r => r.json()),
  });

  const enabledCount = hosts.filter(h => h.enabled).length;
  const activeCerts = certs.filter(c => c.status === "active" || c.status === "simulated").length;

  const navItems: { tab: Tab; label: string; icon: any; path: string; count?: number }[] = [
    { tab: "hosts", label: "Proxy Hosts", icon: Globe, path: "/hosts", count: hosts.length },
    { tab: "certs", label: "Certificates", icon: Shield, path: "/certs", count: certs.length },
    { tab: "settings", label: "Settings", icon: Settings, path: "/settings" },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top nav */}
      <header className="h-14 border-b border-border bg-card/60 backdrop-blur sticky top-0 z-40 flex items-center px-4 gap-4">
        {/* Logo */}
        <div className="flex items-center gap-2.5 mr-2">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
            <svg viewBox="0 0 32 32" width="20" height="20" fill="none">
              <rect x="2" y="14" width="5" height="14" rx="1.5" fill="hsl(var(--primary))" />
              <rect x="9" y="8" width="5" height="20" rx="1.5" fill="hsl(var(--primary))" opacity="0.7" />
              <rect x="16" y="4" width="5" height="24" rx="1.5" fill="hsl(var(--primary))" opacity="0.45" />
              <rect x="23" y="10" width="5" height="18" rx="1.5" fill="hsl(var(--primary))" opacity="0.6" />
              <path d="M2 24 Q8 18 13.5 20 Q19 22 28 14" stroke="hsl(var(--primary))" strokeWidth="1.5" strokeLinecap="round" fill="none"/>
            </svg>
          </div>
          <span className="font-semibold text-sm tracking-tight hidden sm:block">NPM</span>
        </div>

        {/* Pill nav tabs */}
        <nav className="flex items-center gap-1 bg-muted/50 rounded-full px-1 py-1">
          {navItems.map(({ tab, label, icon: Icon, path, count }) => (
            <button
              key={tab}
              data-testid={`nav-${tab}`}
              onClick={() => navigate(path)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium transition-all duration-150 ${
                activeTab === tab
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon size={13} />
              <span className="hidden sm:inline">{label}</span>
              {count !== undefined && count > 0 && (
                <span className={`text-xs px-1.5 py-0 rounded-full font-medium ${
                  activeTab === tab ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                }`}>
                  {count}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Status chips */}
        <div className="hidden md:flex items-center gap-2 ml-2">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Activity size={11} />
            <span>{enabledCount} active</span>
          </div>
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Right controls */}
        <div className="flex items-center gap-2">
          <Button size="icon" variant="ghost" onClick={toggle} data-testid="button-theme" className="h-8 w-8">
            {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
          </Button>
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground border border-border rounded-full px-2.5 py-1">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            {username}
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => logout()}
            data-testid="button-logout"
            className="h-8 text-xs gap-1.5"
          >
            <LogOut size={13} />
            <span className="hidden sm:inline">Logout</span>
          </Button>
        </div>
      </header>

      {/* Page content */}
      <main className="flex-1 overflow-auto">
        {activeTab === "hosts" && <ProxyHostsTab />}
        {activeTab === "certs" && <CertificatesTab />}
        {activeTab === "settings" && <SettingsTab />}
      </main>
    </div>
  );
}
