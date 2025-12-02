const text = ["واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة"];
const scale = ["ألف", "مليون", "مليار", "ترليون", "كوادرليون", "كوينتليون", "سكستليون"];
const pound = { singluar: "جنيه مصري", nunation: "جنيهًا مصريًا", dual: "جنيهان مصرييان", plural: "جنيهات مصرية" };

export default function tafqit(number, { as_prefix = true, subject = pound } = {}) {
    if (number) number = number.padStart(number.length + (3 - number.length % 3) % 3, "0");
    else return "صفر";

    const output = [];
    let predecessor = false;

    for (let i = number.length - 1; i > 0; i -= 3) {
        const result = [];
        const units = +number[i], tens = +number[i - 1], hundreds = +number[i - 2];
        const dual = as_prefix && !(predecessor ||= output.at(-1)) ? "ا" : "ان";
        
        if (hundreds) result.push(hundreds == 1 ? "مائة" : hundreds == 2 ? `مائت${dual}` : hundreds == 9 ? "ثمانمائة" : `${text[hundreds - 1].slice(0, -1)}مائة`);
        if (units) result.push(tens == 1 ? units == 1 ? "احد عشر" : units == 2 ? "اثني عشر" : `${text[units - 1]} عشر` : text[units - 1]);
        if (tens) tens == 1 ? units ? null : result.push("عشرة") : result.push(tens == 2 ? "عشرون" : tens == 8 ? "ثمانون" : `${text[tens - 1].slice(0, -1)}ون`);

        const offset = output.length - 1;
        output.unshift(result.length ? i == number.length - 1 ? result.join(" و") : hundreds || tens && (tens != 1 || units) ? `${result.join(" و")} ${scale[offset]}` : units == 1 ? scale[offset] : units == 2 ? `${scale[offset]}${dual}` : `${result.join(" و")} ${!offset ? "آلاف" : offset == 1 ? "ملايين" : `${scale[offset]}ات`}` : null);
    }

    if (output.length == 1) 

    return `${output.filter(Boolean).join(" و")}`;
}
