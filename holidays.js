// ค่าเริ่มต้นวันหยุดนักขัตฤกษ์ของไทยสำหรับปี 2026, 2027, 2028
const DEFAULT_HOLIDAYS = [
    // 2026
    { date: "2026-01-01", name: "วันขึ้นปีใหม่" },
    { date: "2026-03-03", name: "วันมาฆบูชา" },
    { date: "2026-04-06", name: "วันจักรี" },
    { date: "2026-04-13", name: "วันสงกรานต์" },
    { date: "2026-04-14", name: "วันสงกรานต์" },
    { date: "2026-04-15", name: "วันสงกรานต์" },
    { date: "2026-04-16", name: "วันชดเชยวันสงกรานต์" },
    { date: "2026-05-01", name: "วันแรงงานแห่งชาติ" },
    { date: "2026-05-04", name: "วันฉัตรมงคล" },
    { date: "2026-06-01", name: "วันชดเชยวันวิสาขบูชา" },
    { date: "2026-06-03", name: "วันเฉลิมพระชนมพรรษาสมเด็จพระนางเจ้าฯ" },
    { date: "2026-07-28", name: "วันเฉลิมพระชนมพรรษา ร.10" },
    { date: "2026-07-29", name: "วันอาสาฬหบูชา" },
    { date: "2026-07-30", name: "วันเข้าพรรษา" },
    { date: "2026-08-12", name: "วันแม่แห่งชาติ" },
    { date: "2026-10-13", name: "วันคล้ายวันสวรรคต ร.9" },
    { date: "2026-10-23", name: "วันปิยมหาราช" },
    { date: "2026-12-07", name: "วันชดเชยวันพ่อแห่งชาติ" },
    { date: "2026-12-10", name: "วันรัฐธรรมนูญ" },
    { date: "2026-12-31", name: "วันสิ้นปี" },
    
    // 2027
    { date: "2027-01-01", name: "วันขึ้นปีใหม่" },
    { date: "2027-02-20", name: "วันมาฆบูชา (โดยประมาณ)" },
    { date: "2027-04-06", name: "วันจักรี" },
    { date: "2027-04-13", name: "วันสงกรานต์" },
    { date: "2027-04-14", name: "วันสงกรานต์" },
    { date: "2027-04-15", name: "วันสงกรานต์" },
    { date: "2027-04-16", name: "วันชดเชยวันสงกรานต์" },
    { date: "2027-05-03", name: "วันชดเชยวันแรงงานแห่งชาติ" },
    { date: "2027-05-04", name: "วันฉัตรมงคล" },
    { date: "2027-05-20", name: "วันวิสาขบูชา (โดยประมาณ)" },
    { date: "2027-06-03", name: "วันเฉลิมพระชนมพรรษาสมเด็จพระนางเจ้าฯ" },
    { date: "2027-07-18", name: "วันอาสาฬหบูชา (โดยประมาณ)" },
    { date: "2027-07-19", name: "วันเข้าพรรษา (โดยประมาณ)" },
    { date: "2027-07-28", name: "วันเฉลิมพระชนมพรรษา ร.10" },
    { date: "2027-08-12", name: "วันแม่แห่งชาติ" },
    { date: "2027-10-13", name: "วันคล้ายวันสวรรคต ร.9" },
    { date: "2027-10-25", name: "วันชดเชยวันปิยมหาราช" },
    { date: "2027-12-06", name: "วันชดเชยวันพ่อแห่งชาติ" },
    { date: "2027-12-10", name: "วันรัฐธรรมนูญ" },
    { date: "2027-12-31", name: "วันสิ้นปี" },

    // 2028
    { date: "2028-01-03", name: "วันชดเชยวันขึ้นปีใหม่" },
    { date: "2028-02-10", name: "วันมาฆบูชา (โดยประมาณ)" },
    { date: "2028-04-06", name: "วันจักรี" },
    { date: "2028-04-13", name: "วันสงกรานต์" },
    { date: "2028-04-14", name: "วันสงกรานต์" },
    { date: "2028-04-17", name: "วันชดเชยวันสงกรานต์" },
    { date: "2028-05-01", name: "วันแรงงานแห่งชาติ" },
    { date: "2028-05-04", name: "วันฉัตรมงคล" },
    { date: "2028-05-08", name: "วันวิสาขบูชา (โดยประมาณ)" },
    { date: "2028-06-05", name: "วันชดเชยวันเฉลิมฯ สมเด็จพระนางเจ้าฯ" },
    { date: "2028-07-06", name: "วันอาสาฬหบูชา (โดยประมาณ)" },
    { date: "2028-07-07", name: "วันเข้าพรรษา (โดยประมาณ)" },
    { date: "2028-07-28", name: "วันเฉลิมพระชนมพรรษา ร.10" },
    { date: "2028-08-14", name: "วันชดเชยวันแม่แห่งชาติ" },
    { date: "2028-10-13", name: "วันคล้ายวันสวรรคต ร.9" },
    { date: "2028-10-23", name: "วันปิยมหาราช" },
    { date: "2028-12-05", name: "วันพ่อแห่งชาติ" },
    { date: "2028-12-11", name: "วันชดเชยวันรัฐธรรมนูญ" }
];

let appHolidays = [];
let holidaySet = new Set(); // For quick O(1) lookup

// ฟังก์ชันโหลดวันหยุดจาก LocalStorage หรือใช้ค่าเริ่มต้น
function initHolidays() {
    const saved = localStorage.getItem('invoice_app_holidays');
    if (saved) {
        try {
            appHolidays = JSON.parse(saved);
            if (!Array.isArray(appHolidays) || appHolidays.length === 0) {
                appHolidays = [...DEFAULT_HOLIDAYS];
            }
        } catch (e) {
            appHolidays = [...DEFAULT_HOLIDAYS];
        }
    } else {
        appHolidays = [...DEFAULT_HOLIDAYS];
    }
    _rebuildHolidaySet();
}

function saveHolidays() {
    localStorage.setItem('invoice_app_holidays', JSON.stringify(appHolidays));
    _rebuildHolidaySet();
}

function _rebuildHolidaySet() {
    holidaySet.clear();
    appHolidays.forEach(h => holidaySet.add(h.date));
}

function getHolidays() {
    // Sort by date string
    return appHolidays.sort((a, b) => a.date.localeCompare(b.date));
}

function addHoliday(dateStr, name) {
    // Check if exists
    const existingIdx = appHolidays.findIndex(h => h.date === dateStr);
    if (existingIdx !== -1) {
        appHolidays[existingIdx].name = name;
    } else {
        appHolidays.push({ date: dateStr, name: name });
    }
    saveHolidays();
}

function removeHoliday(dateStr) {
    appHolidays = appHolidays.filter(h => h.date !== dateStr);
    saveHolidays();
}

function resetHolidays() {
    if(confirm('คุณแน่ใจหรือไม่ว่าต้องการคืนค่าวันหยุดทั้งหมดเป็นค่าเริ่มต้น (2026-2028)? การกระทำนี้ไม่สามารถย้อนกลับได้')) {
        appHolidays = JSON.parse(JSON.stringify(DEFAULT_HOLIDAYS));
        saveHolidays();
        return true;
    }
    return false;
}

/**
 * ตรวจสอบว่าวันที่ระบุเป็นวันเสาร์-อาทิตย์ หรือวันหยุดนักขัตฤกษ์หรือไม่
 * @param {Date} date 
 * @returns {boolean}
 */
function isHoliday(date) {
    const day = date.getDay();
    // 0 = วันอาทิตย์, 6 = วันเสาร์
    if (day === 0 || day === 6) {
        return true;
    }
    
    // แปลงวันเป็น Format YYYY-MM-DD
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    const dateStr = `${yyyy}-${mm}-${dd}`;
    
    return holidaySet.has(dateStr);
}

/**
 * เลื่อนวันที่ไปยังวันทำการถัดไปหากตรงกับวันหยุด
 * @param {Date} date 
 * @returns {Date}
 */
function getNextWorkingDay(date) {
    let current = new Date(date);
    while (isHoliday(current)) {
        current.setDate(current.getDate() + 1);
    }
    return current;
}

/**
 * เลื่อนวันที่ย้อนกลับไปยังวันทำการก่อนหน้าหากตรงกับวันหยุด
 * @param {Date} date 
 * @returns {Date}
 */
function getPreviousWorkingDay(date) {
    let current = new Date(date);
    while (isHoliday(current)) {
        current.setDate(current.getDate() - 1);
    }
    return current;
}

// โหลดครั้งแรกเมื่อเปิดไฟล์นี้
initHolidays();
