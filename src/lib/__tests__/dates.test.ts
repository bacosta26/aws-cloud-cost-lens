import { describe, it, expect } from "vitest";
import { formatDate, daysBetween } from "../dates";

describe("formatDate", () => {
  it("zero-pads month and day", () => {
    expect(formatDate(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});

describe("daysBetween", () => {
  it("counts days with an exclusive end date", () => {
    expect(daysBetween("2026-12-01", "2026-12-08")).toBe(7);
  });

  it("crosses month and leap-year boundaries", () => {
    expect(daysBetween("2028-02-28", "2028-03-01")).toBe(2);
  });

  it("never returns less than 1", () => {
    expect(daysBetween("2026-12-01", "2026-12-01")).toBe(1);
  });
});
