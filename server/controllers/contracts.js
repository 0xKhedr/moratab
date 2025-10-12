import * as utility from '../utility.js';

export function paymentDateN({ start, interval = 1, isMonthly = True }, date) {
    [start, date] = utility.copySynchronize(start, date);
    return utility.getFullDifference(date, start)[isMonthly ? 1 : 2] / Math.abs(interval);
}

export function nthPaymentDate({ start, end, interval = 1, isMonthly = True }, n) {
    [start, end] = utility.copySynchronize(start, end);

    const tail = Math.floor(paymentDateN(end));
    if (n === 0) return start;
    if (n < 0) n += tail + 1;
    if (n > tail) return null;

    const date = new Date(start);
    const offset = n * interval;
    if (isMonthly) utility.setMonthFloor(date, date.getMonth() + offset);
    else date.setDate(date.getDate() + offset);
    return date;
}

export function roundToPaymentDate({ start, end, interval = 1, isMonthly = True }, date, upcoming = True) {
    [start, end, date] = utility.copySynchronize(start, end, date);

    let n = paymentDateN({ start, interval, isMonthly }, date);
    const tail = Math.floor(paymentDateN(end));
    if (upcoming) {
        if (n < 0) n = 0;
        else if (n > tail) return null;
        else n = Math.ceil(n);
    } else {
        if (n < 0) return null;
        else if (n < tail) n = tail;
        else n = Math.floor(n);
    }

    return nthPaymentDate({ start, interval, isMonthly }, n);
}

export function isValidPaymentDate({ start, end, interval = 1, isMonthly = true }, date) {
    [start, end, date] = utility.getSynchronized(start, end, date);
    
    if (date < start || date >= end) return false;
}

export function generatePaymentDates({ start, end, interval = 1, isMonthly = True }) {
    [start, end] = utility.copySynchronize(start, end);

    const tail = Math.floor(paymentDateN(end));
    for (let n = 0; n <= tail; n++) yield nthPaymentDate({ start, end, interval, isMonthly }, n);
}
