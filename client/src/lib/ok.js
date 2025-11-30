function tafqit(number) {
    if (number == 0) return "صفر"; // Handles 0 and "0"

    groups = [];
    for (let i = number.length; i > 0; i -= 3) groups.shift(number.slice(i - 3, i));

    
}