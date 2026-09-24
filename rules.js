const RULE_DEFAULT_T30 = "T30";
const RULE_DEFAULT_T45 = "T45";
const RULE_DEFAULT_T60 = "T60";
const RULE_2ND_4TH_FRIDAY = "2nd_4th_Friday";
const RULE_EVERY_15TH = "Every_15th";
const RULE_EVERY_30TH = "Every_30th";

// เงื่อนไขใหม่เพิ่มเติม
const RULE_EVERY_20TH = "Every_20th";
const RULE_EVERY_22ND = "Every_22nd";
const RULE_EVERY_25TH = "Every_25th";
const RULE_EVERY_28TH = "Every_28th";
const RULE_1ST_16TH = "1st_16th";
const RULE_10TH_25TH = "10th_25th";
const RULE_10TH_20TH_30TH = "10th_20th_30th";
const RULE_RANGE_10_15_20_26 = "Range_10_15_20_26";
const RULE_WED_FRI = "Wed_Fri";
const RULE_2ND_WED = "2nd_Wed";
const RULE_3RD_FRI = "3rd_Fri";
const RULE_LAST_DAY = "Last_Day";
const RULE_FIRST_WORKING_DAY = "First_Working_Day";
const RULE_LAST_WORKING_DAY = "Last_Working_Day";

const RULE_LABELS = {
    [RULE_DEFAULT_T30]: "ตรงตามวันครบกำหนดปกติ (T + 30)",
    [RULE_DEFAULT_T45]: "ตรงตามวันครบกำหนดปกติ (T + 45)",
    [RULE_DEFAULT_T60]: "ตรงตามวันครบกำหนดปกติ (T + 60)",
    [RULE_2ND_4TH_FRIDAY]: "ทุกวันศุกร์สัปดาห์ที่ 2 และ 4 ของเดือน",
    [RULE_EVERY_15TH]: "ทุกวันที่ 15 ของเดือน",
    [RULE_EVERY_30TH]: "ทุกวันที่ 30 ของเดือน",
    [RULE_EVERY_20TH]: "ทุกวันที่ 20 ของเดือน",
    [RULE_EVERY_22ND]: "ทุกวันที่ 22 ของเดือน",
    [RULE_EVERY_25TH]: "ทุกวันที่ 25 ของเดือน",
    [RULE_EVERY_28TH]: "ทุกวันที่ 28 ของเดือน",
    [RULE_1ST_16TH]: "ทุกวันที่ 1 และ 16 ของเดือน",
    [RULE_10TH_25TH]: "ทุกวันที่ 10 และ 25 ของเดือน",
    [RULE_10TH_20TH_30TH]: "ทุกวันที่ 10, 20, 30 ของเดือน",
    [RULE_RANGE_10_15_20_26]: "ทุกวันที่ 10 ถึง 15 และ 20 ถึง 26",
    [RULE_WED_FRI]: "ทุกวันพุธ และวันศุกร์",
    [RULE_2ND_WED]: "ทุกวันพุธ สัปดาห์ที่ 2 ของเดือน",
    [RULE_3RD_FRI]: "ทุกวันศุกร์ สัปดาห์ที่ 3 ของเดือน",
    [RULE_LAST_DAY]: "ทุกวันสิ้นเดือน",
    [RULE_FIRST_WORKING_DAY]: "ทุกวันทำการแรกของเดือน",
    [RULE_LAST_WORKING_DAY]: "ทุกวันทำการสุดท้ายของเดือน"
};

/**
 * ดึงวันตามประเภท (เช่น วันศุกร์=5, วันพุธ=3) ทั้งหมดในเดือนและปีที่กำหนด
 */
function getSpecificDaysOfMonth(year, month, dayOfWeek) {
    let days = [];
    let date = new Date(year, month, 1);
    while (date.getMonth() === month) {
        if (date.getDay() === dayOfWeek) {
            days.push(new Date(date));
        }
        date.setDate(date.getDate() + 1);
    }
    return days;
}

/**
 * หาวันถัดไปที่ตรงกับวันที่ที่ระบุใน Array (เช่น [15, 30])
 * รองรับการหาจากวันในสัปดาห์ด้วยหากใส่ dayOfWeeks (เช่น [5] = วันศุกร์)
 */
function getNextFromDaysArray(baseDate, allowedDays = [], dayOfWeeks = []) {
    let current = new Date(baseDate);
    let best = null;
    
    // ค้นหาในระยะเวลา 3 เดือน
    for (let i = 0; i < 90; i++) {
        let testDate = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + i);
        let testDay = testDate.getDate();
        let testWeekDay = testDate.getDay();
        
        let matchDay = allowedDays.length > 0 ? allowedDays.includes(testDay) : true;
        let matchWeekDay = dayOfWeeks.length > 0 ? dayOfWeeks.includes(testWeekDay) : true;
        
        if (allowedDays.length > 0 && dayOfWeeks.length > 0) {
            // ถ้าระบุทั้ง 2 อย่าง ต้องตรงทั้งคู่ (เช่น ศุกร์ที่ 25)
            if (matchDay && matchWeekDay) return testDate;
        } else if (allowedDays.length > 0 && matchDay) {
            return testDate;
        } else if (dayOfWeeks.length > 0 && matchWeekDay) {
            return testDate;
        }
    }
    return baseDate;
}

/**
 * หาจำนวนวันทั้งหมดของเดือน
 */
function getDaysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
}

/**
 * ปรับวันให้อยู่ในขอบเขตจำนวนวันของเดือนนั้นๆ (เช่น เลี่ยงวันที่ 30 กุมภาพันธ์ ให้เปลี่ยนเป็น 28 หรือ 29)
 */
function getSafeDate(year, month, targetDay) {
    const maxDay = getDaysInMonth(year, month);
    const day = Math.min(targetDay, maxDay);
    return new Date(year, month, day);
}

/**
 * หาเงื่อนไขวันชำระเงินจากรายการวันชำระที่เป็นไปได้ (เช่น [10, 25])
 */
function getNextFromDaysArray(baseDate, daysArray) {
    let current = new Date(baseDate);
    for (let i = 0; i < 3; i++) {
        const year = current.getFullYear();
        const month = current.getMonth();
        
        for (let targetDay of daysArray) {
            const dateOption = getSafeDate(year, month, targetDay);
            if (dateOption >= baseDate) {
                return dateOption;
            }
        }
        // เลื่อนไปเดือนถัดไป
        current = new Date(year, month + 1, 1);
    }
    return baseDate;
}

/**
 * ทุกวันที่ 10 ถึง 15 และ 20 ถึง 26
 * ถ้า baseDate อยู่ในช่วง 10-15 หรือ 20-26 ให้ใช้วันนั้นเลย
 * หากอยู่นอกช่วง ให้เลื่อนไปเป็นวันแรกของช่วงถัดไป
 */
function getNextInRange_10_15_20_26(baseDate) {
    const day = baseDate.getDate();
    const year = baseDate.getFullYear();
    const month = baseDate.getMonth();
    
    if (day >= 10 && day <= 15) {
        return new Date(baseDate);
    }
    if (day >= 20 && day <= 26) {
        return new Date(baseDate);
    }
    
    if (day < 10) {
        return new Date(year, month, 10);
    }
    if (day > 15 && day < 20) {
        return new Date(year, month, 20);
    }
    // เกิน 26 ให้เลื่อนไปเป็นวันที่ 10 ของเดือนถัดไป
    return new Date(year, month + 1, 10);
}

/**
 * หาพุธหรือศุกร์ถัดไป
 */
function getNextWednesdayOrFriday(baseDate) {
    let current = new Date(baseDate);
    while (current.getDay() !== 3 && current.getDay() !== 5) { // 3 = พุธ, 5 = ศุกร์
        current.setDate(current.getDate() + 1);
    }
    return current;
}

/**
 * หาพุธสัปดาห์ที่ 2 ของเดือน
 */
function getNext2ndWednesday(baseDate) {
    let current = new Date(baseDate);
    for (let i = 0; i < 3; i++) {
        const year = current.getFullYear();
        const month = current.getMonth();
        const weds = getSpecificDaysOfMonth(year, month, 3); // 3 = วันพุธ
        
        if (weds.length >= 2 && weds[1] >= baseDate) {
            return weds[1];
        }
        current = new Date(year, month + 1, 1);
    }
    return baseDate;
}

/**
 * หาศุกร์สัปดาห์ที่ 3 ของเดือน
 */
function getNext3rdFriday(baseDate) {
    let current = new Date(baseDate);
    for (let i = 0; i < 3; i++) {
        const year = current.getFullYear();
        const month = current.getMonth();
        const fridays = getSpecificDaysOfMonth(year, month, 5); // 5 = วันศุกร์
        
        if (fridays.length >= 3 && fridays[2] >= baseDate) {
            return fridays[2];
        }
        current = new Date(year, month + 1, 1);
    }
    return baseDate;
}

/**
 * หาวันสิ้นเดือน
 */
function getLastDayOfMonth(baseDate) {
    return new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 0);
}

/**
 * หาเป้าหมายวันทำการแรกของเดือนที่ตรงเงื่อนไข >= baseDate
 */
function getFirstWorkingDayTarget(baseDate) {
    let current = new Date(baseDate);
    for (let i = 0; i < 3; i++) {
        const year = current.getFullYear();
        const month = current.getMonth();
        const firstDay = new Date(year, month, 1);
        if (getNextWorkingDay(firstDay) >= baseDate) {
            return firstDay;
        }
        current = new Date(year, month + 1, 1);
    }
    return baseDate;
}

/**
 * หาเป้าหมายวันทำการสุดท้ายของเดือนที่ตรงเงื่อนไข >= baseDate
 */
function getLastWorkingDayTarget(baseDate) {
    let current = new Date(baseDate);
    for (let i = 0; i < 3; i++) {
        const year = current.getFullYear();
        const month = current.getMonth();
        const lastDay = new Date(year, month + 1, 0);
        if (getPreviousWorkingDay(lastDay) >= baseDate) {
            return lastDay;
        }
        current = new Date(year, month + 1, 1);
    }
    return baseDate;
}

/**
 * คำนวณกฎกำหนดเองของผู้ใช้ (Custom Rule Evaluator)
 */
function evaluateCustomRule(invoiceDate, customRule) {
    const creditTerm = parseInt(customRule.creditTerm || 30);
    let baseDue = new Date(invoiceDate);
    baseDue.setDate(baseDue.getDate() + creditTerm);
    
    let paymentDate = new Date(baseDue);
    let isLastDayRule = customRule.holidayShift === 'backward';
    
    const type = customRule.type;
    
    if (type === 'specific_days' && customRule.days && customRule.days.length > 0) {
        paymentDate = getNextFromDaysArray(baseDue, customRule.days);
    } else if (type === 'weekdays' && customRule.weekdays && customRule.weekdays.length > 0) {
        let current = new Date(baseDue);
        
        // Helper function to find which occurrence of the weekday in the current month this is
        const getWeekOccurrenceOfMonth = (date) => {
            const temp = new Date(date.getFullYear(), date.getMonth(), 1);
            let count = 0;
            while (temp <= date) {
                if (temp.getDay() === date.getDay()) {
                    count++;
                }
                temp.setDate(temp.getDate() + 1);
            }
            return count;
        };

        // Loop forward to find a date that matches both the weekday and, if defined, the specific week numbers
        let found = false;
        // Limit search to 365 days to prevent infinite loop
        for (let limit = 0; limit < 365; limit++) {
            if (customRule.weekdays.includes(current.getDay())) {
                if (!customRule.weeks || customRule.weeks.length === 0) {
                    found = true;
                    break;
                } else {
                    const occ = getWeekOccurrenceOfMonth(current);
                    if (customRule.weeks.includes(occ)) {
                        found = true;
                        break;
                    }
                }
            }
            current.setDate(current.getDate() + 1);
        }
        paymentDate = current;
    } else if (type === 'last_day') {
        paymentDate = getLastDayOfMonth(baseDue);
        isLastDayRule = true;
    } else if (type === 'first_working') {
        paymentDate = getFirstWorkingDayTarget(baseDue);
        isLastDayRule = false;
    } else if (type === 'last_working') {
        paymentDate = getLastWorkingDayTarget(baseDue);
        isLastDayRule = true;
    }
    
    const originalDate = new Date(paymentDate);
    let finalDate;
    
    if (customRule.holidayShift === 'backward' || isLastDayRule) {
        finalDate = getPreviousWorkingDay(paymentDate);
    } else {
        finalDate = getNextWorkingDay(paymentDate);
    }
    
    return {
        paymentDate: finalDate,
        originalDate: originalDate,
        isShifted: finalDate.getTime() !== originalDate.getTime()
    };
}

/**
 * วิเคราะห์ข้อความอิสระ (Text Rule) และหาว่าควรจ่ายเงินวันไหน
 */
function parseDynamicRule(baseDue, ruleStr, invoiceDate) {
    ruleStr = (ruleStr || '').toLowerCase();
    
    let isLastDay = false;
    
    // Check for month offsets based on invoiceDate
    let hasExplicitMonth = false;
    let workingBaseDue = new Date(baseDue);
    
    // Handle explicit T+60, T+45, and T+15 baseline offset
    if (ruleStr.includes('t+60') || ruleStr.includes('t + 60')) {
        workingBaseDue.setDate(workingBaseDue.getDate() + 30);
    } else if (ruleStr.includes('t+45') || ruleStr.includes('t + 45')) {
        workingBaseDue.setDate(workingBaseDue.getDate() + 15);
    } else if (ruleStr.includes('t+15') || ruleStr.includes('t + 15')) {
        workingBaseDue.setDate(workingBaseDue.getDate() - 15);
    }
    
    let paymentDate = new Date(workingBaseDue);
    
    if (invoiceDate && (ruleStr.includes('นับจากวันในบิล') || ruleStr.includes('เดือนถัดไป'))) {
        let invDate = new Date(invoiceDate);
        let monthOffset = 0;
        if (ruleStr.includes('เดือนที่ 2')) {
            monthOffset = 2; // เดือนที่ 0 คือบิล, เดือนที่ 2 ถัดไปคือ +2
        } else if (ruleStr.includes('เดือนถัดไป')) {
            monthOffset = 1;
        } else if (ruleStr.includes('เดือนที่ 3')) {
            monthOffset = 3;
        }
        
        if (monthOffset > 0) {
            // Calculate absolute target month from Invoice Date
            workingBaseDue = new Date(invDate.getFullYear(), invDate.getMonth() + monthOffset, 1);
            hasExplicitMonth = true;
        }
    }

    // If there is an explicit month override from invoice date, we ONLY look within that month.
    // getNextFromDaysArray by default looks forward. We can restrict it or just let it find the next matching day 
    // from the 1st of that target month.

    // 1. Specific Days of Week with Week Occurrences
    const weekdays = [];
    if (ruleStr.includes('จันทร์') && !ruleStr.includes('วันทำการ')) weekdays.push(1);
    if (ruleStr.includes('อังคาร')) weekdays.push(2);
    if (ruleStr.includes('พุธ')) weekdays.push(3);
    if (ruleStr.includes('พฤหัส')) weekdays.push(4);
    if (ruleStr.includes('ศุกร์')) weekdays.push(5);
    
    const weeks = [];
    const weekMatches = ruleStr.match(/สัปดาห์ที่\s*(\d)/g);
    if (weekMatches) {
        weekMatches.forEach(m => weeks.push(parseInt(m.replace(/[^\d]/g, ''))));
    }
    if (ruleStr.includes('และสัปดาห์ที่ 3')) weeks.push(3);
    if (ruleStr.includes('และสัปดาห์ที่ 4')) weeks.push(4);
    if (ruleStr.includes('และสัปดาห์ที่ 5')) weeks.push(5);
    if (ruleStr.includes('ศุกร์ 2')) weeks.push(2);
    if (ruleStr.includes('ศุกร์ 4')) weeks.push(4);

    if (weekdays.length > 0) {
        // We have specific weekdays.
        // Let's use getNextFromDaysArray(workingBaseDue, [], weekdays) but filter by week if needed
        let current = new Date(workingBaseDue);
        const getWeekOccurrenceOfMonth = (date) => {
            const temp = new Date(date.getFullYear(), date.getMonth(), 1);
            let count = 0;
            while (temp <= date) {
                if (temp.getDay() === date.getDay()) count++;
                temp.setDate(temp.getDate() + 1);
            }
            return count;
        };

        let found = false;
        for (let limit = 0; limit < 180; limit++) {
            if (weekdays.includes(current.getDay())) {
                if (weeks.length === 0) {
                    found = true; break;
                } else {
                    const occ = getWeekOccurrenceOfMonth(current);
                    if (weeks.includes(occ)) {
                        found = true; break;
                    }
                }
            }
            current.setDate(current.getDate() + 1);
        }
        if (found) paymentDate = current;
    } 
    // 2. Specific Dates of the Month
    else if (/[0-9]/.test(ruleStr) && !ruleStr.includes('สัปดาห์')) {
        const cleanRuleStr = ruleStr.replace(/เดือนที่\s*\d+/g, '').replace(/t\s*\+\s*\d+/g, '');
        const matches = cleanRuleStr.match(/\b(?:[1-9]|[12]\d|3[01])\b/g);
        if (matches) {
            let days = [...new Set(matches.map(Number))].sort((a,b)=>a-b);
            paymentDate = getNextFromDaysArray(workingBaseDue, days);
        }
    }
    
    // 3. End of Month / First of Month
    if (ruleStr.includes('สิ้นเดือน') || ruleStr.includes('ปลายเดือน') || ruleStr.includes('วันสุดท้าย') || ruleStr.includes('สุดท้ายของเดือน')) {
        paymentDate = getLastDayOfMonth(workingBaseDue);
        isLastDay = true;
        // If it says 'สัปดาห์สุดท้าย', we just use the last working day
    }
    else if (ruleStr.includes('วันแรก') || ruleStr.includes('ต้นเดือน')) {
        const m = workingBaseDue.getMonth();
        const y = workingBaseDue.getFullYear();
        paymentDate = new Date(y, m + 1, 1);
    }
    

    
    // Check if the user specified backward shift
    if (ruleStr.includes('เลื่อนเข้า')) {
        isLastDay = true;
    }
    
    return { paymentDate, isLastDay };
}

/**
 * คำนวณวันจ่ายเงินตามกฎพฤติกรรมลูกค้าและวันหยุด
 */
function calculatePaymentDate(invoiceDate, rule, creditTermsOverride = null) {
    // 1. ดึงวันฐานเงื่อนไข (Credit Terms)
    let baseOffset = 30; // เริ่มต้นที่ 30 วัน
    
    if (creditTermsOverride !== null && creditTermsOverride !== undefined && creditTermsOverride !== '') {
        baseOffset = parseInt(creditTermsOverride) || 0;
    } else if (rule === RULE_DEFAULT_T45) {
        baseOffset = 45;
    } else if (rule === RULE_DEFAULT_T60) {
        baseOffset = 60;
    }
    
    let baseDue = new Date(invoiceDate);
    baseDue.setDate(baseDue.getDate() + baseOffset);
    
    let paymentDate = new Date(baseDue);
    let isLastDayRule = false;
    
    // ตรวจจับกฎมาตรฐาน
    if (RULE_LABELS[rule] || rule === RULE_DEFAULT_T30 || rule === RULE_DEFAULT_T45 || rule === RULE_DEFAULT_T60) {
        if (rule === RULE_2ND_4TH_FRIDAY) paymentDate = getNext2ndOr4thFriday(baseDue);
        else if (rule === RULE_EVERY_15TH) paymentDate = getNextFromDaysArray(baseDue, [15]);
        else if (rule === RULE_EVERY_30TH) paymentDate = getNextFromDaysArray(baseDue, [30]);
        else if (rule === RULE_EVERY_20TH) paymentDate = getNextFromDaysArray(baseDue, [20]);
        else if (rule === RULE_EVERY_22ND) paymentDate = getNextFromDaysArray(baseDue, [22]);
        else if (rule === RULE_EVERY_25TH) paymentDate = getNextFromDaysArray(baseDue, [25]);
        else if (rule === RULE_EVERY_28TH) paymentDate = getNextFromDaysArray(baseDue, [28]);
        else if (rule === RULE_1ST_16TH) paymentDate = getNextFromDaysArray(baseDue, [1, 16]);
        else if (rule === RULE_10TH_25TH) paymentDate = getNextFromDaysArray(baseDue, [10, 25]);
        else if (rule === RULE_10TH_20TH_30TH) paymentDate = getNextFromDaysArray(baseDue, [10, 20, 30]);
        else if (rule === RULE_RANGE_10_15_20_26) paymentDate = getNextInRange_10_15_20_26(baseDue);
        else if (rule === RULE_WED_FRI) paymentDate = getNextWednesdayOrFriday(baseDue);
        else if (rule === RULE_2ND_WED) paymentDate = getNext2ndWednesday(baseDue);
        else if (rule === RULE_3RD_FRI) paymentDate = getNext3rdFriday(baseDue);
        else if (rule === RULE_LAST_DAY) { paymentDate = getLastDayOfMonth(baseDue); isLastDayRule = true; }
        else if (rule === RULE_FIRST_WORKING_DAY) paymentDate = getFirstWorkingDayTarget(baseDue);
        else if (rule === RULE_LAST_WORKING_DAY) { paymentDate = getLastWorkingDayTarget(baseDue); isLastDayRule = true; }
    } else {
        // ประเมินข้อความอิสระ (Text Rule จาก Database)
        const parsed = parseDynamicRule(baseDue, rule, invoiceDate);
        paymentDate = parsed.paymentDate;
        isLastDayRule = isLastDayRule || parsed.isLastDay;
    }
    
    const originalDate = new Date(paymentDate);
    let finalDate;
    
    if (isLastDayRule) {
        finalDate = getPreviousWorkingDay(paymentDate);
    } else {
        finalDate = getNextWorkingDay(paymentDate);
    }
    
    return {
        paymentDate: finalDate,
        originalDate: originalDate,
        isShifted: finalDate.getTime() !== originalDate.getTime()
    };
}

/**
 * กำหนดกฎการผลัดบิลเริ่มต้นสำหรับลูกค้าใหม่
 */
function detectCustomerRule(customerName) {
    return RULE_DEFAULT_T30;
}

// --- Missing Functions Added Automatically ---
function isWorkingDay(date) {
    const day = date.getDay();
    // 0 = Sunday, 6 = Saturday
    return day !== 0 && day !== 6;
}

function getNextWorkingDay(date) {
    let d = new Date(date);
    while (!isWorkingDay(d)) {
        d.setDate(d.getDate() + 1);
    }
    return d;
}

function getPreviousWorkingDay(date) {
    let d = new Date(date);
    while (!isWorkingDay(d)) {
        d.setDate(d.getDate() - 1);
    }
    return d;
}

function getNext2ndOr4thFriday(baseDate) {
    let current = new Date(baseDate);
    for (let i = 0; i < 3; i++) { // search within 3 months
        const year = current.getFullYear();
        const month = current.getMonth();
        
        let firstDayOfMonth = new Date(year, month, 1);
        let firstFriday = new Date(firstDayOfMonth);
        while (firstFriday.getDay() !== 5) { // 5 = Friday
            firstFriday.setDate(firstFriday.getDate() + 1);
        }
        
        let secondFriday = new Date(firstFriday);
        secondFriday.setDate(secondFriday.getDate() + 7);
        
        let fourthFriday = new Date(firstFriday);
        fourthFriday.setDate(fourthFriday.getDate() + 21);
        
        if (secondFriday >= baseDate) return secondFriday;
        if (fourthFriday >= baseDate) return fourthFriday;
        
        // move to next month
        current = new Date(year, month + 1, 1);
    }
    return baseDate;
}
