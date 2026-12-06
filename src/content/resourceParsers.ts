/** Utility functions for extracting resource metadata from AWS Console DOM elements. */

export interface ParsedResource {
  id: string;
  type: "ec2" | "rds" | "s3" | "lambda";
  name?: string;
  instanceType?: string;
  state?: string;
}

// Instance type patterns: t3.medium, m5.xlarge, c6g.2xlarge, p4d.24xlarge, etc.
const INSTANCE_TYPE_RE =
  /^[a-z][0-9][a-z]{0,2}\d*\.(nano|micro|small|medium|large|\d*xlarge|metal)$/;

// Instance states shown in the AWS Console
const INSTANCE_STATES = new Set([
  "running",
  "stopped",
  "terminated",
  "pending",
  "shutting-down",
  "stopping",
]);

/**
 * Extract EC2 instance metadata from a table row.
 * Scans each <td> looking for instance ID, instance type, name tag, and state.
 */
export function parseEC2Row(row: HTMLElement): ParsedResource | null {
  const cells = row.querySelectorAll("td");
  let id: string | null = null;
  let instanceType: string | null = null;
  let name: string | null = null;
  let state: string | null = null;

  for (const cell of cells) {
    const text = cell.textContent?.trim() ?? "";
    if (!text) continue;

    // Match instance ID (e.g. i-0abc123def456789a)
    if (!id) {
      const idMatch = text.match(/i-[0-9a-f]{8,17}/);
      if (idMatch) {
        id = idMatch[0];
        continue;
      }
    }

    // Match instance type
    if (!instanceType && INSTANCE_TYPE_RE.test(text)) {
      instanceType = text;
      continue;
    }

    // Match instance state
    if (!state && INSTANCE_STATES.has(text.toLowerCase())) {
      state = text.toLowerCase();
      continue;
    }

    // The Name tag column — typically the first text cell that isn't an ID, type, or state.
    // Also skip cells that look like IP addresses or availability zones.
    if (
      !name &&
      text.length > 0 &&
      !text.startsWith("i-") &&
      !text.match(/^\d+\.\d+\.\d+\.\d+/) &&
      !text.match(/^[a-z]{2}-[a-z]+-\d[a-z]$/)
    ) {
      name = text;
    }
  }

  if (!id) return null;

  return {
    id,
    type: "ec2",
    name: name ?? undefined,
    instanceType: instanceType ?? undefined,
    state: state ?? undefined,
  };
}
