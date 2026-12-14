const test = require("node:test");
const assert = require("node:assert/strict");
const { calculateDeposit } = require("../lib/calculator");

function approximatelyEqual(actual, expected) {
    assert.ok(Math.abs(actual - expected) < 0.000001);
}

test("Monthly capitalization", () => {
    const result = calculateDeposit({
        initialAmount: 1000,
        monthlyTopUp: 100,
        annualRate: 12,
        months: 2,
        capitalization: "monthly"
    });

    approximatelyEqual(result.finalBalance, 1221.1);
});

test("Without capitalization", () => {
    const result = calculateDeposit({
        initialAmount: 1000,
        monthlyTopUp: 100,
        annualRate: 12,
        months: 2,
        capitalization: "none"
    });

    approximatelyEqual(result.finalBalance, 1221);
});

test("Zero interest rate", () => {
    const result = calculateDeposit({
        initialAmount: 100000,
        monthlyTopUp: 10000,
        annualRate: 0,
        months: 12,
        capitalization: "monthly"
    });

    assert.equal(result.finalBalance, 220000);
    assert.equal(result.interestEarned, 0);
});

test("No monthly top-up", () => {
    const result = calculateDeposit({
        initialAmount: 100000,
        monthlyTopUp: 0,
        annualRate: 12,
        months: 2,
        capitalization: "monthly"
    });

    approximatelyEqual(result.finalBalance, 102010);
});

test("Minimum period of one month", () => {
    const result = calculateDeposit({
        initialAmount: 100000,
        monthlyTopUp: 10000,
        annualRate: 12,
        months: 1,
        capitalization: "monthly"
    });

    assert.equal(result.finalBalance, 111000);
});

test("Monthly schedule and total contributions", () => {
    const result = calculateDeposit({
        initialAmount: 50000,
        monthlyTopUp: 5000,
        annualRate: 12,
        months: 6,
        capitalization: "monthly"
    });

    assert.equal(result.schedule.length, 6);
    assert.equal(result.totalContributed, 80000);
});