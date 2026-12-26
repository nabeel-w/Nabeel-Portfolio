import { expect, it } from "vitest";
import { brandOf } from "./brand-icon";

it("knows whose page an address is, and isn't fooled by lookalikes", () => {
  expect(brandOf("https://www.linkedin.com/in/someone")).toBe("linkedin");
  expect(brandOf("https://github.com/nabeel-w")).toBe("github");
  expect(brandOf("https://someone.hashnode.dev")).toBe("hashnode");
  expect(brandOf("https://notgithub.com")).toBeNull();
  expect(brandOf("https://github.com.example.org")).toBeNull();
  expect(brandOf("half an addr")).toBeNull();
});
