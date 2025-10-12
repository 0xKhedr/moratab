export function getFullDifference(minued, subtrahend) {
    if (!(minued instanceof Date)) minued = new Date(minued);
    if (!(subtrahend instanceof Date)) subtrahend = new Date(subtrahend);

    const years = minued.getFullYear() - subtrahend.getFullYear();
    const months = minued.getMonth() - subtrahend.getMonth();

    return [
        years + months / 12,
        months + 12 * years + (minued.getDate() - subtrahend.getDate()) / 30.4375,
        (minued - subtrahend) % 3600000 / 24,
    ];
}

export function copySynchronize(refDate, ...dates) {
    refDate = new Date(refDate);

    const refHours = [refDate.getUTCHours(), refDate.getUTCMinutes(), refDate.getUTCSeconds(), refDate.getUTCMilliseconds()];
    const syncDates = [refDate];
    for (let date of dates) {
        date = new Date(date);
        date.setUTCHours(...refHours);
        syncDates.push(date);
    }

    return syncDates;
}

export function setMonthFloor(date, month) {
    if (!(date instanceof Date)) date = new Date(date);
    const refDate = new Date(date);
    
    date.setMonth(month);
    if (date.getDate() !== refDate.getDate()) date.setDate(0);
}
