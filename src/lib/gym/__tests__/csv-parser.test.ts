import { describe, it, expect } from "vitest";
import { parseGymMembersCsv, normalizePhone } from "../csv-parser";

const HEADER = "nome,telefone,email,data_nascimento,status_academia,data_entrada";

describe("normalizePhone", () => {
  it("strips non-digits and prepends 55 if missing DDI", () => {
    expect(normalizePhone("(11) 99876-5432")).toBe("5511998765432");
    expect(normalizePhone("11 99876 5432")).toBe("5511998765432");
    expect(normalizePhone("+55 11 99876-5432")).toBe("5511998765432");
    expect(normalizePhone("5511998765432")).toBe("5511998765432");
  });

  it("returns null on garbage / too short", () => {
    expect(normalizePhone("123")).toBeNull();
    expect(normalizePhone("")).toBeNull();
    expect(normalizePhone("abc")).toBeNull();
  });
});

describe("parseGymMembersCsv", () => {
  it("parses a valid single row", () => {
    const csv = `${HEADER}\nMaria Silva,(11) 99876-5432,maria@example.com,1990-05-12,ativo,2024-01-15`;
    const result = parseGymMembersCsv(csv);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toEqual({
      name: "Maria Silva",
      phone: "5511998765432",
      email: "maria@example.com",
      birthDate: "1990-05-12",
      status: "active",
      joinedAt: "2024-01-15",
    });
    expect(result.errors).toHaveLength(0);
  });

  it("rejects row with no email AND no phone", () => {
    const csv = `${HEADER}\nJoão Sem Contato,,,1990-05-12,ativo,2024-01-15`;
    const result = parseGymMembersCsv(csv);
    expect(result.rows).toHaveLength(0);
    expect(result.errors[0].reason).toMatch(/canal de contato/i);
  });

  it("deduplicates rows by phone", () => {
    const csv = `${HEADER}\nMaria,(11) 99876-5432,maria@a.com,1990-05-12,ativo,2024-01-15\nMaria 2,11998765432,maria@b.com,1991-05-12,ativo,2024-02-15`;
    const result = parseGymMembersCsv(csv);
    expect(result.rows).toHaveLength(1);
    expect(result.duplicates).toHaveLength(1);
  });

  it("maps status_academia values to canonical", () => {
    const csv = `${HEADER}\nA,11998765432,,1990-05-12,Ativo,2024-01-15\nB,11998765433,,1990-05-12,inativo,2024-01-15\nC,11998765434,,1990-05-12,suspenso,2024-01-15`;
    const result = parseGymMembersCsv(csv);
    expect(result.rows.map((r) => r.status)).toEqual(["active", "inactive", "suspended"]);
  });
});
