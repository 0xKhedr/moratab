export class Schedule {
    constructor({ start, end, interval = 1, isMonthly = true }) {
        this.start = new Date(start);
        this.epoch = [this.start.getUTCHours(), this.start.getUTCMinutes(), this.start.getUTCSeconds(), this.start.getUTCMilliseconds()];

        this.end = new Date(end);
        this.end.setUTCHours(...this.epoch);

        this.interval = interval;
        this.isMonthly = isMonthly;

        const bound = new Date(end);
        bound.setDate(bound.getDate() - 1);
        this.tail = Math.floor(this.date_to_slot(bound));
    }

    date_to_slot(date, upcoming = null) {
        date = new Date(date);
        date.setUTCHours(...this.epoch);

        let slot = (this.isMonthly ? date.getMonth() - this.start.getMonth() + 12 * (date.getFullYear() - this.start.getFullYear()) + (date.getDate() - this.start.getDate()) / 31 : (date - this.start) % 3600000 / 24) / this.interval;
        if (upcoming == true) {
            if (slot < 0) slot = 0;
            else if (slot > this.tail) return null;
            else slot = Math.ceil(slot);
        } else if (upcoming == false) {
            if (slot < 0) return null;
            else if (slot > this.tail) slot = this.tail;
            else slot = Math.floor(slot);
        }

        return slot;
    }

    is_valid_slot(slot) {
        return !(slot % 1 || slot < 0 || slot > this.tail);
    }

    slot_to_date(slot) {
        const date = new Date(this.start);

        if (slot === 0) return date;
        if (slot < 0) slot += this.tail + 1;
        if (slot > this.tail) return null;

        const offset = slot * this.interval; // Round to a nearest decimal place?
        if (this.isMonthly) {
            const reference = new Date(date);

            date.setMonth(date.getMonth() + offset);
            if (date.getDate() !== reference.getDate()) date.setDate(0);
            date.setDate(date.getDate() + offset % 1 * 31);
        } else date.setDate(date.getDate() + offset);

        return date;
    }
}

// const schedule = new Schedule({ start: "2025-10-31", end: "2026-10-31", interval: 0.5 });
// for (let slot = 0; slot <= schedule.tail; slot++) console.log(schedule.slot_to_date(slot));
