import { describe, it, expect } from "vitest";
import { buildWhatsappShareUrl, buildEmailPayload } from "@/lib/invitations/templates";

describe("invitation templates — WhatsApp", () => {
  it("builds wa.me URL with phone (digits only) + encoded text", () => {
    const url = buildWhatsappShareUrl({
      phone: "(11) 98765-4321",
      patientName: "Maria",
      doctorName: "João",
      specialty: "Nutri",
      inviteUrl: "https://apexy.app/i/abc",
    });
    expect(url).toMatch(/^https:\/\/wa\.me\/5511987654321\?text=/);
    expect(decodeURIComponent(url.split("text=")[1])).toContain("Maria");
    expect(decodeURIComponent(url.split("text=")[1])).toContain("apexy.app/i/abc");
  });

  it("does NOT duplicate +55 prefix", () => {
    const url = buildWhatsappShareUrl({
      phone: "+55 11 98765-4321",
      patientName: "Maria",
      doctorName: "João",
      specialty: "Nutri",
      inviteUrl: "https://apexy.app/i/abc",
    });
    expect(url).toMatch(/wa\.me\/5511987654321\?/);
    expect(url).not.toMatch(/wa\.me\/555/);
  });

  it("strips leading zeros from phone", () => {
    const url = buildWhatsappShareUrl({
      phone: "011 98765-4321",
      patientName: "X",
      doctorName: "Y",
      specialty: "Z",
      inviteUrl: "https://x.com",
    });
    expect(url).toMatch(/wa\.me\/5511987654321\?/);
  });
});

describe("invitation templates — Email", () => {
  it("builds payload with subject/html/text", () => {
    const p = buildEmailPayload({
      to: "maria@example.com",
      patientName: "Maria",
      doctorName: "João",
      specialty: "Nutri",
      inviteUrl: "https://apexy.app/i/abc",
    });
    expect(p.to).toEqual(["maria@example.com"]);
    expect(p.subject).toContain("João");
    expect(p.html).toContain("Maria");
    expect(p.html).toContain("https://apexy.app/i/abc");
    expect(p.text).toContain("https://apexy.app/i/abc");
    expect(p.text).toContain("Maria");
  });

  it("escapes HTML in user-controlled fields", () => {
    const p = buildEmailPayload({
      to: "evil@example.com",
      patientName: "<script>alert(1)</script>",
      doctorName: 'Dr. "Bob" & Friends',
      specialty: "Nutri",
      inviteUrl: "https://apexy.app/i/safe",
    });
    expect(p.html).not.toContain("<script>");
    expect(p.html).toContain("&lt;script&gt;");
    expect(p.html).not.toContain('"Bob"');
    expect(p.html).toContain("&quot;Bob&quot;");
    expect(p.html).toContain("Dr. ");
    expect(p.html).toContain("&amp; Friends");
  });
});
