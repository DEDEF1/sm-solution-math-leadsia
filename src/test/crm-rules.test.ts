import { describe, expect, it } from "vitest";
import { canManageLead, dealTotals, isOverdue } from "@/lib/crm-rules";

describe("CRM rules", () => {
  it("only the owner or an admin can manage a lead", () => {
    const lead = { assigned_to_id: "u1" };
    expect(canManageLead({ id: "u1", role: "user" }, lead)).toBe(true);
    expect(canManageLead({ id: "u2", role: "user" }, lead)).toBe(false);
    expect(canManageLead({ id: "u2", role: "admin" }, lead)).toBe(true);
  });

  it("sums value in negotiation and value already won", () => {
    const totals = dealTotals([
      { status: "em_negociacao", deal_value: 1000 },
      { status: "proposta_enviada", deal_value: 500 },
      { status: "convertido", deal_value: 900, contract_value: 1200 },
      { status: "perdido", deal_value: 700 },
      { status: "novo", deal_value: 300 },
    ]);
    expect(totals).toEqual({ open: 1500, openCount: 2, won: 1200, wonCount: 1 });
  });

  it("flags open tasks past their due time as overdue", () => {
    const now = new Date("2026-12-03T12:00:00Z");
    expect(isOverdue({ done: false, due_at: "2026-12-03T11:00:00Z" }, now)).toBe(true);
    expect(isOverdue({ done: true, due_at: "2026-12-03T11:00:00Z" }, now)).toBe(false);
    expect(isOverdue({ done: false, due_at: "2026-12-04T11:00:00Z" }, now)).toBe(false);
  });
});
