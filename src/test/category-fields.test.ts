import { describe, expect, it } from "vitest";
import {
  formatSpecValue,
  getSpecFields,
  matchesSpecFilters,
  readAttributes,
  validateSpecValues,
} from "@/lib/category-fields";

const vehicleFields = getSpecFields("vehicles");
const mileage = vehicleFields.find((field) => field.key === "mileage");
const fuel = vehicleFields.find((field) => field.key === "fuel");

describe("Category-specific specifications", () => {
  it("defines the requested vehicle details", () => {
    const keys = vehicleFields.map((field) => field.key);
    expect(keys).toEqual(
      expect.arrayContaining([
        "brand",
        "model",
        "year",
        "mileage",
        "fuel",
        "gearbox",
        "engine",
        "color",
        "papers",
      ]),
    );
  });

  it("defines phone, real estate and electronics details", () => {
    expect(getSpecFields("mobile-phones").map((field) => field.key)).toEqual(
      expect.arrayContaining(["brand", "model", "storage", "ram", "color", "original_box"]),
    );
    expect(getSpecFields("real-estate").map((field) => field.key)).toEqual(
      expect.arrayContaining(["offer", "property_type", "area", "rooms", "floor", "furnished", "papers"]),
    );
    expect(getSpecFields("electronics").map((field) => field.key)).toEqual(
      expect.arrayContaining(["device_type", "brand", "model", "warranty"]),
    );
  });

  it("stores detail values without losing their type", () => {
    expect(
      readAttributes({ mileage: 120_000, year: 2019, fuel: "Diesel", gearbox: "Manual" }),
    ).toEqual({ mileage: 120_000, year: 2019, fuel: "Diesel", gearbox: "Manual" });
  });

  it("rejects values outside the field definition", () => {
    expect(mileage).toBeDefined();
    expect(fuel).toBeDefined();
    if (mileage === undefined || fuel === undefined) {
      return;
    }
    expect(validateSpecValues([mileage], { mileage: 120_000 })).toBe(true);
    expect(validateSpecValues([mileage], { mileage: -1 })).toBe(false);
    expect(validateSpecValues([mileage], { mileage: "not numeric" })).toBe(false);
    expect(validateSpecValues([fuel], { fuel: "Diesel" })).toBe(true);
    expect(validateSpecValues([fuel], { fuel: "unknown" })).toBe(false);
  });

  it("localizes option labels and adds units", () => {
    expect(fuel).toBeDefined();
    expect(mileage).toBeDefined();
    if (fuel === undefined || mileage === undefined) {
      return;
    }
    expect(formatSpecValue(fuel, "Hybrid", "ar")).toBe("هجين");
    expect(formatSpecValue(fuel, "Hybrid", "fr")).toBe("Hybride");
    expect(formatSpecValue(mileage, 90_000, "en")).toBe("90000 km");
  });

  it("filters ads by category details", () => {
    expect(matchesSpecFilters({ fuel: "Diesel", mileage: 120_000 }, "vehicles", { fuel: "Diesel" })).toBe(true);
    expect(matchesSpecFilters({ fuel: "Petrol" }, "vehicles", { fuel: "Diesel" })).toBe(false);
    expect(matchesSpecFilters({ mileage: 50_000 }, "vehicles", { mileage: "100000" })).toBe(false);
    expect(matchesSpecFilters({ mileage: 150_000 }, "vehicles", { mileage: "100000" })).toBe(true);
    expect(matchesSpecFilters({}, "vehicles", {})).toBe(true);
  });
});
