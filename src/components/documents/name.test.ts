import { parseDate } from "@internationalized/date";
import { expect, it } from "vitest";

import { yearPeriod } from "@/lib/period";

import { confirmationName, followDefault, incomeListingName } from "./name";

const spring = {
  start: parseDate("2025-04-01"),
  end: parseDate("2025-06-30"),
};

it("names an income listing after its year or period", () => {
  expect(incomeListingName(yearPeriod(2025))).toBe("Income listing 2025");
  expect(incomeListingName(spring)).toBe(
    "Income listing 01.04.2025 – 30.06.2025",
  );
});

it("names a payment confirmation after its student, and the period if one was chosen", () => {
  expect(confirmationName("Anna Keller", null)).toBe(
    "Payment confirmation Anna Keller",
  );
  expect(confirmationName("Anna Keller", yearPeriod(2025))).toBe(
    "Payment confirmation Anna Keller 2025",
  );
});

it("fits a very long student name into the column and keeps the period", () => {
  const name = confirmationName("a".repeat(255), yearPeriod(2025));
  expect(name).toHaveLength(255);
  expect(name.endsWith("a 2025")).toBe(true);
});

it("follows the default until the user types a name", () => {
  expect(followDefault("", undefined, "Listing 2025")).toBe("Listing 2025");
  expect(followDefault("Listing 2025", "Listing 2025", "Listing 2024")).toBe(
    "Listing 2024",
  );
  expect(followDefault("Taxes", "Listing 2025", "Listing 2024")).toBe("Taxes");
  expect(followDefault(" ", "Listing 2025", "Listing 2024")).toBe(
    "Listing 2024",
  );
});
