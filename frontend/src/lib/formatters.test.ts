import assert from "node:assert/strict";
import { formatCurrency, formatNumber } from "./formatters";

assert.ok(formatCurrency(1234.5).includes("1,234.50"));
assert.equal(formatNumber(12000), "12,000");

console.log("Frontend tests passed");
