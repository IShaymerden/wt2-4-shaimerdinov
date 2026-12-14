function calculateDeposit(input) {
    const {
        initialAmount,
        monthlyTopUp,
        annualRate,
        months,
        capitalization
    } = input;

    const monthlyRate = annualRate / 100 / 12;

    let balance = initialAmount;
    let totalContributed = initialAmount;
    let interestEarned = 0;

    const schedule = [];

    for (let month = 1; month <= months; month++) {
        const interestBase =
            capitalization === "monthly"
                ? balance
                : totalContributed;

        const interest = interestBase * monthlyRate;

        interestEarned += interest;
        totalContributed += monthlyTopUp;
        balance += interest + monthlyTopUp;

        schedule.push({
            month,
            contribution: monthlyTopUp,
            interest,
            balance
        });
    }

    return {
        finalBalance: balance,
        totalContributed,
        interestEarned,
        capitalization,
        schedule
    };
}

module.exports = { calculateDeposit };