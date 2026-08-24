import { describe, expect, it } from "vitest";
import { getUpcomingBirthdays, isBirthdayToday, daysUntilBirthday, ageOnDate } from "./birthdays";

describe("isBirthdayToday", () => {
  it("returns true when month and day match", () => {
    expect(isBirthdayToday("1990-05-21", new Date("2026-05-21T12:00:00"))).toBe(true);
  });

  it("returns false on different day", () => {
    expect(isBirthdayToday("1990-05-21", new Date("2026-05-22T12:00:00"))).toBe(false);
  });

  it("returns false for null birth date", () => {
    expect(isBirthdayToday(null, new Date("2026-05-21T12:00:00"))).toBe(false);
  });

  it("returns false for invalid date string", () => {
    expect(isBirthdayToday("not-a-date", new Date("2026-05-21T12:00:00"))).toBe(false);
  });

  it("treats Feb 29 birthday as Feb 28 in non-leap years", () => {
    expect(isBirthdayToday("2000-02-29", new Date("2026-02-28T12:00:00"))).toBe(true);
    expect(isBirthdayToday("2000-02-29", new Date("2024-02-29T12:00:00"))).toBe(true);
  });

  it("ignores time portion of today", () => {
    expect(isBirthdayToday("1990-05-21", new Date("2026-05-21T23:59:59"))).toBe(true);
  });
});

describe("daysUntilBirthday", () => {
  it("returns 0 on the birthday itself", () => {
    expect(daysUntilBirthday("1990-05-21", new Date("2026-05-21T12:00:00"))).toBe(0);
  });

  it("returns 1 when birthday is tomorrow", () => {
    expect(daysUntilBirthday("1990-05-22", new Date("2026-05-21T12:00:00"))).toBe(1);
  });

  it("wraps to next year when birthday already passed this year", () => {
    expect(daysUntilBirthday("1990-05-20", new Date("2026-05-21T12:00:00"))).toBe(364);
  });

  it("returns null for null birth date", () => {
    expect(daysUntilBirthday(null, new Date("2026-05-21T12:00:00"))).toBe(null);
  });

  it("returns null for invalid date string", () => {
    expect(daysUntilBirthday("garbage", new Date("2026-05-21T12:00:00"))).toBe(null);
  });
});

describe("ageOnDate", () => {
  it("returns the age completed on the reference date", () => {
    expect(ageOnDate("1990-05-21", new Date("2026-05-21T12:00:00"))).toBe(36);
  });

  it("returns age - 1 if reference date is one day before birthday", () => {
    expect(ageOnDate("1990-05-22", new Date("2026-05-21T12:00:00"))).toBe(35);
  });

  it("returns null for null birth date", () => {
    expect(ageOnDate(null, new Date("2026-05-21T12:00:00"))).toBe(null);
  });
});

describe("getUpcomingBirthdays", () => {
  const today = new Date("2026-05-21T12:00:00");

  const samplePatients = [
    { id: "a", name: "Ana", birthDate: "1990-05-21" }, // today
    { id: "b", name: "Bruno", birthDate: "1985-05-22" }, // tomorrow
    { id: "c", name: "Carla", birthDate: "2000-05-28" }, // +7d
    { id: "d", name: "Diego", birthDate: "1995-06-04" }, // +14d
    { id: "e", name: "Eduarda", birthDate: "1992-06-05" }, // +15d (out)
    { id: "f", name: "Fabio", birthDate: null }, // no date
    { id: "g", name: "Gabi", birthDate: "1988-05-20" }, // yesterday (out)
  ];

  it("buckets birthdays into today and upcoming (next 14 days)", () => {
    const result = getUpcomingBirthdays(samplePatients, today, 14);
    expect(result.today.map((p) => p.id)).toEqual(["a"]);
    expect(result.upcoming.map((p) => p.id)).toEqual(["b", "c", "d"]);
  });

  it("includes computed age and daysUntil", () => {
    const result = getUpcomingBirthdays(samplePatients, today, 14);
    expect(result.today[0]).toMatchObject({ id: "a", age: 36, daysUntil: 0 });
    expect(result.upcoming[0]).toMatchObject({ id: "b", daysUntil: 1 });
  });

  it("sorts upcoming by daysUntil ascending", () => {
    const result = getUpcomingBirthdays(samplePatients, today, 14);
    const days = result.upcoming.map((p) => p.daysUntil);
    expect(days).toEqual([...days].sort((a, b) => a - b));
  });

  it("respects custom window length", () => {
    const result = getUpcomingBirthdays(samplePatients, today, 7);
    expect(result.upcoming.map((p) => p.id)).toEqual(["b", "c"]);
  });

  it("returns empty buckets when no patients have birthdays", () => {
    const result = getUpcomingBirthdays([{ id: "x", name: "X", birthDate: null }], today, 14);
    expect(result.today).toEqual([]);
    expect(result.upcoming).toEqual([]);
  });
});
