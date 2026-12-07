// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { parseEC2Row } from "../resourceParsers";

/** Build a <tr> like the EC2 console's instance table. */
function row(...cells: string[]): HTMLElement {
  const table = document.createElement("table");
  const tr = table.insertRow();
  for (const text of cells) tr.insertCell().textContent = text;
  return tr;
}

describe("parseEC2Row", () => {
  it("extracts id, name, type and state regardless of column order", () => {
    const parsed = parseEC2Row(row("", "web-server-1", "i-0abc123def4567890", "Running", "t3.medium", "us-east-1a"));
    expect(parsed).toEqual({
      id: "i-0abc123def4567890",
      type: "ec2",
      name: "web-server-1",
      instanceType: "t3.medium",
      state: "running",
    });
  });

  it("recognises larger and Graviton instance types", () => {
    expect(parseEC2Row(row("i-0123456789abcdef0", "c6g.2xlarge"))?.instanceType).toBe("c6g.2xlarge");
    expect(parseEC2Row(row("i-0123456789abcdef0", "p4d.24xlarge"))?.instanceType).toBe("p4d.24xlarge");
  });

  it("does not mistake IPs or availability zones for the Name tag", () => {
    const parsed = parseEC2Row(row("i-0123456789abcdef0", "10.0.1.25", "us-west-2b"));
    expect(parsed?.name).toBeUndefined();
  });

  it("returns null when the row has no instance ID", () => {
    expect(parseEC2Row(row("Name", "Instance ID", "Instance state"))).toBeNull();
  });
});
