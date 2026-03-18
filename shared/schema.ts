import { pgTable, serial, text, boolean, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Not using a real DB — all data lives in Flask backend JSON files.
// This file is kept for type-sharing only.

export type ProxyHost = {
  id: number;
  domain: string;
  dest_host: string;
  dest_port: number;
  forward_scheme: "http" | "https";
  ssl_mode: "http" | "letsencrypt" | "custom";
  cert_id?: number | null;
  websockets: boolean;
  tcp_forward: boolean;
  tcp_port?: number | null;
  enabled: boolean;
  created_at: string;
  notes: string;
  config_preview?: string | null;
  enabled_link_exists?: boolean;
};

export type Certificate = {
  id: number;
  domain: string;
  provider: "letsencrypt" | "custom";
  status: "pending" | "active" | "error" | "simulated" | "timeout";
  created_at: string;
  expires_at?: string | null;
  email: string;
  notes: string;
  error_message?: string;
};

export type NginxInfo = {
  available: boolean;
  version: string;
  config_test: boolean;
  config_test_output?: string;
  sites_available: string;
  sites_enabled: string;
};
