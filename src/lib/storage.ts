import { neon } from "@neondatabase/serverless";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type { OptimizationReport, WorkloadLine } from "./types";

export interface StoredReport {
  id: string;
  createdAt: string;
  lines: WorkloadLine[];
  report: OptimizationReport;
}

export interface StoredLead {
  id: string;
  reportId: string;
  email: string;
  companyName: string;
  role: string;
  monthlySpendBand: string;
  alertOnly: boolean;
  createdAt: string;
}

export interface PublicReport {
  id: string;
  createdAt: string;
  lines: WorkloadLine[];
  report: OptimizationReport;
}

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_FILE = path.join(DATA_DIR, "store.json");

interface LocalStore {
  reports: Record<string, StoredReport>;
  leads: StoredLead[];
}

async function readLocalStore(): Promise<LocalStore> {
  try {
    const raw = await fs.readFile(STORE_FILE, "utf8");
    return JSON.parse(raw) as LocalStore;
  } catch {
    return { reports: {}, leads: [] };
  }
}

async function writeLocalStore(store: LocalStore): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(STORE_FILE, JSON.stringify(store, null, 2), "utf8");
}

let schemaInitialized = false;

async function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  const sql = neon(url);
  if (!schemaInitialized) {
    await sql`
      CREATE TABLE IF NOT EXISTS reports (
        id TEXT PRIMARY KEY,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        lines JSONB NOT NULL,
        report JSONB NOT NULL
      );
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS leads (
        id TEXT PRIMARY KEY,
        report_id TEXT NOT NULL,
        email TEXT NOT NULL,
        company_name TEXT DEFAULT '',
        role TEXT DEFAULT '',
        monthly_spend_band TEXT DEFAULT '',
        alert_only BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;
    schemaInitialized = true;
  }
  return sql;
}

export function generateReportId(): string {
  return crypto.randomBytes(6).toString("base64url");
}

export async function saveReport(
  lines: WorkloadLine[],
  report: OptimizationReport
): Promise<StoredReport> {
  const id = generateReportId();
  const createdAt = new Date().toISOString();
  const record: StoredReport = { id, createdAt, lines, report };

  const sql = await getSql();
  if (sql) {
    await sql`
      INSERT INTO reports (id, created_at, lines, report)
      VALUES (${id}, ${createdAt}, ${JSON.stringify(lines)}::jsonb, ${JSON.stringify(report)}::jsonb)
    `;
    return record;
  }

  const store = await readLocalStore();
  store.reports[id] = record;
  await writeLocalStore(store);
  return record;
}

export async function getPublicReport(id: string): Promise<PublicReport | null> {
  const sql = await getSql();
  if (sql) {
    const rows = await sql`
      SELECT id, created_at, lines, report
      FROM reports
      WHERE id = ${id}
      LIMIT 1
    `;
    if (rows.length === 0) return null;
    const row = rows[0] as {
      id: string;
      created_at: string | Date;
      lines: WorkloadLine[];
      report: OptimizationReport;
    };
    return {
      id: row.id,
      createdAt:
        row.created_at instanceof Date
          ? row.created_at.toISOString()
          : String(row.created_at),
      lines: row.lines,
      report: row.report,
    };
  }

  const store = await readLocalStore();
  const found = store.reports[id];
  if (!found) return null;
  // Explicitly return only non-PII fields
  return {
    id: found.id,
    createdAt: found.createdAt,
    lines: found.lines,
    report: found.report,
  };
}

export async function saveLead(input: {
  reportId: string;
  email: string;
  companyName: string;
  role: string;
  monthlySpendBand: string;
  alertOnly: boolean;
}): Promise<StoredLead> {
  const id = `lead_${crypto.randomBytes(6).toString("base64url")}`;
  const createdAt = new Date().toISOString();
  const lead: StoredLead = { id, createdAt, ...input };

  const sql = await getSql();
  if (sql) {
    await sql`
      INSERT INTO leads (id, report_id, email, company_name, role, monthly_spend_band, alert_only, created_at)
      VALUES (${id}, ${input.reportId}, ${input.email}, ${input.companyName}, ${input.role}, ${input.monthlySpendBand}, ${input.alertOnly}, ${createdAt})
    `;
    return lead;
  }

  const store = await readLocalStore();
  store.leads.push(lead);
  await writeLocalStore(store);
  return lead;
}
