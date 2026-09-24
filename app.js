// Utility for XSS Prevention
function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Normalize DB rules to Standard Rules
function normalizeRule(ruleStr) {
    if (!ruleStr) return 'T30';
    ruleStr = ruleStr.trim();
    if (ruleStr === 'ครบดิว' || ruleStr === 'ตามดิว' || ruleStr === '-') return 'T30';
    if (ruleStr === '22') return 'Every_22nd';
    if (ruleStr === '25') return 'Every_25th';
    if (ruleStr === '15') return 'Every_15th';
    if (ruleStr === '20') return 'Every_20th';
    if (ruleStr === '28') return 'Every_28th';
    if (ruleStr === '30') return 'Every_30th';
    if (ruleStr === '10 และ 25' || ruleStr === '10, 25' || ruleStr === 'วันที่ 10 & 25 ของเดือน') return '10th_25th';
    if (ruleStr === '1 และ 16') return '1st_16th';
    if (ruleStr === '10, 20, 30') return '10th_20th_30th';
    if (ruleStr === '10-15,20-26') return 'Range_10_15_20_26';
    if (ruleStr === 'พุธ,ศุกร์') return 'Wed_Fri';
    if (ruleStr === 'พุธที่ 2 ของเดือน') return '2nd_Wed';
    if (ruleStr === 'ศุกร์ที่ 3 ของเดือน' || ruleStr === 'ศุกร์ 3') return '3rd_Fri';
    if (ruleStr === 'สิ้นเดือน' || ruleStr === 'ปลายเดือน') return 'Last_Day';
    if (ruleStr === 'ต้นเดือน' || ruleStr === 'วันแรกของเดือน') return 'First_Working_Day';
    if (ruleStr === 'วันทำการสุดท้ายของเดือน') return 'Last_Working_Day';
    if (ruleStr === 'ศุกร์ 2, ศุกร์ 4' || ruleStr === 'พุธ 2, พุธ 4') return '2nd_4th_Friday';
    return ruleStr;
}

// Global app state
let appState = {
    records: [],
    customerRules: {},
    ruleLabels: {},
    file: null,
    customerMaster: [],   // Array of { customerId, customerName, rule }
    uploadLogs: [],       // Array of { timestamp, fileName, fileType, recordCount }
    customRulesList: []   // Array of { id, label, creditTerm, type, days, weekdays, specWeekday, specWeekNum, holidayShift }
};

// DOM Elements - Forecast Tab
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const fileInfo = document.getElementById('fileInfo');
const fileName = document.getElementById('fileName');
const fileSize = document.getElementById('fileSize');
const btnRemoveFile = document.getElementById('btnRemoveFile');
const loadingArea = document.getElementById('loadingArea');
const dashboardArea = document.getElementById('dashboardArea');
const customerRulesGrid = document.getElementById('customerRulesGrid');
const btnRecalculate = document.getElementById('btnRecalculate');
const resultsTableBody = document.getElementById('resultsTableBody');
const forecastSearchInput = document.getElementById('forecastSearchInput');
const customerRuleSearchInput = document.getElementById('customerRuleSearchInput');
const btnExport = document.getElementById('btnExport');
const btnExportCashFlow = document.getElementById('btnExportCashFlow');
const btnDownloadSample = document.getElementById('btnDownloadSample');
const btnOpenGuide = document.getElementById('btnOpenGuide');
const btnCloseGuide = document.getElementById('btnCloseGuide');
const guideModal = document.getElementById('guideModal');

// DOM Elements - Tab switcher & DB Tab
const tabForecast = document.getElementById('tabForecast');
const tabDatabase = document.getElementById('tabDatabase');
const tabCustomRules = document.getElementById('tabCustomRules');
const tabHolidays = document.getElementById('tabHolidays');
const contentForecast = document.getElementById('contentForecast');
const contentDatabase = document.getElementById('contentDatabase');
const contentCustomRules = document.getElementById('contentCustomRules');
const contentHolidays = document.getElementById('contentHolidays');
const tabSystemSettings = document.getElementById('tabSystemSettings');
const contentSystem = document.getElementById('contentSystem');

const dbAddForm = document.getElementById('dbAddForm');
const dbCustId = document.getElementById('dbCustId');
const dbCustName = document.getElementById('dbCustName');
const dbCustRule = document.getElementById('dbCustRule');
const dbTableBody = document.getElementById('dbTableBody');
const dbSearchInput = document.getElementById('dbSearchInput');
const btnImportMaster = document.getElementById('btnImportMaster');
const masterFileInput = document.getElementById('masterFileInput');
const btnExportMaster = document.getElementById('btnExportMaster');
const btnDownloadMasterTemplate = document.getElementById('btnDownloadMasterTemplate');

// DOM Elements - Tab 3 (Custom Rule Builder)
const customRuleForm = document.getElementById('customRuleForm');
const ruleName = document.getElementById('ruleName');
const creditTerm = document.getElementById('creditTerm');
const ruleType = document.getElementById('ruleType');
const customDaysVal = document.getElementById('customDaysVal');
const holidayShift = document.getElementById('holidayShift');
const customRulesTableBody = document.getElementById('customRulesTableBody');

const dynamicSpecificDays = document.getElementById('dynamicSpecificDays');
const dynamicWeekdays = document.getElementById('dynamicWeekdays');

// DOM Elements - Tab 4 (Holiday Master)
const holidayAddForm = document.getElementById('holidayAddForm');
const holidayDate = document.getElementById('holidayDate');
const holidayName = document.getElementById('holidayName');
const holidaysTableBody = document.getElementById('holidaysTableBody');
const btnResetHolidays = document.getElementById('btnResetHolidays');

// System Backup & Restore Elements
const btnSystemBackup = document.getElementById('btnSystemBackup');
const btnSystemRestore = document.getElementById('btnSystemRestore');
const systemRestoreInput = document.getElementById('systemRestoreInput');

// Column keywords mapping for SAP Excel headers detection
const COL_MAPPING_KEYWORDS = {
    customer_id: ["customer", "customer code", "customer no.", "customer id", "customer_id", "รหัสลูกค้า", "รหัส", "ลูกหนี้", "เลขที่ลูกค้า", "uid", "cust id", "cust_id", "bill-to no.", "bill-to no"],
    customer_name: ["customer name", "customer_name", "ชื่อลูกค้า", "cust name", "cust_name", "client", "bill-to name"],
    invoice_number: ["invoice number", "invoice_no", "invoice no", "inv no", "inv_no", "เลขที่ใบแจ้งหนี้", "เลขที่ใบเสร็จ", "billing document"],
    invoice_date: ["invoice date", "invoice_date", "inv date", "inv_date", "วันที่ออกบิล", "วันที่ออกใบแจ้งหนี้", "document date", "billing date for billing index and print", "billing date"],
    amount: ["amount", "total", "net value", "จำนวนเงิน", "ยอดเงิน", "ยอดสุทธิ", "amount in lc"]
};

// Initial Setup & Listeners
document.addEventListener('DOMContentLoaded', () => {
    // โหลดกฎการจ่ายเงินแบบกำหนดเองก่อนเพื่อใช้งาน
    loadCustomRules();
    
    // โหลดฐานข้อมูลลูกค้าหลักกลางขึ้นมาทำงาน
    initDatabase();
    
    tabForecast.addEventListener('click', () => switchTab('forecast'));
    tabDatabase.addEventListener('click', () => switchTab('database'));
    tabCustomRules.addEventListener('click', () => switchTab('customRules'));
    tabHolidays.addEventListener('click', () => switchTab('holidays'));
    tabSystemSettings.addEventListener('click', () => switchTab('system'));
    
    // Dropzone Events
    dropZone.addEventListener('click', () => fileInput.click());
    
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });
    
    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });
    
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) {
            handleFile(e.dataTransfer.files[0]);
        }
    });
    
    fileInput.addEventListener('click', (e) => {
        e.target.value = '';
    });

    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            const f = e.target.files[0];
            fileInput.value = '';
            handleFile(f);
        }
    });
    
    btnRemoveFile.addEventListener('click', resetApp);
    btnRecalculate.addEventListener('click', recalculateDates);
    btnExport.addEventListener('click', () => exportResults(false));
    if (btnExportCashFlow) {
        btnExportCashFlow.addEventListener('click', () => exportResults(true));
    }
    btnDownloadSample.addEventListener('click', downloadSampleFile);
    
    // Guide Modal Events
    btnOpenGuide.addEventListener('click', () => {
        const isForecastActive = tabForecast.classList.contains('active');
        const isDatabaseActive = tabDatabase.classList.contains('active');
        const isHolidaysActive = tabHolidays.classList.contains('active');
        const isSystemActive = tabSystemSettings ? tabSystemSettings.classList.contains('active') : false;
        
        const guideForecastPane = document.getElementById('guideForecastPane');
        const guideDatabasePane = document.getElementById('guideDatabasePane');
        const guideCustomRulesPane = document.getElementById('guideCustomRulesPane');
        const guideHolidaysPane = document.getElementById('guideHolidaysPane');
        const guideSystemSettingsPane = document.getElementById('guideSystemSettingsPane');
        
        if (guideForecastPane) guideForecastPane.style.display = 'none';
        if (guideDatabasePane) guideDatabasePane.style.display = 'none';
        if (guideCustomRulesPane) guideCustomRulesPane.style.display = 'none';
        if (guideHolidaysPane) guideHolidaysPane.style.display = 'none';
        if (guideSystemSettingsPane) guideSystemSettingsPane.style.display = 'none';
        
        if (isForecastActive && guideForecastPane) {
            guideForecastPane.style.display = 'block';
        } else if (isDatabaseActive && guideDatabasePane) {
            guideDatabasePane.style.display = 'block';
        } else if (isHolidaysActive && guideHolidaysPane) {
            guideHolidaysPane.style.display = 'block';
        } else if (isSystemActive && guideSystemSettingsPane) {
            guideSystemSettingsPane.style.display = 'block';
        } else if (guideCustomRulesPane) {
            guideCustomRulesPane.style.display = 'block';
        }
        
        const guideConditionsSection = document.getElementById('guideConditionsSection');
        if (guideConditionsSection) {
            if (isHolidaysActive || isSystemActive) {
                guideConditionsSection.style.display = 'none';
            } else {
                guideConditionsSection.style.display = 'block';
            }
        }
        
        guideModal.style.display = 'flex';
    });
    
    btnCloseGuide.addEventListener('click', () => {
        guideModal.style.display = 'none';
    });
    
    guideModal.addEventListener('click', (e) => {
        if (e.target === guideModal) {
            guideModal.style.display = 'none';
        }
    });

    // Debounce utility to prevent UI lag during typing
    let dbSearchTimeout;
    dbSearchInput.addEventListener('input', (e) => {
        clearTimeout(dbSearchTimeout);
        dbSearchTimeout = setTimeout(() => {
            renderDatabaseTable(e.target.value);
        }, 300);
    });

    let forecastSearchTimeout;
    forecastSearchInput.addEventListener('input', () => {
        clearTimeout(forecastSearchTimeout);
        forecastSearchTimeout = setTimeout(() => {
            renderResultsTable();
        }, 300);
    });

    if (customerRuleSearchInput) {
        customerRuleSearchInput.addEventListener('input', (e) => {
            const filter = e.target.value.toLowerCase().trim();
            const cards = document.querySelectorAll('.customer-card');
            cards.forEach(card => {
                const text = card.textContent.toLowerCase();
                if (text.includes(filter)) {
                    card.style.display = '';
                } else {
                    card.style.display = 'none';
                }
            });
        });
    }

    btnImportMaster.addEventListener('click', () => {
        masterFileInput.value = '';
        masterFileInput.click();
    });

    masterFileInput.addEventListener('click', (e) => {
        e.target.value = '';
    });

    masterFileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            const f = e.target.files[0];
            masterFileInput.value = ''; // เคลียร์ไฟล์อินพุต
            handleMasterImport(f);
        }
    });

    btnExportMaster.addEventListener('click', exportMasterDatabase);
    btnDownloadMasterTemplate.addEventListener('click', downloadMasterTemplateFile);

    // System Backup & Restore Events
    if (btnSystemBackup) btnSystemBackup.addEventListener('click', exportSystemBackup);
    if (btnSystemRestore && systemRestoreInput) {
        btnSystemRestore.addEventListener('click', () => {
            systemRestoreInput.value = '';
            systemRestoreInput.click();
        });
        
        systemRestoreInput.addEventListener('click', (e) => {
            e.target.value = '';
        });
        
        systemRestoreInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                const f = e.target.files[0];
                systemRestoreInput.value = '';
                restoreSystem(f);
            }
        });
    }

    // Bulk Customer Selection & Delete Events
    const selectAllCustDb = document.getElementById('selectAllCustDb');
    const btnBulkDeleteCust = document.getElementById('btnBulkDeleteCust');
    const btnDeselectAllCust = document.getElementById('btnDeselectAllCust');

    if (selectAllCustDb) {
        selectAllCustDb.addEventListener('change', (e) => {
            const filterText = dbSearchInput ? dbSearchInput.value.toLowerCase().trim() : '';
            const filtered = appState.customerMaster.filter(item => {
                return (item.customerId || '').toLowerCase().includes(filterText) || 
                       (item.customerName || '').toLowerCase().includes(filterText);
            });

            if (e.target.checked) {
                filtered.forEach(item => selectedCustIds.add(String(item.customerId)));
            } else {
                filtered.forEach(item => selectedCustIds.delete(String(item.customerId)));
            }
            renderDatabaseTable(dbSearchInput ? dbSearchInput.value : '');
        });
    }

    if (btnDeselectAllCust) {
        btnDeselectAllCust.addEventListener('click', () => {
            selectedCustIds.clear();
            renderDatabaseTable(dbSearchInput ? dbSearchInput.value : '');
        });
    }

    if (btnBulkDeleteCust) {
        btnBulkDeleteCust.addEventListener('click', () => {
            const count = selectedCustIds.size;
            if (count === 0) return;

            const confirmMsg = `⚠️ ยืนยันการลบข้อมูล:\nคุณต้องการลบข้อมูลลูกค้าที่เลือกทั้งหมดจำนวน ${count} รายการ ออกจากฐานข้อมูลกลางใช่หรือไม่?\n\n(การกระทำนี้จะไม่สามารถย้อนกลับได้)`;
            if (confirm(confirmMsg)) {
                appState.customerMaster = appState.customerMaster.filter(item => !selectedCustIds.has(String(item.customerId)));
                selectedCustIds.clear();
                saveDatabase();
                renderDatabaseTable(dbSearchInput ? dbSearchInput.value : '');
                alert(`ลบข้อมูลลูกค้าจำนวน ${count} รายการ เรียบร้อยแล้ว`);
            }
        });
    }

    // Tab 3 Form Control Events
    ruleType.addEventListener('change', handleRuleTypeChange);
    customRuleForm.addEventListener('submit', handleCustomRuleSubmit);

    // Initialize Upload Logs System
    loadUploadLogs();
    checkDailyUploadStatus();
    renderUploadLogs();

    const btnClearLogs = document.getElementById('btnClearLogs');
    if (btnClearLogs) {
        btnClearLogs.addEventListener('click', clearUploadLogs);
    }

    // Theme Toggle Functionality
    const btnToggleTheme = document.getElementById('btnToggleTheme');
    const savedTheme = localStorage.getItem('theme') || 'light';
    
    if (savedTheme === 'light') {
        document.body.classList.add('light-mode');
        btnToggleTheme.innerHTML = '<i class="fa-solid fa-moon"></i> Dark Mode';
    } else {
        document.body.classList.remove('light-mode');
        btnToggleTheme.innerHTML = '<i class="fa-solid fa-sun"></i> Light Mode';
    }

    btnToggleTheme.addEventListener('click', () => {
        const isLight = document.body.classList.toggle('light-mode');
        if (isLight) {
            localStorage.setItem('theme', 'light');
            btnToggleTheme.innerHTML = '<i class="fa-solid fa-moon"></i> Dark Mode';
        } else {
            localStorage.setItem('theme', 'dark');
            btnToggleTheme.innerHTML = '<i class="fa-solid fa-sun"></i> Light Mode';
        }
    });
});

// Switch Tabs between Forecast & Database Manager & Custom Rule Builder
function switchTab(tab) {
    tabForecast.classList.remove('active');
    tabDatabase.classList.remove('active');
    tabCustomRules.classList.remove('active');
    tabHolidays.classList.remove('active');
    if (tabSystemSettings) tabSystemSettings.classList.remove('active');
    
    contentForecast.style.display = 'none';
    contentDatabase.style.display = 'none';
    contentCustomRules.style.display = 'none';
    contentHolidays.style.display = 'none';
    if (contentSystem) contentSystem.style.display = 'none';
    
    if (tab === 'forecast') {
        tabForecast.classList.add('active');
        contentForecast.style.display = 'block';
    } else if (tab === 'database') {
        tabDatabase.classList.add('active');
        contentDatabase.style.display = 'block';
        // Yield to let browser paint tab change before heavy rendering
        setTimeout(() => {
            populateDbCustRuleSelect();
            renderDatabaseTable(dbSearchInput.value);
        }, 10);
    } else if (tab === 'customRules') {
        tabCustomRules.classList.add('active');
        contentCustomRules.style.display = 'block';
        setTimeout(() => renderCustomRulesTable(), 10);
    } else if (tab === 'holidays') {
        tabHolidays.classList.add('active');
        contentHolidays.style.display = 'block';
        if (typeof renderHolidaysTable === 'function') {
            setTimeout(() => renderHolidaysTable(), 10);
        }
    } else if (tab === 'system') {
        if (tabSystemSettings) tabSystemSettings.classList.add('active');
        if (contentSystem) contentSystem.style.display = 'block';
    }
}


// -------------------------------------------------------------
// CASH FLOW CALENDAR UTILITIES
// -------------------------------------------------------------
function getCashFlowBuckets(refDate = new Date()) {
    const now = new Date(refDate);
    const day = now.getDay();
    const diffToMonday = now.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(now.getFullYear(), now.getMonth(), diffToMonday, 0, 0, 0, 0);
    
    const fmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
    
    const getRange = (w) => {
        const start = new Date(monday);
        start.setDate(start.getDate() + (w * 7));
        const end = new Date(start);
        end.setDate(end.getDate() + 4); // Friday
        // For Week 6+, it's open ended, but we still calculate the start date
        return { start, end, label: `(${fmt.format(start).replace(/ /g, '-')} to ${fmt.format(end).replace(/ /g, '-')})` };
    };

    return {
        w1: getRange(0),
        w2: getRange(1),
        w3: getRange(2),
        w4: getRange(3),
        w5: getRange(4),
        w6: { start: getRange(5).start, end: null, label: `(ตั้งแต่ ${fmt.format(getRange(5).start).replace(/ /g, '-')} เป็นต้นไป)` }
    };
}

function categorizeCashFlowDate(predictedDate, buckets) {
    const d = new Date(predictedDate);
    d.setHours(0,0,0,0);
    
    if (d < buckets.w1.start) return 'overdue';
    if (d <= new Date(buckets.w1.start.getTime() + 6*24*60*60*1000)) return 'w1'; // up to Sunday
    if (d <= new Date(buckets.w2.start.getTime() + 6*24*60*60*1000)) return 'w2';
    if (d <= new Date(buckets.w3.start.getTime() + 6*24*60*60*1000)) return 'w3';
    if (d <= new Date(buckets.w4.start.getTime() + 6*24*60*60*1000)) return 'w4';
    if (d <= new Date(buckets.w5.start.getTime() + 6*24*60*60*1000)) return 'w5';
    return 'w6';
}

// -------------------------------------------------------------
// CUSTOM RULE BUILDER SYSTEM (Tab 3)
// -------------------------------------------------------------

function loadCustomRules() {
    try {
        const saved = localStorage.getItem('custom_rules_db');
        appState.customRulesList = saved ? JSON.parse(saved) : [];
    } catch(e) {
        console.error(e);
        appState.customRulesList = [];
    }
    updateMergedRuleLabels();
}

function saveCustomRules() {
    localStorage.setItem('custom_rules_db', JSON.stringify(appState.customRulesList));
    updateMergedRuleLabels();
}

function updateMergedRuleLabels() {
    let merged = Object.assign({}, RULE_LABELS);
    appState.customRulesList.forEach(r => {
        merged[r.id] = r.label;
    });
    appState.ruleLabels = merged;
    
    // Seamlessly update all dropdowns across the UI without refreshing
    if (typeof populateDbCustRuleSelect === 'function') {
        populateDbCustRuleSelect();
    }
    
    const forecastSelects = document.querySelectorAll('#customerRulesGrid .rule-select');
    if (forecastSelects.length > 0) {
        forecastSelects.forEach(select => {
            const currentVal = select.value;
            select.innerHTML = '';
            for (const [ruleVal, ruleLabel] of Object.entries(appState.ruleLabels)) {
                select.innerHTML += `<option value="${ruleVal}">${ruleLabel}</option>`;
            }
            if (select.querySelector(`option[value="${currentVal}"]`)) {
                select.value = currentVal;
            }
        });
    }
}

// Handle Rule Type Dropdown Changes to show/hide dynamic fields
function handleRuleTypeChange() {
    const val = ruleType.value;
    
    // Hide all
    dynamicSpecificDays.style.display = 'none';
    dynamicWeekdays.style.display = 'none';
    
    customDaysVal.removeAttribute('required');
    
    if (val === 'specific_days') {
        dynamicSpecificDays.style.display = 'block';
        customDaysVal.setAttribute('required', 'true');
    } else if (val === 'weekdays') {
        dynamicWeekdays.style.display = 'block';
    }
}

// Handle Submit Form to Create Custom Rule
function handleCustomRuleSubmit(e) {
    e.preventDefault();
    
    const name = ruleName.value.trim();
    const term = parseInt(creditTerm.value);
    const typeVal = ruleType.value;
    const shift = holidayShift.value;
    
    let days = [];
    let weekdays = [];
    let customWeeks = [];
    
    // Validate and extract based on type
    if (typeVal === 'specific_days') {
        days = customDaysVal.value.split(',')
            .map(d => parseInt(d.trim()))
            .filter(d => !isNaN(d) && d >= 1 && d <= 31)
            .sort((a, b) => a - b);
            
        if (days.length === 0) {
            alert('กรุณากรอกวันที่ชำระเงินของเดือนเป็นตัวเลข เช่น 15, 30');
            return;
        }
    } else if (typeVal === 'weekdays') {
        const checkedBoxes = document.querySelectorAll('input[name="customWeekdays"]:checked');
        weekdays = Array.from(checkedBoxes).map(cb => parseInt(cb.value));
        if (weekdays.length === 0) {
            alert('กรุณาเลือกวันในสัปดาห์อย่างน้อย 1 วัน');
            return;
        }
        
        // Extract optional week numbers
        const checkedWeeks = document.querySelectorAll('input[name="customWeeks"]:checked');
        customWeeks = Array.from(checkedWeeks).map(cb => parseInt(cb.value));
    }
    
    // Create Rule ID
    const ruleId = `CUSTOM_${Date.now()}`;
    
    // Construct Label string
    let detailsLabel = `T + ${term} วัน`;
    if (typeVal === 'specific_days') {
        detailsLabel += ` | ลูกค้ากำหนดชำระวันที่: ${days.join(', ')}`;
    } else if (typeVal === 'weekdays') {
        const wNames = weekdays.map(w => ["", "จันทร์", "อังคาร", "พุธ", "พฤหัสฯ", "ศุกร์"][w]).join(', ');
        detailsLabel += ` | ลูกค้ากำหนดชำระวัน: ${wNames}`;
        if (customWeeks && customWeeks.length > 0) {
            detailsLabel += ` (สัปดาห์ที่ ${customWeeks.join(', ')})`;
        }
    } else if (typeVal === 'last_day') {
        detailsLabel += ` | ลูกค้ากำหนดชำระวันสิ้นเดือน`;
    } else if (typeVal === 'first_working') {
        detailsLabel += ` | ลูกค้ากำหนดชำระวันทำการแรกของเดือนถัดไป`;
    } else if (typeVal === 'last_working') {
        detailsLabel += ` | ลูกค้ากำหนดชำระวันทำการสุดท้ายของเดือน`;
    }
    
    const shiftText = shift === 'forward' ? 'เลื่อนไปวันทำการถัดไป' : 'เลื่อนมาวันทำการก่อนหน้า';
    const finalLabel = `${name} (${detailsLabel} - ${shiftText})`;
    
    const newRule = {
        id: ruleId,
        label: finalLabel,
        creditTerm: term,
        type: typeVal,
        days: days,
        weekdays: weekdays,
        weeks: customWeeks || [],
        holidayShift: shift
    };
    
    appState.customRulesList.push(newRule);
    saveCustomRules();
    renderCustomRulesTable();
    
    // Reset Form
    ruleName.value = '';
    customDaysVal.value = '';
    document.querySelectorAll('input[name="customWeekdays"]').forEach(cb => cb.checked = false);
    document.querySelectorAll('input[name="customWeeks"]').forEach(cb => cb.checked = false);
    ruleType.value = 't_only';
    handleRuleTypeChange();
    
    alert('บันทึกและสร้างสูตรเงื่อนไขสำเร็จแล้ว! คุณสามารถใช้สูตรนี้ในการตั้งค่าลูกค้าได้ทันที');
}

// Render Custom Rules Table List
function renderCustomRulesTable() {
    customRulesTableBody.innerHTML = '';
    
    if (appState.customRulesList.length === 0) {
        customRulesTableBody.innerHTML = `
            <tr>
                <td colspan="3" style="text-align: center; color: var(--text-muted); padding: 3rem;">
                    ยังไม่มีสูตรเงื่อนไขแบบกำหนดเองในระบบ
                </td>
            </tr>
        `;
        return;
    }
    
    appState.customRulesList.forEach(r => {
        const row = document.createElement('tr');
        
        let desc = `เครดิต T+${r.creditTerm} วัน`;
        if (r.type === 'specific_days') desc += ` | ลูกค้ากำหนดชำระวันที่: ${r.days.join(', ')} `;
        else if (r.type === 'weekdays') {
            desc += ` | ลูกค้ากำหนดชำระวัน: ${r.weekdays.map(w => ["", "จ.", "อ.", "พ.", "พฤ.", "ศ."][w]).join(', ')} `;
            if (r.weeks && r.weeks.length > 0) {
                desc += `(สัปดาห์ที่ ${r.weeks.join(', ')}) `;
            }
        }
        else if (r.type === 'last_day') desc += ` | ลูกค้ากำหนดชำระวันสิ้นเดือน `;
        else if (r.type === 'first_working') desc += ` | ลูกค้ากำหนดชำระวันทำการแรกของเดือนถัดไป `;
        else if (r.type === 'last_working') desc += ` | ลูกค้ากำหนดชำระวันทำการสุดท้ายของเดือน `;
        
        desc += ` | วันหยุด: ${r.holidayShift === 'forward' ? 'เลื่อนไปวันทำการถัดไป' : 'เลื่อนมาวันทำการก่อนหน้า'}`;
        
        row.innerHTML = `
            <td style="font-family: var(--font-heading); font-weight: 600;">${r.label.split(' (')[0]}</td>
            <td style="color: var(--text-muted); font-size: 0.82rem;">${desc}</td>
            <td style="text-align: center;">
                <button class="btn-icon text-danger btn-delete-custom-rule" data-id="${r.id}">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </td>
        `;
        
        customRulesTableBody.appendChild(row);
    });
    
    // Connect Delete buttons
    document.querySelectorAll('.btn-delete-custom-rule').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = btn.getAttribute('data-id');
            if (confirm('คุณต้องการลบสูตรเงื่อนไขที่กำหนดเองนี้ใช่หรือไม่? การลบนี้อาจส่งผลกระทบต่อลูกค้าที่ใช้สูตรนี้อยู่')) {
                deleteCustomRule(id);
            }
        });
    });
}

function deleteCustomRule(id) {
    appState.customRulesList = appState.customRulesList.filter(r => r.id !== id);
    saveCustomRules();
    renderCustomRulesTable();
}

// Helper to fill database setup select options
let tsDbCustRule = null;
let tsEditCustRule = null;
function populateDbCustRuleSelect() {
    const dbVal = dbCustRule.value;
    const editCustRule = document.getElementById('editCustRule');
    const editVal = editCustRule ? editCustRule.value : null;

    if (tsDbCustRule) { tsDbCustRule.destroy(); tsDbCustRule = null; }
    if (tsEditCustRule) { tsEditCustRule.destroy(); tsEditCustRule = null; }

    dbCustRule.innerHTML = '';
    if (editCustRule) editCustRule.innerHTML = '';
    
    const labels = appState.ruleLabels;
    for (const [ruleVal, ruleLabel] of Object.entries(labels)) {
        dbCustRule.innerHTML += `<option value="${ruleVal}">${ruleLabel}</option>`;
        if (editCustRule) editCustRule.innerHTML += `<option value="${ruleVal}">${ruleLabel}</option>`;
    }
    
    if (dbVal && dbCustRule.querySelector(`option[value="${dbVal}"]`)) dbCustRule.value = dbVal;
    if (editCustRule && editVal && editCustRule.querySelector(`option[value="${editVal}"]`)) editCustRule.value = editVal;

    tsDbCustRule = new TomSelect(dbCustRule, { create: false, sortField: { field: 'text', direction: 'asc' }, placeholder: 'ค้นหาเงื่อนไข...', dropdownParent: 'body', plugins: ['dropdown_input'] });
    if (editCustRule) tsEditCustRule = new TomSelect(editCustRule, { create: false, sortField: { field: 'text', direction: 'asc' }, placeholder: 'ค้นหาเงื่อนไข...', dropdownParent: 'body', plugins: ['dropdown_input'] });
}

// -------------------------------------------------------------
// DATABASE CONTROLS (LocalStorage & Import/Export)
// -------------------------------------------------------------

// Initialize database
function initDatabase() {
    const data = localStorage.getItem('customer_master_db_v2');
    if (data) {
        appState.customerMaster = JSON.parse(data);
    } else {
        appState.customerMaster = [];
    }
    
    // Database is now lazily populated from SAP uploads!
    
    // Populate appState.ruleLabels with all DB rules first
    if (typeof PRELOADED_CUSTOMERS !== 'undefined') {
        Object.values(PRELOADED_CUSTOMERS).forEach(c => {
            if (c.billingPlans) {
                c.billingPlans.forEach(p => {
                    let np = normalizeRule(p);
                    if (!appState.ruleLabels[np]) {
                        appState.ruleLabels[np] = np;
                    }
                });
            }
        });
    }
    
    // เพิ่มตัวเลือกเงื่อนไขในฟอร์มของหน้า DB
    populateDbCustRuleSelect();
    
    // ตั้งค่าลอจิกส่งฟอร์มบันทึก
    dbAddForm.addEventListener('submit', (e) => {
        e.preventDefault();
        let custId = dbCustId.value.trim();
        // Remove leading zeros to prevent duplicates from SAP vs non-SAP formats (e.g., 0001104532 vs 1104532)
        custId = custId.replace(/^0+/, '');
        if (custId === '') custId = '0'; // Fallback if they entered "000"
        
        const custName = dbCustName.value.trim();
        const rule = dbCustRule.value;
        
        const existsIdx = appState.customerMaster.findIndex(item => {
            const dbIdClean = String(item.customerId).trim().replace(/^0+/, '').toLowerCase();
            return dbIdClean === custId.toLowerCase();
        });
        if (existsIdx !== -1) {
            const oldItem = appState.customerMaster[existsIdx];
            const oldRuleLabel = appState.ruleLabels[oldItem.rule] || oldItem.rule;
            const newRuleLabel = appState.ruleLabels[rule] || rule;
            
            const msg = `⚠️ ตรวจพบรหัสลูกค้าซ้ำซ้อน:\nรหัสลูกค้า "${custId}" มีอยู่ในระบบแล้ว!\n\n• ข้อมูลเดิมในระบบ: "${oldItem.customerName}" (เงื่อนไข: ${oldRuleLabel})\n• ข้อมูลใหม่ที่กรอก: "${custName}" (เงื่อนไข: ${newRuleLabel})\n\nคุณต้องการ "แทนที่ (Replace)" ข้อมูลเดิมด้วยข้อมูลใหม่ใช่หรือไม่?\n\n- กด [ตกลง / OK] เพื่อแทนที่ด้วยข้อมูลใหม่\n- กด [ยกเลิก / Cancel] เพื่อคงข้อมูลเดิมไว้`;
            if (!confirm(msg)) {
                return;
            }
            appState.customerMaster[existsIdx] = { customerId: custId, customerName: custName, rule: rule };
        } else {
            appState.customerMaster.push({ customerId: custId, customerName: custName, rule: rule });
        }
        
        // Mark as recently edited so it sorts to the top of the DB table instantly
        if (!appState.recentlyEdited) appState.recentlyEdited = new Set();
        appState.recentlyEdited.add(custName);
        
        saveDatabase();
        renderDatabaseTable(dbSearchInput.value);
        
        // Auto-sync to Forecast panel if this customer is currently loaded
        if (appState.customerRules[custName]) {
            appState.customerRules[custName].rule = rule;
            
            // Auto-update baseline based on rule
            let newTerm = 30;
            if (rule === 'T45') newTerm = 45;
            else if (rule === 'T60') newTerm = 60;
            else if (rule.startsWith('CUSTOM_')) {
                const customObj = appState.customRulesList.find(r => r.id === rule);
                if (customObj && customObj.creditTerm) newTerm = customObj.creditTerm;
            }
            appState.customerRules[custName].baseline = newTerm;
            
            // Update the DOM if it exists
            const selectEl = document.querySelector(`.rule-select[data-customer="${custName}"]`);
            if (selectEl) selectEl.value = rule;
            
            const baselineEl = document.querySelector(`.baseline-input[data-customer="${custName}"]`);
            if (baselineEl) baselineEl.value = newTerm;
            
            recalculateDates();
        }
        
        // รีเซ็ตฟอร์ม
        dbCustId.value = '';
        dbCustName.value = '';
        
        const submitBtn = dbAddForm.querySelector('button[type="submit"]');
        submitBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> บันทึกข้อมูลลูกค้า';
        submitBtn.classList.add('btn-primary');
        submitBtn.classList.remove('btn-success');
        
        alert('บันทึกข้อมูลลูกค้าเรียบร้อยแล้ว');
    });
}

function saveDatabase() {
    localStorage.setItem('customer_master_db_v2', JSON.stringify(appState.customerMaster));
}

// Selection State for Bulk Customer Operations
const selectedCustIds = new Set();

function updateBulkActionUI(filteredItems = []) {
    const bulkBar = document.getElementById('dbBulkActions');
    const countSpan = document.getElementById('selectedCustCount');
    const deleteNumSpan = document.getElementById('bulkDeleteNum');
    const selectAllCb = document.getElementById('selectAllCustDb');
    
    const count = selectedCustIds.size;
    
    if (bulkBar && countSpan && deleteNumSpan) {
        if (count > 0) {
            bulkBar.style.display = 'flex';
            countSpan.textContent = count;
            deleteNumSpan.textContent = count;
        } else {
            bulkBar.style.display = 'none';
        }
    }
    
    if (selectAllCb && filteredItems.length > 0) {
        const allVisibleSelected = filteredItems.every(item => selectedCustIds.has(String(item.customerId)));
        const someVisibleSelected = filteredItems.some(item => selectedCustIds.has(String(item.customerId)));
        selectAllCb.checked = allVisibleSelected;
        selectAllCb.indeterminate = (!allVisibleSelected && someVisibleSelected);
    } else if (selectAllCb) {
        selectAllCb.checked = false;
        selectAllCb.indeterminate = false;
    }
}

// Render Database list table in DB view
function renderDatabaseTable(filterText = '') {
    dbTableBody.innerHTML = '';
    const cleanFilter = filterText.toLowerCase().trim();
    
    const filtered = appState.customerMaster.filter(item => {
        return (item.customerId || '').toLowerCase().includes(cleanFilter) || 
               (item.customerName || '').toLowerCase().includes(cleanFilter);
    });
    
    // Sort logic for Database table (EDITED -> NEW -> REVIEW -> Default)
    filtered.sort((a, b) => {
        const isEditedA = appState.recentlyEdited && appState.recentlyEdited.has(a.customerName);
        const isEditedB = appState.recentlyEdited && appState.recentlyEdited.has(b.customerName);
        const isNewA = (a.rule === 'new_customer' || a.rule === 'NEW_CUSTOMER');
        const isNewB = (b.rule === 'new_customer' || b.rule === 'NEW_CUSTOMER');
        const isRevA = appState.recentlyAutoMatched && appState.recentlyAutoMatched.has(a.customerName);
        const isRevB = appState.recentlyAutoMatched && appState.recentlyAutoMatched.has(b.customerName);
        
        if (isEditedA && !isEditedB) return -1;
        if (!isEditedA && isEditedB) return 1;
        if (isNewA && !isNewB) return -1;
        if (!isNewA && isNewB) return 1;
        if (isRevA && !isRevB) return -1;
        if (!isRevA && isRevB) return 1;
        
        return String(a.customerId).localeCompare(String(b.customerId), 'th');
    });
    
    if (filtered.length === 0) {
        dbTableBody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; color: var(--text-muted); padding: 3rem;">
                    <i class="fa-solid fa-folder-open" style="font-size: 1.8rem; margin-bottom: 0.5rem; display: block; opacity: 0.5;"></i>
                    ไม่พบข้อมูลลูกค้าที่ค้นหา
                </td>
            </tr>
        `;
        updateBulkActionUI(filtered);
        return;
    }
    
    filtered.forEach(item => {
        const row = document.createElement('tr');
        let ruleLabel = appState.ruleLabels[item.rule] || item.rule;
        if (item.rule === 'NEW_CUSTOMER' || item.rule === 'new_customer') {
            ruleLabel = 'New Customer';
        }
        const isChecked = selectedCustIds.has(String(item.customerId));
        
        row.innerHTML = `
            <td style="text-align: center;">
                <input type="checkbox" class="cust-row-select" data-id="${escapeHTML(item.customerId)}" ${isChecked ? 'checked' : ''} style="cursor: pointer; width: 16px; height: 16px; accent-color: var(--primary);">
            </td>
            <td style="font-family: var(--font-heading); font-weight: 600; text-align: center;">${escapeHTML(item.customerId)}</td>
            <td>
                ${escapeHTML(item.customerName)}
                ${(item.rule === 'NEW_CUSTOMER' || item.rule === 'new_customer') 
                    ? `<span class="badge-new-cust" style="margin-left: 0.5rem; background: rgba(239, 68, 68, 0.15); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.3); padding: 2px 6px; border-radius: 4px; font-size: 0.7rem;"><i class="fa-solid fa-triangle-exclamation"></i> Action Required</span>` 
                    : (appState.recentlyEdited && appState.recentlyEdited.has(item.customerName))
                        ? `<span class="badge-success-cust" style="margin-left: 0.5rem; background: rgba(34, 197, 94, 0.15); color: #16a34a; border: 1px solid rgba(34, 197, 94, 0.3); padding: 2px 6px; border-radius: 4px; font-size: 0.7rem;"><i class="fa-solid fa-check-circle"></i> Saved</span>`
                        : (appState.recentlyAutoMatched && appState.recentlyAutoMatched.has(item.customerName)) 
                            ? `<span class="badge-review-cust" style="margin-left: 0.5rem; background: rgba(234, 179, 8, 0.15); color: #ca8a04; border: 1px solid rgba(234, 179, 8, 0.3); padding: 2px 6px; border-radius: 4px; font-size: 0.7rem;"><i class="fa-solid fa-eye"></i> Review (Auto-Matched)</span>` 
                            : ''}
            </td>
            <td style="text-align: center;"><span class="badge rule-badge">${ruleLabel}</span></td>
            <td style="text-align: center;">
                <button class="btn-icon btn-edit-cust" data-id="${escapeHTML(item.customerId)}" style="color: var(--primary); margin-right: 0.5rem;" title="แก้ไขเงื่อนไข">
                    <i class="fa-solid fa-pen-to-square"></i>
                </button>
                <button class="btn-icon text-danger btn-delete-cust" data-id="${escapeHTML(item.customerId)}" title="ลบข้อมูล">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </td>
        `;
        
        dbTableBody.appendChild(row);
    });
    
    updateBulkActionUI(filtered);
    
    // เชื่อมต่อ Event Checkbox รายบรรทัด
    document.querySelectorAll('.cust-row-select').forEach(cb => {
        cb.addEventListener('change', (e) => {
            const id = e.target.getAttribute('data-id');
            if (e.target.checked) {
                selectedCustIds.add(String(id));
            } else {
                selectedCustIds.delete(String(id));
            }
            updateBulkActionUI(filtered);
        });
    });
    
    // เชื่อมต่อปุ่มแก้ไข
    document.querySelectorAll('.btn-edit-cust').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = btn.getAttribute('data-id');
            editCustomerRule(id);
        });
    });
    
    // เชื่อมต่อปุ่มลบเดี่ยว
    document.querySelectorAll('.btn-delete-cust').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = btn.getAttribute('data-id');
            if (confirm(`คุณต้องการลบข้อมูลรหัสลูกค้า ${id} ออกจากฐานข้อมูลกลางใช่หรือไม่?`)) {
                selectedCustIds.delete(String(id));
                deleteCustomer(id);
            }
        });
    });
}

function editCustomerRule(custId) {
    const cust = appState.customerMaster.find(c => String(c.customerId) === String(custId));
    if (!cust) return;
    
    const editModal = document.getElementById('editCustomerModal');
    const editCustId = document.getElementById('editCustId');
    const editCustName = document.getElementById('editCustName');
    const editCustRule = document.getElementById('editCustRule');
    
    if (editModal && editCustId && editCustName && editCustRule) {
        editCustId.value = cust.customerId;
        editCustName.value = cust.customerName;
        
        if (tsEditCustRule) {
            tsEditCustRule.setValue(cust.rule);
        } else {
            editCustRule.value = cust.rule;
        }
        
        editModal.style.display = 'flex';
    }
}

// Setup Event Listeners for Edit Modal & Conflict Modal
let pendingImportConflict = null;

document.addEventListener('DOMContentLoaded', () => {
    // Edit Modal
    const editModal = document.getElementById('editCustomerModal');
    const btnCloseEditModal = document.getElementById('btnCloseEditModal');
    const btnCancelEdit = document.getElementById('btnCancelEdit');
    const editCustomerForm = document.getElementById('editCustomerForm');
    
    if (btnCloseEditModal) btnCloseEditModal.addEventListener('click', () => editModal.style.display = 'none');
    if (btnCancelEdit) btnCancelEdit.addEventListener('click', () => editModal.style.display = 'none');
    
    if (editModal) {
        editModal.addEventListener('click', (e) => {
            if (e.target === editModal) editModal.style.display = 'none';
        });
    }
    
    if (editCustomerForm) {
        editCustomerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const custId = document.getElementById('editCustId').value;
            const custName = document.getElementById('editCustName').value.trim();
            const rule = document.getElementById('editCustRule').value;
            
            const existsIdx = appState.customerMaster.findIndex(item => String(item.customerId) === String(custId));
            if (existsIdx !== -1) {
                const oldName = appState.customerMaster[existsIdx].customerName;
                appState.customerMaster[existsIdx].customerName = custName;
                appState.customerMaster[existsIdx].rule = rule;
                saveDatabase();
                
                // Set the recentlyEdited flag so they stay pinned at the top
                if (!appState.recentlyEdited) appState.recentlyEdited = new Set();
                appState.recentlyEdited.add(custName);
                
                // If on database tab, refresh table
                const dbSearchInput = document.getElementById('dbSearchInput');
                if (dbSearchInput) {
                    renderDatabaseTable(dbSearchInput.value);
                }
                
                // Auto-sync active forecast session
                if (appState.customerRules && appState.customerRules[oldName]) {
                    if (oldName !== custName) {
                        appState.customerRules[custName] = appState.customerRules[oldName];
                        delete appState.customerRules[oldName];
                        
                        // Update records that match oldName
                        appState.records.forEach(r => {
                            if (r.customer_name === oldName) r.customer_name = custName;
                        });
                    }
                    appState.customerRules[custName].rule = rule;
                    
                    if (appState.recentlyAutoMatched && appState.recentlyAutoMatched.has(oldName)) {
                        appState.recentlyAutoMatched.delete(oldName);
                    }
                    
                    // Re-render Forecast UI dynamically
                    renderCustomerRulesPanel();
                    recalculateDates();
                }
                
                alert('อัปเดตข้อมูลลูกค้าเรียบร้อยแล้ว');
                editModal.style.display = 'none';
            }
        });
    }

    // Conflict Resolution Modal
    const conflictModal = document.getElementById('conflictCustomerModal');
    const btnCloseConflictModal = document.getElementById('btnCloseConflictModal');
    const btnCancelConflict = document.getElementById('btnCancelConflict');
    const btnSelectAllReplace = document.getElementById('btnSelectAllReplace');
    const btnSelectAllKeep = document.getElementById('btnSelectAllKeep');
    const btnApplyConflictResolution = document.getElementById('btnApplyConflictResolution');

    if (btnCloseConflictModal) {
        btnCloseConflictModal.addEventListener('click', () => {
            if (conflictModal) conflictModal.style.display = 'none';
            pendingImportConflict = null;
        });
    }

    if (btnCancelConflict) {
        btnCancelConflict.addEventListener('click', () => {
            if (conflictModal) conflictModal.style.display = 'none';
            pendingImportConflict = null;
        });
    }

    if (btnSelectAllReplace) {
        btnSelectAllReplace.addEventListener('click', () => {
            const selects = document.querySelectorAll('.conflict-action-select');
            selects.forEach(s => s.value = 'replace');
        });
    }

    if (btnSelectAllKeep) {
        btnSelectAllKeep.addEventListener('click', () => {
            const selects = document.querySelectorAll('.conflict-action-select');
            selects.forEach(s => s.value = 'keep');
        });
    }

    if (btnApplyConflictResolution) {
        btnApplyConflictResolution.addEventListener('click', () => {
            if (!pendingImportConflict) return;

            const { conflicts, newEntries, fileName } = pendingImportConflict;
            let replacedCount = 0;
            let keptCount = 0;

            // Apply decisions for conflicts
            conflicts.forEach((c, idx) => {
                const select = document.getElementById(`conflictAction_${idx}`);
                const action = select ? select.value : 'replace';

                if (action === 'replace') {
                    appState.customerMaster[c.existsIdx] = {
                        customerId: c.newCust.customerId,
                        customerName: c.newCust.customerName,
                        rule: c.newCust.rule
                    };
                    replacedCount++;
                } else {
                    keptCount++;
                }
            });

            // Add all non-conflicting new entries
            newEntries.forEach(item => {
                appState.customerMaster.push(item);
            });

            saveDatabase();
            renderDatabaseTable();

            const totalAffected = replacedCount + newEntries.length;
            logUploadEvent(fileName, 'Customer Database', totalAffected);

            if (conflictModal) conflictModal.style.display = 'none';
            pendingImportConflict = null;

            alert(`นำเข้าข้อมูลลูกค้าเสร็จสมบูรณ์:\n• เพิ่มลูกค้าใหม่: ${newEntries.length} รายการ\n• แทนที่ข้อมูลเดิม: ${replacedCount} รายการ\n• คงข้อมูลเดิมไว้: ${keptCount} รายการ`);
        });
    }
});

function deleteCustomer(custId) {
    appState.customerMaster = appState.customerMaster.filter(item => String(item.customerId) !== String(custId));
    saveDatabase();
    renderDatabaseTable(dbSearchInput.value);
}

// -------------------------------------------------------------
// EXCEL MANAGEMENT FOR DATABASE (Import/Export/Template)
// -------------------------------------------------------------

function showConflictModal(conflicts, newEntries, fileName) {
    pendingImportConflict = { conflicts, newEntries, fileName };
    const tbody = document.getElementById('conflictTableBody');
    if (!tbody) return;

    tbody.innerHTML = '';

    conflicts.forEach((c, idx) => {
        const oldRuleLabel = appState.ruleLabels[c.oldCust.rule] || c.oldCust.rule;
        const newRuleLabel = appState.ruleLabels[c.newCust.rule] || c.newCust.rule;

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="text-align: center; font-weight: 700; color: var(--primary);">${c.newCust.customerId}</td>
            <td>
                <div style="font-weight: 600; color: #ff8888;">${c.oldCust.customerName}</div>
                <div style="font-size: 0.82rem; color: var(--text-muted);"><i class="fa-solid fa-tag"></i> ${oldRuleLabel}</div>
            </td>
            <td>
                <div style="font-weight: 600; color: #55ff99;">${c.newCust.customerName}</div>
                <div style="font-size: 0.82rem; color: var(--text-muted);"><i class="fa-solid fa-tag"></i> ${newRuleLabel}</div>
            </td>
            <td style="text-align: center;">
                <select id="conflictAction_${idx}" class="conflict-action-select" style="padding: 0.4rem 0.6rem; border-radius: 6px; font-size: 0.85rem; background: rgba(10, 14, 26, 0.9); color: #fff; border: 1px solid var(--border-color); width: 100%;">
                    <option value="replace" selected>🔄 แทนที่ข้อมูลเดิม</option>
                    <option value="keep">🛡️ คงข้อมูลเดิมไว้</option>
                </select>
            </td>
        `;
        tbody.appendChild(tr);
    });

    const conflictModal = document.getElementById('conflictCustomerModal');
    if (conflictModal) {
        conflictModal.style.display = 'flex';
    }
}

// Import Master Customer Database from Excel
function handleMasterImport(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
            
            if (rawJson.length < 2) {
                throw new Error("ไฟล์ไม่มีข้อมูลลูกค้าหรือไม่มีแถวข้อมูล");
            }
            
            const headers = rawJson[0];
            const getColIdx = (keywords) => {
                return headers.findIndex(h => keywords.some(k => String(h).toLowerCase().trim().includes(k)));
            };
            
            const idIdx = getColIdx(["customer id", "customer_id", "รหัสลูกค้า", "id"]);
            const nameIdx = getColIdx(["customer name", "customer_name", "ชื่อลูกค้า", "name"]);
            const ruleIdx = getColIdx(["rule", "behavior", "เงื่อนไข", "เงื่อนไขการชำระเงิน", "payment rule", "payment_rule"]);
            
            if (idIdx === -1 || nameIdx === -1 || ruleIdx === -1) {
                throw new Error("ไม่พบคอลัมน์หลักที่ต้องการ (คอลัมน์รหัสลูกค้า, ชื่อลูกค้า, และเงื่อนไขการชำระเงิน)");
            }
            
            const newEntries = [];
            const conflicts = [];
            
            for (let i = 1; i < rawJson.length; i++) {
                const row = rawJson[i];
                if (row.length === 0) continue;
                
                let custId = String(row[idIdx] || "").trim().replace(/^0+/, '');
                if (custId === '') custId = '0';
                const custName = String(row[nameIdx] || "").trim();
                const ruleRaw = String(row[ruleIdx] || "").trim();
                
                if (!custId || !custName || !ruleRaw) continue;
                
                // จับคู่ Rule Code หรือหากพิมพ์ภาษาไทยมา ให้พยายามเทียบกับ Label
                let matchedRule = RULE_DEFAULT_T30;
                for (const [code, label] of Object.entries(appState.ruleLabels)) {
                    if (code.toLowerCase() === ruleRaw.toLowerCase() || 
                        label.toLowerCase().includes(ruleRaw.toLowerCase()) || 
                        ruleRaw.toLowerCase().includes(code.toLowerCase())) {
                        matchedRule = code;
                        break;
                    }
                }
                
                const newCustItem = { customerId: custId, customerName: custName, rule: matchedRule };
                
                const existsIdx = appState.customerMaster.findIndex(item => {
                    const dbIdClean = String(item.customerId).trim().replace(/^0+/, '').toLowerCase();
                    return dbIdClean === custId.toLowerCase();
                });
                
                if (existsIdx !== -1) {
                    const oldCust = appState.customerMaster[existsIdx];
                    const isIdentical = (oldCust.customerName.trim().toLowerCase() === custName.toLowerCase() && oldCust.rule === matchedRule);
                    if (!isIdentical) {
                        conflicts.push({
                            existsIdx: existsIdx,
                            oldCust: oldCust,
                            newCust: newCustItem
                        });
                    }
                } else {
                    newEntries.push(newCustItem);
                }
            }
            
            // If conflicts exist, open interactive Conflict Resolution Modal
            if (conflicts.length > 0) {
                showConflictModal(conflicts, newEntries, file.name);
            } else {
                newEntries.forEach(item => appState.customerMaster.push(item));
                saveDatabase();
                renderDatabaseTable();
                logUploadEvent(file.name, 'Customer Database', newEntries.length);
                alert(`นำเข้าข้อมูลลูกค้าจาก Excel สำเร็จแล้ว ${newEntries.length} รายการ`);
            }
            
        } catch (error) {
            alert(`เกิดข้อผิดพลาดในการนำเข้าฐานข้อมูล: ${error.message}`);
        }
    };
    reader.readAsArrayBuffer(file);
}

// Export Master Customer Database to Excel
function exportMasterDatabase() {
    if (appState.customerMaster.length === 0) {
        alert('ไม่มีข้อมูลลูกค้าในฐานข้อมูลกลางสำหรับส่งออก');
        return;
    }
    
    const exportData = appState.customerMaster.map(item => ({
        "Customer ID": item.customerId,
        "Customer Name": item.customerName,
        "Payment Rule Code": item.rule,
        "Payment Rule Description": appState.ruleLabels[item.rule] || item.rule
    }));
    
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    
    ws['!cols'] = [
        {wch: 15}, // ID
        {wch: 35}, // Name
        {wch: 25}, // Rule Code
        {wch: 40}  // Rule Desc
    ];
    
    XLSX.utils.book_append_sheet(wb, ws, "Customer Master Database");
    XLSX.writeFile(wb, "customer_master_database.xlsx");
}

// Download Customer Database Import Template
function downloadMasterTemplateFile() {
    const templateData = [
        {
            "Customer ID": "ระบุรหัสลูกค้าที่นี่",
            "Customer Name": "ระบุชื่อลูกค้าที่นี่",
            "Payment Rule": "ระบุรหัสกฎ (ดูได้ที่ชีตอ้างอิง)"
        }
    ];
    
    let refData = [];
    for (const [code, label] of Object.entries(appState.ruleLabels)) {
        refData.push({
            "Payment Rule Code (พิมพ์ใส่คอลัมน์ Rule)": code,
            "ความหมาย / เงื่อนไขที่ผูกในระบบ": label
        });
    }
    
    const wb = XLSX.utils.book_new();
    
    const wsTemplate = XLSX.utils.json_to_sheet(templateData);
    wsTemplate['!cols'] = [
        {wch: 15},
        {wch: 35},
        {wch: 30}
    ];
    XLSX.utils.book_append_sheet(wb, wsTemplate, "Template นำเข้าข้อมูล");
    
    const wsRef = XLSX.utils.json_to_sheet(refData);
    wsRef['!cols'] = [
        {wch: 35},
        {wch: 45}
    ];
    XLSX.utils.book_append_sheet(wb, wsRef, "รหัสและเงื่อนไขอ้างอิง");
    
    XLSX.writeFile(wb, "customer_master_import_template.xlsx");
}

// -------------------------------------------------------------
// SYSTEM FULL BACKUP AND RESTORE
// -------------------------------------------------------------
function exportSystemBackup() {
    const backupData = {
        timestamp: new Date().toISOString(),
        customerMaster: appState.customerMaster || [],
        customRules: JSON.parse(localStorage.getItem('custom_rules_db') || '[]'),
        holidays: JSON.parse(localStorage.getItem('invoice_app_holidays') || '[]'),
        uploadLogs: appState.uploadLogs || []
    };
    
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2));
    const downloadAnchorNode = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0,10).replace(/-/g, '');
    
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `system_backup_${dateStr}.json`);
    document.body.appendChild(downloadAnchorNode); // required for firefox
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
}

function restoreSystem(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            if (!data.customerMaster) throw new Error("ไฟล์ Backup ไม่ถูกต้อง");
            
            // 1. Restore Custom Rules
            if (data.customRules && Array.isArray(data.customRules)) {
                localStorage.setItem('custom_rules_db', JSON.stringify(data.customRules));
                loadCustomRules(); // รีโหลดเข้าสู่ระบบ
            }
            
            // 2. Restore Holidays
            if (data.holidays && Array.isArray(data.holidays)) {
                localStorage.setItem('invoice_app_holidays', JSON.stringify(data.holidays));
                initHolidays(); // รีโหลดเข้าสู่ระบบ
                renderHolidaysTable();
            }
            
            // 3. Restore Customers & Logs
            appState.customerMaster = data.customerMaster || [];
            appState.uploadLogs = data.uploadLogs || [];
            saveDatabase();
            localStorage.setItem('upload_logs', JSON.stringify(appState.uploadLogs));
            renderDatabaseTable();
            renderUploadLogs();
            
            alert('กู้คืนระบบจากไฟล์สำรองสำเร็จแล้ว! ข้อมูลทั้งหมดกลับมา 100%');
        } catch (err) {
            alert(`เกิดข้อผิดพลาดในการกู้คืนระบบ: ${err.message}`);
        }
    };
    reader.readAsText(file);
}

// -------------------------------------------------------------
// SAP INVOICE PROCESSOR WITH AUTO-MATCHING DATABASE
// -------------------------------------------------------------

// Download SAP empty template
function downloadSampleFile() {
    const headers = [
        "Billing date for billing index and print", "Billing Document", "Customer Group 2", 
        "Bill-to name", "Sales Document", "QQ Number", "Your Reference", "Short text for billing Item", 
        "Amount in LC", "Local Currency", "Sales unit", "Customer Comment", "Reference Invoice", 
        "Accounting Document", "Billing document is cancelled", "Bill-to No.", "Material Group", 
        "Material Number", "Order Number", "SD Document Currency", "Tax classification 1 for customer", 
        "Business Place", "Billing item", "Actual Invoiced Quantity", "Base Unit of Measure", 
        "Billing quantity in stockkeeping unit", "Plant", "Tax classification material", 
        "Customer purchase order number", "Billing Type", "Sales Document Type"
    ];
    
    const ws = XLSX.utils.aoa_to_sheet([headers]);
    const wb = XLSX.utils.book_new();
    
    ws['!cols'] = headers.map(() => ({ wch: 20 }));
    
    XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
    XLSX.writeFile(wb, "SAP_Import_Sample_Template.xlsx");
}

// Handle file loading
function handleFile(file) {
    const allowedExtensions = ['.xlsx', '.xls', '.xlsm', '.csv'];
    const hasValidExtension = allowedExtensions.some(ext => file.name.toLowerCase().endsWith(ext));
    if (!hasValidExtension) {
        alert('กรุณาเลือกไฟล์ที่รองรับ (.xlsx, .xls, .xlsm หรือ .csv) เท่านั้น');
        return;
    }
    
    appState.file = file;
    fileName.textContent = file.name;
    fileSize.textContent = `${(file.size / 1024).toFixed(1)} KB`;
    
    dropZone.style.display = 'none';
    fileInfo.style.display = 'flex';
    
    parseExcelLocal(file);
}

// Parse Excel Date Code
function parseExcelDate(val) {
    if (!val) return null;
    if (val instanceof Date) return val;
    
    if (typeof val === 'number') {
        const utcDays = Math.floor(val - 25569);
        const utcValue = utcDays * 86400 * 1000;
        const dateInfo = new Date(utcValue);
        return new Date(dateInfo.getFullYear(), dateInfo.getMonth(), dateInfo.getDate());
    }
    
    const strVal = String(val).trim().split(' ')[0];
    const splitters = ['-', '/', '.'];
    for (let sp of splitters) {
        if (strVal.includes(sp)) {
            const parts = strVal.split(sp);
            if (parts[0].length === 4) {
                return new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
            }
            if (parts[2]?.length === 4) {
                return new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
            }
        }
    }
    
    const parsed = Date.parse(strVal);
    if (!isNaN(parsed)) {
        return new Date(parsed);
    }
    return null;
}

// Try to map raw header names to our fields
function mapHeaders(headers) {
    let mapping = {};
    for (const [field, keywords] of Object.entries(COL_MAPPING_KEYWORDS)) {
        let found = false;
        for (let header of headers) {
            const cleanHeader = String(header).toLowerCase().trim();
            if (keywords.includes(cleanHeader)) {
                mapping[field] = header;
                found = true;
                break;
            }
        }
        if (!found) {
            for (let header of headers) {
                const cleanHeader = String(header).toLowerCase().trim();
                for (let kw of keywords) {
                    if (cleanHeader.includes(kw)) {
                        mapping[field] = header;
                        found = true;
                        break;
                    }
                }
                if (found) break;
            }
        }
    }
    return mapping;
}

// Read Excel file locally in Browser and apply auto-matching DB Rules
function parseExcelLocal(file) {
    loadingArea.style.display = 'flex';
    dashboardArea.style.display = 'none';
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            
            const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
            if (rawJson.length < 2) {
                throw new Error("ไฟล์ Excel ไม่มีข้อมูลเพียงพอ");
            }
            
            const headers = rawJson[0];
            const mapping = mapHeaders(headers);
            console.log("Header Mapping:", mapping);
            
            if (!mapping.customer_id) { throw new Error("ไม่พบคอลัมน์ 'รหัสลูกค้า' (Customer / Customer ID) ในไฟล์ Excel"); }
            if (!mapping.customer_name || !mapping.invoice_date) {
                throw new Error("ไม่พบคอลัมน์หลักที่จำเป็น (ชื่อลูกค้า / Customer Name และ วันที่ออกบิล / Invoice Date)");
            }
            
            let parsedRecords = [];
            let detectedRules = {};
            
            for (let i = 1; i < rawJson.length; i++) {
                const row = rawJson[i];
                if (row.length === 0) continue;
                
                const getRowValue = (field) => {
                    const idx = headers.indexOf(mapping[field]);
                    return idx !== -1 ? row[idx] : null;
                };
                
                const customerName = String(getRowValue("customer_name") || "").trim();
                if (!customerName || customerName === "null" || customerName === "undefined") continue;
                
                const customerId = String(getRowValue("customer_id") || "").trim();
                const invoiceNumber = String(getRowValue("invoice_number") || `INV-${i}`).trim();
                const rawDate = getRowValue("invoice_date");
                const amount = parseFloat(getRowValue("amount") || 0);
                
                const invoiceDate = parseExcelDate(rawDate);
                if (!invoiceDate) continue;
                
                // -------------------------------------------------------------
                // AUTO-MATCHING RULE FROM DATABASE MASTER
                // -------------------------------------------------------------
                if (!detectedRules[customerName]) {
                    let rule = 'NEW_CUSTOMER';
                    let baseline = 30; // default
                    
                    const cleanId = customerId ? String(customerId).trim().replace(/^0+/, '') : '';
                    
                    // Priority 1: User's UI Customer Master DB (appState.customerMaster)
                    let masterMatch = appState.customerMaster.find(c => String(c.customerId).replace(/^0+/, '') === cleanId);
                    
                    // Priority 2: Preloaded DB background dictionary
                    let dbMatch = null;
                    if (!masterMatch && cleanId && typeof PRELOADED_CUSTOMERS !== 'undefined' && PRELOADED_CUSTOMERS[cleanId]) {
                        dbMatch = PRELOADED_CUSTOMERS[cleanId];
                    }
                    
                    if (masterMatch) {
                        rule = masterMatch.rule;
                        baseline = masterMatch.baseline !== undefined ? masterMatch.baseline : 30;
                    } else if (dbMatch) {
                        // Pick the best rule if multiple
                        if (dbMatch.billingPlans && dbMatch.billingPlans.length > 0) {
                            rule = normalizeRule(dbMatch.billingPlans[0]); // Just pick the first one for simplicity, they can edit it
                        } else {
                            rule = 'T30';
                        }
                        
                        // Insert into UI Master automatically!
                        appState.customerMaster.push({
                            customerId: cleanId,
                            customerName: customerName,
                            rule: rule,
                            baseline: 30
                        });
                        saveDatabase();
                        
                        // Flag for yellow review badge (ephemeral)
                        if (!appState.recentlyAutoMatched) appState.recentlyAutoMatched = new Set();
                        appState.recentlyAutoMatched.add(customerName);
                        
                    } else {
                        // New customer entirely
                        rule = 'NEW_CUSTOMER';
                        appState.customerMaster.push({
                            customerId: cleanId || `TEMP_${Date.now()}`,
                            customerName: customerName,
                            rule: rule,
                            baseline: 30
                        });
                        saveDatabase();
                    }
                    
                    detectedRules[customerName] = { rule: rule, baseline: baseline };
                }
                
                const ruleInfo = detectedRules[customerName];
                const rule = ruleInfo.rule;
                const termDays = ruleInfo.baseline !== undefined ? ruleInfo.baseline : 30;
                
                const baseDue = new Date(invoiceDate);
                baseDue.setDate(baseDue.getDate() + termDays);
                
                let result;
                if (rule === 'NEW_CUSTOMER') {
                    result = { paymentDate: baseDue, isShifted: false };
                } else {
                    result = calculatePaymentDate(invoiceDate, rule, termDays);
                }
                
                parsedRecords.push({
                    id: i,
                    customer_id: customerId,
                    customer_name: customerName,
                    invoice_number: invoiceNumber,
                    invoice_date: invoiceDate,
                    amount: amount,
                    base_due_date: baseDue,
                    rule: rule,
                    rule_label: rule === 'NEW_CUSTOMER' ? 'New Customer' : (appState.ruleLabels[rule] || rule),
                    predicted_payment_date: result.paymentDate,
                    is_shifted: result.isShifted
                });
            }
            
            appState.records = parsedRecords;
            appState.customerRules = detectedRules;
            
            // Auto-register any missing customers into Master Database
            let masterChanged = false;
            Object.keys(detectedRules).forEach(cName => {
                const rawCId = parsedRecords.find(r => r.customer_name === cName)?.customer_id || '';
                const cId = String(rawCId).trim().replace(/^0+/, ''); // Clean leading zeros for registration
                
                if (cId !== '') {
                    const exists = appState.customerMaster.find(m => String(m.customerId).replace(/^0+/, '') === cId);
                    if (!exists) {
                        appState.customerMaster.push({
                            customerId: cId,
                            customerName: cName,
                            rule: detectedRules[cName].rule !== 'NEW_CUSTOMER' ? detectedRules[cName].rule : 'T30'
                        });
                        masterChanged = true;
                    }
                }
            });
            if (masterChanged) saveDatabase();
            
            renderCustomerRulesPanel();
            renderResultsTable();
            
            // บันทึก Log การนำเข้าสำเร็จ
            logUploadEvent(file.name, 'Invoice List', parsedRecords.length);
            
            loadingArea.style.display = 'none';
            dashboardArea.style.display = 'flex';
            
        } catch (error) {
            loadingArea.style.display = 'none';
            resetApp();
            alert(`เกิดข้อผิดพลาดในการอ่านไฟล์: ${error.message}`);
        }
    };
    
    reader.onerror = function() {
        loadingArea.style.display = 'none';
        resetApp();
        alert("ไม่สามารถอ่านไฟล์ได้");
    };
    
    reader.readAsArrayBuffer(file);
}

// Recalculate based on updated customer rules from UI dropdowns
function recalculateDates() {
    loadingArea.style.display = 'flex';
    
    const selectElements = document.querySelectorAll('.rule-select');
    selectElements.forEach(select => {
        const customer = select.getAttribute('data-customer');
        const rule = select.value;
        if (!appState.customerRules[customer]) appState.customerRules[customer] = {};
        appState.customerRules[customer].rule = rule;
    });

    const baselineElements = document.querySelectorAll('.baseline-input');
    baselineElements.forEach(input => {
        const customer = input.getAttribute('data-customer');
        const baseline = parseInt(input.value) || 0;
        if (!appState.customerRules[customer]) appState.customerRules[customer] = {};
        appState.customerRules[customer].baseline = baseline;
    });
    
    appState.records.forEach(rec => {
        const ruleInfo = appState.customerRules[rec.customer_name] || { rule: rec.rule, baseline: 30 };
        const rule = ruleInfo.rule;
        const termDays = ruleInfo.baseline !== undefined ? ruleInfo.baseline : 30;
        
        let result;
        if (rule === 'NEW_CUSTOMER') {
            const baseDue = new Date(rec.invoice_date);
            baseDue.setDate(baseDue.getDate() + termDays);
            result = { paymentDate: baseDue, isShifted: false };
        } else if (rule.startsWith('CUSTOM_')) {
            const customRuleObj = appState.customRulesList.find(r => r.id === rule);
            if (customRuleObj) {
                result = evaluateCustomRule(rec.invoice_date, customRuleObj);
            } else {
                result = calculatePaymentDate(rec.invoice_date, rule, termDays);
            }
        } else {
            result = calculatePaymentDate(rec.invoice_date, rule, termDays);
        }
        
        const baseDue = new Date(rec.invoice_date);
        baseDue.setDate(baseDue.getDate() + termDays);
        
        rec.rule = rule;
        rec.rule_label = rule === 'NEW_CUSTOMER' ? 'New Customer' : (appState.ruleLabels[rule] || rule);
        rec.base_due_date = baseDue;
        rec.predicted_payment_date = result.paymentDate;
        rec.is_shifted = result.isShifted;
    });
    
    renderResultsTable();
    renderCashFlowDashboard();
    
    setTimeout(() => {
        loadingArea.style.display = 'none';
        // We DO NOT need to call renderCustomerRulesPanel() here anymore.
        // It causes massive lag and makes dropdowns lose focus!
    }, 100);
}

// Render Rule Setting Options for each Client
function renderCustomerRulesPanel() {
    customerRulesGrid.innerHTML = '';
    
    // Dynamically merge ALL db plans into standard list
    if (typeof PRELOADED_CUSTOMERS !== 'undefined') {
        Object.values(PRELOADED_CUSTOMERS).forEach(c => {
            if (c.billingPlans) {
                c.billingPlans.forEach(p => {
                    let np = normalizeRule(p);
                    if (!appState.ruleLabels[np]) {
                        appState.ruleLabels[np] = np; // Add missing DB plans to global dropdown
                    }
                });
            }
        });
    }

    const customers = Object.keys(appState.customerRules);
    
    // Sort customers: NEW_CUSTOMER first, then REVIEW, then alphabetical
    customers.sort((a, b) => {
        const ruleA = appState.customerRules[a].rule;
        const ruleB = appState.customerRules[b].rule;
        const isNewA = ruleA === 'new_customer' || ruleA === 'NEW_CUSTOMER';
        const isNewB = ruleB === 'new_customer' || ruleB === 'NEW_CUSTOMER';
        const isRevA = appState.recentlyAutoMatched && appState.recentlyAutoMatched.has(a);
        const isRevB = appState.recentlyAutoMatched && appState.recentlyAutoMatched.has(b);
        
        if (isNewA && !isNewB) return -1;
        if (!isNewA && isNewB) return 1;
        if (isRevA && !isRevB) return -1;
        if (!isRevA && isRevB) return 1;
        
        return a.localeCompare(b, 'th');
    });
    
    customers.forEach(customer => {
        const ruleInfo = appState.customerRules[customer];
        const currentRule = ruleInfo.rule;
        let currentBaseline = 30;
        if (ruleInfo.baseline !== undefined) {
            currentBaseline = ruleInfo.baseline;
        } else {
            if (currentRule === 'T45') currentBaseline = 45;
            else if (currentRule === 'T60') currentBaseline = 60;
            else if (currentRule && currentRule.startsWith('CUSTOM_')) {
                const customObj = appState.customRulesList.find(r => r.id === currentRule);
                if (customObj && customObj.creditTerm) currentBaseline = customObj.creditTerm;
            }
        }
        
        const isNewCustomer = currentRule === 'new_customer' || currentRule === 'NEW_CUSTOMER';
        
        const recWithId = appState.records.find(r => r.customer_name === customer && r.customer_id);
        const dbIdClean = recWithId && recWithId.customer_id ? String(recWithId.customer_id).trim().replace(/^0+/, '') : '';
        const dbMatch = (typeof PRELOADED_CUSTOMERS !== 'undefined') ? PRELOADED_CUSTOMERS[dbIdClean] : null;
        
        const card = document.createElement('div');
        card.className = isNewCustomer ? 'customer-card new-customer-card' : 'customer-card';
        if (isNewCustomer) card.style.border = '2px solid #ef4444';
        
        let selectOptions = '';
        if (isNewCustomer) {
            selectOptions += `<option value="NEW_CUSTOMER" selected disabled>--- กรุณาเลือกสูตรการชำระเงิน ---</option>`;
        }
        
        // Use a single unified list
        for (const [ruleVal, ruleLabel] of Object.entries(appState.ruleLabels)) {
            const selected = ruleVal === currentRule ? 'selected' : '';
            selectOptions += `<option value="${ruleVal}" ${selected}>${ruleLabel}</option>`;
        }
        
        let newBadge = '';
        if (isNewCustomer) {
            newBadge = `<span class="badge-new-cust" style="background: rgba(239, 68, 68, 0.15); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.3); padding: 2px 6px; border-radius: 4px; font-size: 0.7rem;"><i class="fa-solid fa-triangle-exclamation"></i> Action Required</span>`;
        } else if (appState.recentlyAutoMatched && appState.recentlyAutoMatched.has(customer)) {
            newBadge = `<span class="badge-review-cust" style="background: rgba(234, 179, 8, 0.15); color: #ca8a04; border: 1px solid rgba(234, 179, 8, 0.3); padding: 2px 6px; border-radius: 4px; font-size: 0.7rem;"><i class="fa-solid fa-eye"></i> Review (Auto-Matched)</span>`;
        }
        
        const safeCustomer = escapeHTML(customer);
        card.innerHTML = `
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.75rem; width: 100%;">
                <h3 style="margin: 0; font-size: 1.05rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"><i class="fa-solid fa-user-tie"></i> ${safeCustomer}</h3>
                ${newBadge}
            </div>
            <div>
                <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 0.2rem;">Credit Term</p>
                <div class="input-wrapper" style="margin-bottom: 0.5rem;">
                    <input type="number" class="baseline-input" data-customer="${safeCustomer}" value="${currentBaseline}" min="0" placeholder="+30 วัน">
                </div>
                <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 0.2rem;">เงื่อนไขการชำระเงิน</p>
                <div class="select-wrapper">
                    <select class="rule-select" data-customer="${safeCustomer}">
                        ${selectOptions}
                    </select>
                </div>
            </div>
        `;
        
        customerRulesGrid.appendChild(card);
    });

    // Attach real-time autosave events
    document.querySelectorAll('#customerRulesGrid .rule-select').forEach(el => {
        el.addEventListener('change', (e) => {
            const customerName = el.getAttribute('data-customer');
            const newRule = el.value;
            
            // Auto-update baseline input based on rule
            let newTerm = null;
            if (newRule === 'T45') newTerm = 45;
            else if (newRule === 'T60') newTerm = 60;
            else if (newRule.startsWith('CUSTOM_')) {
                const customObj = appState.customRulesList.find(r => r.id === newRule);
                if (customObj && customObj.creditTerm) newTerm = customObj.creditTerm;
            } else if (newRule === 'T30' || newRule === 'NEW_CUSTOMER') {
                newTerm = 30;
            }
            if (newTerm !== null) {
                const baselineInput = el.closest('.customer-card').querySelector('.baseline-input');
                if (baselineInput) baselineInput.value = newTerm;
            }

            // Auto-save permanently IF they were a NEW_CUSTOMER
            const masterIdx = appState.customerMaster.findIndex(m => m.customerName === customerName);
            if (masterIdx !== -1) {
                const currentMasterRule = appState.customerMaster[masterIdx].rule;
                if (currentMasterRule === 'NEW_CUSTOMER' || currentMasterRule === 'new_customer') {
                    appState.customerMaster[masterIdx].rule = newRule;
                    saveDatabase();
                    
                    if (!appState.recentlyEdited) appState.recentlyEdited = new Set();
                    appState.recentlyEdited.add(customerName);
                    
                    const dbSearchInput = document.getElementById('dbSearchInput');
                    if (dbSearchInput) renderDatabaseTable(dbSearchInput.value);
                    
                    // Update Forecast UI card visually
                    const card = el.closest('.customer-card');
                    if (card) {
                        card.classList.remove('new-customer-card');
                        card.style.border = '';
                        const badge = card.querySelector('.badge-new-cust');
                        if (badge) {
                            badge.outerHTML = `<span class="badge-success-cust" style="margin-left: 0.5rem; background: rgba(34, 197, 94, 0.15); color: #16a34a; border: 1px solid rgba(34, 197, 94, 0.3); padding: 2px 6px; border-radius: 4px; font-size: 0.7rem;"><i class="fa-solid fa-check-circle"></i> Saved</span>`;
                        }
                    }
                }
            }
            
            recalculateDates();
        });
    });
    document.querySelectorAll('.baseline-input').forEach(el => {
        el.addEventListener('change', () => {
            recalculateDates();
        });
    });
    
    // Initialize Searchable Dropdown for Forecast rules
    document.querySelectorAll('#customerRulesGrid .rule-select').forEach(el => {
        if (!el.tomselect) {
            new TomSelect(el, {
            create: false,
            sortField: { field: "text", direction: "asc" },
            placeholder: "พิมพ์ค้นหาเงื่อนไขที่นี่...",
            dropdownParent: "body",
            plugins: ['dropdown_input']
        });
        }
    });
}

// Render results data table
function renderResultsTable() {
    resultsTableBody.innerHTML = '';
    
    const filterText = (forecastSearchInput ? forecastSearchInput.value : '').toLowerCase().trim();
    
    const filtered = appState.records.filter(rec => {
        if (!filterText) return true;
        
        const invNum = String(rec.invoice_number || '').toLowerCase();
        const custName = String(rec.customer_name || '').toLowerCase();
        const custId = String(rec.customer_id || '').toLowerCase();
        const amt = String(rec.amount || '');
        
        const formattedAmount = new Intl.NumberFormat('th-TH', {
            style: 'currency',
            currency: 'THB'
        }).format(rec.amount).toLowerCase();
        
        return invNum.includes(filterText) || 
               custName.includes(filterText) || 
               custId.includes(filterText) || 
               amt.includes(filterText) ||
               formattedAmount.includes(filterText);
    });
    
    if (filtered.length === 0) {
        resultsTableBody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; color: var(--text-muted); padding: 3rem;">
                    <i class="fa-solid fa-folder-open" style="font-size: 1.8rem; margin-bottom: 0.5rem; display: block; opacity: 0.5;"></i>
                    ไม่พบข้อมูลใบแจ้งหนี้ที่ตรงกับการค้นหา
                </td>
            </tr>
        `;
        return;
    }
    
    const fragment = document.createDocumentFragment();
    
    filtered.forEach(rec => {
        const row = document.createElement('tr');
        
        const formattedAmount = new Intl.NumberFormat('th-TH', {
            style: 'currency',
            currency: 'THB'
        }).format(rec.amount);
        
        const toLocaleStr = (d) => {
            const y = d.getFullYear() + 543; // พ.ศ.
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${day}/${m}/${y}`;
        };
        
        const invoiceDate = toLocaleStr(rec.invoice_date);
        const baseDueDate = toLocaleStr(rec.base_due_date);
        const predictedDate = toLocaleStr(rec.predicted_payment_date);
        
        const diffDays = Math.ceil((rec.predicted_payment_date - new Date()) / (1000 * 60 * 60 * 24));
        const overdueBadge = diffDays < 0 
            ? `<br><span class="badge" style="background: #fee2e2; color: #ef4444; border: 1px solid #fca5a5; margin-top: 4px; font-size: 0.7rem;"><i class="fa-solid fa-circle-exclamation"></i> เลยกำหนด</span>` 
            : '';
        
        const holidayBadge = rec.is_shifted 
            ? `<span class="badge badge-holiday"><i class="fa-solid fa-calendar-day"></i> เลื่อนวันหยุด</span>`
            : `<span class="badge badge-normal"><i class="fa-solid fa-calendar-check"></i> วันทำการปกติ</span>`;
            
        const dateClass = rec.is_shifted ? 'highlight-date shifted-date' : 'highlight-date';
        const finalDateHTML = `${predictedDate}${overdueBadge}`;
        
        row.innerHTML = `
            <td style="font-family: var(--font-heading); font-weight: 600; text-align: center;">${escapeHTML(rec.invoice_number)}</td>
            <td>${escapeHTML(rec.customer_name)}</td>
            <td style="text-align: center;">${invoiceDate}</td>
            <td style="text-align: right; font-family: var(--font-heading);">${formattedAmount}</td>
            <td style="text-align: center;">${baseDueDate}</td>
            <td style="text-align: center;"><span class="badge rule-badge">${escapeHTML(rec.rule_label)}</span></td>
            <td class="${dateClass}" style="text-align: center;">${finalDateHTML}</td>
            <td style="text-align: center;">${holidayBadge}</td>
        `;
        
        fragment.appendChild(row);
    });
    
    resultsTableBody.appendChild(fragment);
}

// Render Cash Flow Dashboard
function renderCashFlowDashboard() {
    const dashboard = document.getElementById('cashFlowDashboard');
    if (!dashboard) return;
    
    if (appState.records.length === 0) {
        dashboard.style.display = 'none';
        return;
    }
    
    dashboard.style.display = 'block';
    
    let sumOverdue = 0, sumW1 = 0, sumW2 = 0, sumW3 = 0, sumW4 = 0, sumW5 = 0, sumW6 = 0;
    const customerTotals = {};
    const now = new Date();
    const buckets = getCashFlowBuckets(now);
    
    appState.records.forEach(rec => {
        const amt = parseFloat(rec.amount) || 0;
        
        const predicted = new Date(rec.predicted_payment_date);
        const cat = categorizeCashFlowDate(predicted, buckets);
        
        if (cat === 'overdue') sumOverdue += amt;
        else if (cat === 'w1') sumW1 += amt;
        else if (cat === 'w2') sumW2 += amt;
        else if (cat === 'w3') sumW3 += amt;
        else if (cat === 'w4') sumW4 += amt;
        else if (cat === 'w5') sumW5 += amt;
        else sumW6 += amt;
        
        // Customer total
        const custId = rec.customer_id || 'N/A';
        const custName = rec.customer_name || 'ไม่ระบุชื่อ';
        const key = `${custId}::${custName}`;
        customerTotals[key] = (customerTotals[key] || 0) + amt;
    });
    
    const fmt = (val) => new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB' }).format(val);
    
    const setKpiText = (id, val) => {
        const el = document.getElementById(id);
        const str = fmt(val);
        el.textContent = str;
        
        // Dynamically shrink font size if text is too long
        if (str.length > 14) {
            el.style.fontSize = '0.85rem';
        } else if (str.length > 11) {
            el.style.fontSize = '0.95rem';
        } else {
            el.style.fontSize = '1.1rem';
        }
    };
    
    setKpiText('kpiOverdue', sumOverdue);
    setKpiText('kpiWeek1', sumW1);
    setKpiText('kpiWeek2', sumW2);
    setKpiText('kpiWeek3', sumW3);
    setKpiText('kpiWeek4', sumW4);
    setKpiText('kpiOver4Weeks', sumW5 + sumW6); // Combine W5 and W6 for the last box

    // Dynamically update UI labels for weeks
    const updateLabel = (boxId, title, sub) => {
        const box = document.getElementById(boxId);
        if(box) {
            const h5 = box.parentElement.querySelector('h5');
            if(h5) h5.textContent = title;
            let subSpan = box.parentElement.querySelector('.cash-flow-sub');
            if(!subSpan) {
                subSpan = document.createElement('div');
                subSpan.className = 'cash-flow-sub';
                subSpan.style.fontSize = '0.75rem';
                subSpan.style.opacity = '0.8';
                subSpan.style.marginTop = '0.2rem';
                box.parentElement.appendChild(subSpan);
            }
            subSpan.textContent = sub;
        }
    };
    
    updateLabel('kpiWeek1', 'สัปดาห์ที่ 1', buckets.w1.label);
    updateLabel('kpiWeek2', 'สัปดาห์ที่ 2', buckets.w2.label);
    updateLabel('kpiWeek3', 'สัปดาห์ที่ 3', buckets.w3.label);
    updateLabel('kpiWeek4', 'สัปดาห์ที่ 4', buckets.w4.label);
    updateLabel('kpiOver4Weeks', 'สัปดาห์ที่ 5+', buckets.w5.label.replace(')', ' เป็นต้นไป)'));
    
    // Top 5 Customers
    const sortedCustomers = Object.keys(customerTotals)
        .map(key => {
            const [id, name] = key.split('::');
            return { id, name, total: customerTotals[key] };
        })
        .sort((a, b) => b.total - a.total)
        .slice(0, 5);
        
    const tbody = document.getElementById('topCustomersTableBody');
    tbody.innerHTML = '';
    
    if (sortedCustomers.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align: center;">ไม่มีข้อมูลลูกหนี้</td></tr>`;
    } else {
        sortedCustomers.forEach((c, index) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td style="text-align: center; font-weight: bold; color: var(--text-muted);">${index + 1}</td>
                <td>${escapeHTML(c.id)}</td>
                <td style="font-weight: 500;">${escapeHTML(c.name)}</td>
                <td style="text-align: right; color: #10b981; font-family: var(--font-heading); font-weight: 600;">${fmt(c.total)}</td>
            `;
            tbody.appendChild(tr);
        });
    }
}

// Export prediction results as Excel using SheetJS
function exportResults(isCashFlowReport = false) {
    if (appState.records.length === 0) {
        alert('ไม่มีข้อมูลสำหรับส่งออก');
        return;
    }
    
    const filterText = (forecastSearchInput ? forecastSearchInput.value : '').toLowerCase().trim();
    const filteredRecords = appState.records.filter(rec => {
        if (!filterText) return true;
        const invNum = String(rec.invoice_number || '').toLowerCase();
        const custName = String(rec.customer_name || '').toLowerCase();
        const custId = String(rec.customer_id || '').toLowerCase();
        const amt = String(rec.amount || '');
        const formattedAmount = new Intl.NumberFormat('th-TH', {
            style: 'currency',
            currency: 'THB'
        }).format(rec.amount).toLowerCase();
        
        return invNum.includes(filterText) || 
               custName.includes(filterText) || 
               custId.includes(filterText) || 
               amt.includes(filterText) ||
               formattedAmount.includes(filterText);
    });
    
    if (filteredRecords.length === 0) {
        alert('ไม่มีข้อมูลที่ตรงกับการค้นหาสำหรับส่งออก');
        return;
    }
    
    const wb = XLSX.utils.book_new();

    if (!isCashFlowReport) {
        // --- RPA Standalone Report ---
        const fmtDate = (d) => {
            if (!d) return '';
            const dateObj = (d instanceof Date) ? d : new Date(d);
            if (isNaN(dateObj.getTime())) return '';
            const y = dateObj.getFullYear();
            const m = String(dateObj.getMonth() + 1).padStart(2, '0');
            const day = String(dateObj.getDate()).padStart(2, '0');
            return `${day}.${m}.${y}`;
        };
        
        const aoaData = [];
        aoaData.push([
            '', '', 'Inv No. ต้องอยู่ช่องนี้', '', 'Planning Date ต้องอยู่ช่องนี้', '', '', '', 'Reason Code ต้องอยู่ช่องนี้', 'ด้านหลังจาก ช่อง I และช่องที่เป้นสีเทาเป็นอะไรก็ได้ ยาวต่อไปก็ได้ค่ะ', 
            '', '', '', '', '', '', '', '', '', ''
        ]);
        aoaData.push([
            'Company Code', 'Type', 'Inv No.', 'Inv Date', 'Planning Date', 'Customer', 'Customer Name', 'Amount', 'Reason Code', 'Reason', 
            'Planning Date', 'Division', 'Distr. Channel', 'CityNo', 'City Name', 'Bill Doc.', 'Due Date', 'Salesman', 'Doc. Date', 'CoAr'
        ]);
        
        filteredRecords.forEach(rec => {
            const row = Array(20).fill('');
            row[2] = rec.invoice_number;
            row[3] = fmtDate(rec.invoice_date);
            row[4] = fmtDate(rec.predicted_payment_date);
            row[5] = rec.customer_id;
            row[6] = rec.customer_name;
            row[7] = rec.amount;
            row[8] = '';
            row[16] = fmtDate(rec.base_due_date);
            row[10] = fmtDate(rec.predicted_payment_date);
            aoaData.push(row);
        });
        
        const ws = XLSX.utils.aoa_to_sheet(aoaData);
        ws['!cols'] = [
            {wch: 15}, {wch: 10}, {wch: 25}, {wch: 15}, {wch: 25}, {wch: 15}, {wch: 40}, {wch: 15}, {wch: 25}, {wch: 45},
            {wch: 15}, {wch: 15}, {wch: 15}, {wch: 15}, {wch: 20}, {wch: 15}, {wch: 15}, {wch: 15}, {wch: 15}, {wch: 10}
        ];
        XLSX.utils.book_append_sheet(wb, ws, "RPA_Upload_Template");
    } else {
        // --- Cash Flow Summary Report ---
        const summaryAoa = [];
        summaryAoa.push(['สรุปคาดการณ์กระแสเงินสด (Cash Flow Summary Report)']);
        summaryAoa.push([]);
        
        let sOverdue = 0, sW1 = 0, sW2 = 0, sW3 = 0, sW4 = 0, sW5 = 0, sW6 = 0;
        const custTotals = {};
        const refNow = new Date();
        const buckets = getCashFlowBuckets(refNow);
        
        const invoiceListAoa = [];
        const timestampStr = refNow.toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        invoiceListAoa.push([`ข้อมูลคาดการณ์ ณ วันที่ (As of): ${timestampStr} น.`]);
        invoiceListAoa.push([]);
        invoiceListAoa.push(['No.', 'Invoice Number', 'Customer Code', 'Customer Name', 'Invoice Date', 'Amount (THB)', 'Predicted Payment Date', 'Status']);
        
        const fmtDate = (d) => {
            if (!d) return '';
            const dateObj = (d instanceof Date) ? d : new Date(d);
            if (isNaN(dateObj.getTime())) return '';
            const y = dateObj.getFullYear();
            const m = String(dateObj.getMonth() + 1).padStart(2, '0');
            const day = String(dateObj.getDate()).padStart(2, '0');
            return `${day}/${m}/${y}`;
        };
        
        filteredRecords.forEach((rec, idx) => {
            const amt = parseFloat(rec.amount) || 0;
            const predicted = new Date(rec.predicted_payment_date);
            const cat = categorizeCashFlowDate(predicted, buckets);
            let statusStr = '';
            
            const custName = rec.customer_name || 'ไม่ระบุชื่อ';
            if (!custTotals[custName]) {
                custTotals[custName] = { id: rec.customer_id || '', over: 0, w1: 0, w2: 0, w3: 0, w4: 0, over4w: 0, total: 0 };
            }
            
            if (cat === 'overdue') {
                sOverdue += amt;
                custTotals[custName].over += amt;
                statusStr = 'เลยกำหนดชำระ (Overdue)';
            } else if (cat === 'w1') {
                sW1 += amt;
                custTotals[custName].w1 += amt;
                statusStr = `สัปดาห์ที่ 1 ${buckets.w1.label}`;
            } else if (cat === 'w2') {
                sW2 += amt;
                custTotals[custName].w2 += amt;
                statusStr = `สัปดาห์ที่ 2 ${buckets.w2.label}`;
            } else if (cat === 'w3') {
                sW3 += amt;
                custTotals[custName].w3 += amt;
                statusStr = `สัปดาห์ที่ 3 ${buckets.w3.label}`;
            } else if (cat === 'w4') {
                sW4 += amt;
                custTotals[custName].w4 += amt;
                statusStr = `สัปดาห์ที่ 4 ${buckets.w4.label}`;
            } else {
                sW5 += (cat === 'w5' ? amt : 0);
                sW6 += (cat === 'w6' ? amt : 0);
                custTotals[custName].over4w += amt;
                statusStr = `สัปดาห์ที่ 5+ ${buckets.w5.label.replace(')', ' เป็นต้นไป)')}`;
            }
            custTotals[custName].total += amt;
            
            invoiceListAoa.push([
                idx + 1,
                rec.invoice_number,
                rec.customer_id,
                rec.customer_name,
                fmtDate(rec.invoice_date),
                amt,
                fmtDate(rec.predicted_payment_date),
                statusStr
            ]);
        });
        
        summaryAoa.push([`ข้อมูลคาดการณ์ ณ วันที่ (As of): ${timestampStr} น.`]);
        summaryAoa.push([]);
        
        summaryAoa.push(['สรุปตามช่วงเวลา', 'ยอดเงินคาดการณ์ที่จะได้รับ']);
        summaryAoa.push(['เลยกำหนดชำระ (Overdue)', sOverdue || '-']);
        summaryAoa.push([`สัปดาห์ที่ 1 ${buckets.w1.label}`, sW1 || '-']);
        summaryAoa.push([`สัปดาห์ที่ 2 ${buckets.w2.label}`, sW2 || '-']);
        summaryAoa.push([`สัปดาห์ที่ 3 ${buckets.w3.label}`, sW3 || '-']);
        summaryAoa.push([`สัปดาห์ที่ 4 ${buckets.w4.label}`, sW4 || '-']);
        summaryAoa.push([`สัปดาห์ที่ 5+ ${buckets.w5.label.replace(')', ' เป็นต้นไป)')}`, (sW5 + sW6) || '-']);
        summaryAoa.push(['รวมทั้งสิ้น', (sOverdue + sW1 + sW2 + sW3 + sW4 + sW5 + sW6) || '-']);
        summaryAoa.push([]);
        summaryAoa.push(['สรุปแยกตามลูกค้า', '', '', 'ยอดเงินคาดการณ์ที่จะได้รับ', '', '', '', '', '']);
        summaryAoa.push(['No.', 'Customer', 'Customer Name', 'เลยกำหนดชำระ (Overdue)', `สัปดาห์ที่ 1 ${buckets.w1.label}`, `สัปดาห์ที่ 2 ${buckets.w2.label}`, `สัปดาห์ที่ 3 ${buckets.w3.label}`, `สัปดาห์ที่ 4 ${buckets.w4.label}`, `สัปดาห์ที่ 5+`]);
        
        const sortedCusts = Object.keys(custTotals).sort((a, b) => custTotals[b].total - custTotals[a].total);
        let rowNo = 1;
        sortedCusts.forEach(cName => {
            const ct = custTotals[cName];
            summaryAoa.push([
                rowNo++,
                ct.id,
                cName, 
                ct.over || '-', 
                ct.w1 || '-', 
                ct.w2 || '-', 
                ct.w3 || '-', 
                ct.w4 || '-', 
                ct.over4w || '-'
            ]);
        });
        
        const ws2 = XLSX.utils.aoa_to_sheet(summaryAoa);
        
        // Merge D14 to I14 (row index 13, col index 3 to 8)
        if (!ws2['!merges']) ws2['!merges'] = [];
        ws2['!merges'].push({ s: { r: 13, c: 3 }, e: { r: 13, c: 8 } });
        
        // Apply center alignment to D14
        if (ws2['D14']) {
            ws2['D14'].s = { alignment: { horizontal: "center", vertical: "center" } };
        }
        
        const formatStr = '_(* #,##0.00_);_(* (#,##0.00);_(* "-"??_);_(@_)';
        for (let key in ws2) {
            if (key[0] === '!') continue;
            
            const col = key.replace(/[0-9]/g, '');
            const row = parseInt(key.replace(/[^0-9]/g, ''), 10);
            
            if (typeof ws2[key].v === 'number') {
                if (['D', 'E', 'F', 'G', 'H', 'I'].includes(col) || (col === 'B' && row >= 4 && row <= 10)) {
                    ws2[key].z = formatStr;
                }
            }
        }
        ws2['!cols'] = [{wch: 8}, {wch: 15}, {wch: 40}, {wch: 25}, {wch: 15}, {wch: 15}, {wch: 15}, {wch: 15}, {wch: 20}];
        XLSX.utils.book_append_sheet(wb, ws2, "Cash Flow Summary");
        
        const ws3 = XLSX.utils.aoa_to_sheet(invoiceListAoa);
        for (let key in ws3) {
            if (key[0] === '!') continue;
            if (typeof ws3[key].v === 'number' && key.startsWith('F')) {
                ws3[key].z = formatStr;
            }
        }
        ws3['!cols'] = [{wch: 10}, {wch: 20}, {wch: 20}, {wch: 40}, {wch: 15}, {wch: 20}, {wch: 25}, {wch: 25}];
        XLSX.utils.book_append_sheet(wb, ws3, "Invoice Detail List");
    }
    
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    // เปลี่ยน format วันที่ตาม requirement ของ user: DD.MM.YYYY
    const nowStr = `${dd}.${mm}.${yyyy}_${hh}${min}${ss}`;
    
    const filename = isCashFlowReport ? `CashFlow_Summary_${nowStr}.xlsx` : `Invoice_Postponement_${nowStr}.xlsx`;
    XLSX.writeFile(wb, filename);
}

// Reset system to default upload state
function resetApp() {
    appState.records = [];
    appState.customerRules = {};
    appState.file = null;
    
    if (forecastSearchInput) {
        forecastSearchInput.value = '';
    }
    
    fileInput.value = '';
    dropZone.style.display = 'block';
    fileInfo.style.display = 'none';
    dashboardArea.style.display = 'none';
    loadingArea.style.display = 'none';
}

// -------------------------------------------------------------
// UPLOAD LOGS & DAILY STATUS REMINDER
// -------------------------------------------------------------

// Load Logs from LocalStorage
function loadUploadLogs() {
    try {
        const saved = localStorage.getItem('upload_logs');
        appState.uploadLogs = saved ? JSON.parse(saved) : [];
    } catch (e) {
        console.error('Failed to load upload logs', e);
        appState.uploadLogs = [];
    }
}

// Save Logs to LocalStorage
function saveUploadLogs() {
    localStorage.setItem('upload_logs', JSON.stringify(appState.uploadLogs));
}

// Log a new upload event
function logUploadEvent(fileName, fileType, recordCount) {
    const entry = {
        timestamp: new Date().toISOString(),
        fileName: fileName,
        fileType: fileType,
        recordCount: recordCount
    };
    appState.uploadLogs.unshift(entry);
    if (appState.uploadLogs.length > 50) {
        appState.uploadLogs = appState.uploadLogs.slice(0, 50);
    }
    saveUploadLogs();
    renderUploadLogs();
    checkDailyUploadStatus();
}

// Check Daily Upload Status
function checkDailyUploadStatus() {
    const todayStr = new Date().toLocaleDateString('th-TH');
    const invoiceUploadedToday = appState.uploadLogs.find(log => {
        const logDate = new Date(log.timestamp).toLocaleDateString('th-TH');
        return logDate === todayStr && log.fileType === 'Invoice List';
    });

    const statusBanner = document.getElementById('dailyStatusBanner');
    if (!statusBanner) return;

    if (invoiceUploadedToday) {
        const timeStr = new Date(invoiceUploadedToday.timestamp).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
        statusBanner.innerHTML = `
            <div class="status-indicator uploaded">
                <span class="status-dot green-dot pulse"></span>
                <span class="status-text">
                    <strong>สถานะวันนี้: อัปโหลดแล้ว</strong> (นำเข้าไฟล์ SAP Invoice <code>${invoiceUploadedToday.fileName}</code> สำเร็จเมื่อ ${timeStr} น.)
                </span>
            </div>
        `;
    } else {
        statusBanner.innerHTML = `
            <div class="status-indicator pending">
                <span class="status-dot red-dot pulse"></span>
                <span class="status-text">
                    <strong>สถานะวันนี้: ยังไม่ได้อัปโหลดไฟล์</strong> (กรุณานำเข้าไฟล์ SAP Invoice List ประจำวันเพื่อเริ่มดำเนินการ)
                </span>
            </div>
        `;
    }
}

// Render upload logs table
function renderUploadLogs() {
    const tableBody = document.getElementById('uploadLogsTableBody');
    if (!tableBody) return;
    
    tableBody.innerHTML = '';
    
    if (appState.uploadLogs.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center; color: var(--text-muted); padding: 1.5rem;">
                    ไม่มีประวัติการนำเข้าไฟล์ข้อมูล
                </td>
            </tr>
        `;
        return;
    }
    
    appState.uploadLogs.forEach(log => {
        const row = document.createElement('tr');
        
        const dateObj = new Date(log.timestamp);
        const dateStr = dateObj.toLocaleDateString('th-TH');
        const timeStr = dateObj.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        
        const typeBadge = log.fileType === 'Invoice List'
            ? `<span class="badge" style="background: rgba(0, 212, 255, 0.1); color: var(--primary);"><i class="fa-solid fa-file-invoice-dollar"></i> Invoice List</span>`
            : `<span class="badge" style="background: rgba(16, 185, 129, 0.1); color: #10b981;"><i class="fa-solid fa-users"></i> Customer Database</span>`;
            
        row.innerHTML = `
            <td>${dateStr} ${timeStr}</td>
            <td style="font-family: var(--font-heading); font-weight: 500;">${log.fileName}</td>
            <td>${typeBadge}</td>
            <td style="text-align: right;">${log.recordCount.toLocaleString()} รายการ</td>
        `;
        tableBody.appendChild(row);
    });
}

// Clear all upload logs
function clearUploadLogs() {
    if (confirm('คุณต้องการล้างประวัติการนำเข้าไฟล์ทั้งหมดใช่หรือไม่?')) {
        appState.uploadLogs = [];
        saveUploadLogs();
        renderUploadLogs();
        checkDailyUploadStatus();
    }
}

// ==========================================
// 6. Holiday Master Logic
// ==========================================

function renderHolidaysTable() {
    holidaysTableBody.innerHTML = '';
    const holidays = getHolidays();
    
    if (holidays.length === 0) {
        holidaysTableBody.innerHTML = `<tr><td colspan="3" style="text-align: center; color: var(--text-muted);">ไม่มีข้อมูลวันหยุด</td></tr>`;
        return;
    }
    
    holidays.forEach(h => {
        // Format YYYY-MM-DD to DD/MM/YYYY
        let displayDate = h.date;
        if (h.date && h.date.includes('-')) {
            const [y, m, d] = h.date.split('-');
            displayDate = `${d}/${m}/${y}`;
        }
        
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${displayDate}</td>
            <td>${h.name}</td>
            <td style="text-align: center;">
                <button class="btn-icon" onclick="deleteHolidayEntry('${h.date}', '${displayDate}')" title="ลบวันหยุด" style="color: #ff5555; border: 1px solid rgba(255,85,85,0.3); background: rgba(255,85,85,0.1); width: 32px; height: 32px;">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </td>
        `;
        holidaysTableBody.appendChild(tr);
    });
}

function deleteHolidayEntry(dateStr, displayDate) {
    const showDate = displayDate || dateStr;
    if (confirm(`คุณต้องการลบวันหยุดวันที่ ${showDate} ใช่หรือไม่?`)) {
        removeHoliday(dateStr);
        renderHolidaysTable();
        
        // Re-calculate dates if in forecast tab
        if (appState.records.length > 0) {
            recalculateDates();
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if (holidayAddForm) {
        holidayAddForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const dateVal = holidayDate.value;
            const nameVal = holidayName.value.trim();
            if (dateVal && nameVal) {
                addHoliday(dateVal, nameVal);
                holidayDate.value = '';
                holidayName.value = '';
                renderHolidaysTable();
                if (appState.records.length > 0) recalculateDates();
            }
        });
    }

    if (btnResetHolidays) {
        btnResetHolidays.addEventListener('click', () => {
            if (resetHolidays()) {
                renderHolidaysTable();
                if (appState.records.length > 0) recalculateDates();
            }
        });
    }
});
