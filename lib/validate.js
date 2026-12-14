function validateDeposit(raw) {
    const errors = {};
    const values = {};

    function validateNumber(field, min, max, integer = false) {
        const input = raw[field];

        if (
            (typeof input !== "string" &&
             typeof input !== "number") ||
            String(input).trim() === ""
        ) {
            errors[field] = "This field is required";
            return;
        }

        const value = Number(input);

        if (!Number.isFinite(value)) {
            errors[field] = "Must be a valid number";
            return;
        }

        if (value < min || value > max) {
            errors[field] = `Must be between ${min} and ${max}`;
            return;
        }

        if (integer && !Number.isInteger(value)) {
            errors[field] = "Must be a whole number";
            return;
        }

        if (!integer && value !== Math.round(value * 100) / 100) {
            errors[field] = "Maximum two decimal places";
            return;
        }

        values[field] = value;
    }

    validateNumber("initialAmount", 0, 1000000000);
    validateNumber("monthlyTopUp", 0, 1000000000);
    validateNumber("annualRate", 0, 100);
    validateNumber("months", 1, 600, true);

    if (
        raw.capitalization !== "monthly" &&
        raw.capitalization !== "none"
    ) {
        errors.capitalization =
            "Capitalization must be monthly or none";
    } else {
        values.capitalization = raw.capitalization;
    }

    return {
        ok: Object.keys(errors).length === 0,
        values,
        errors
    };
}

module.exports = { validateDeposit };