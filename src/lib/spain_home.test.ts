import assert from "node:assert/strict";
import test from "node:test";
import { isGoldenVisa, matchSpainService, statOrClaim } from "./spain_home";

const services = [
  { process_key: "t", name: "ویزای توریستی اسپانیا", description: null, service: "tourist", is_sample: true },
  { process_key: "s", name: "ویزای تحصیلی اسپانیا", description: null, service: "student", is_sample: false },
  { process_key: "n", name: "دیجیتال نومد اسپانیا", description: null, service: "nomad", is_sample: true },
];

test("Spain goal matching uses the real catalog and ignores golden visa wording", () => {
  assert.equal(matchSpainService("می‌خواهم در بارسلونا تحصیل کنم", services)?.service, "student");
  assert.equal(matchSpainService("ویزای توریستی مادرید", services)?.service, "tourist");
  assert.equal(isGoldenVisa("گلدن ویزای اسپانیا"), true);
  assert.equal(isGoldenVisa("ویزای تحصیلی اسپانیا", "student"), false);
});

test("small public counts become a capability claim", () => {
  assert.equal(statOrClaim(0, "پرونده فعال", "پیگیری پرونده", "وضعیت").numeric, false);
  assert.equal(statOrClaim(4, "پرونده فعال", "پیگیری پرونده", "وضعیت").value, "4");
});
