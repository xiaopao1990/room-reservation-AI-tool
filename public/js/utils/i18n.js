// Internationalization (i18n) System
// Internationalization (i18n) System
const I18n = {
    currentLanguage: 'en', // Default to English
    translations: {
        en: {
            // Common
            room: 'Room',
            capacity: 'Capacity',
            selectFloor: 'Select a Building/Floor',
            selectDate: 'Select a Date',
            minimumCapacity: 'Maximum Capacity',
            enterCapacity: 'Capacity',
            multiRoomMode: 'Multi-Room Mode',
            appTitle: '4C Room Reservation',

            // Buttons
            cancel: 'Cancel',
            submit: 'Submit',
            confirm: 'Confirm',
            language: 'Language',
            english: 'English',
            chinese: '中文',
            edit: 'Edit',
            actions: 'Actions',

            // Reservation Form
            createReservation: 'Create Reservation',
            date: 'Date',
            startTime: 'Start Time',
            endTime: 'End Time',
            selectStartTime: 'Select start time',
            selectEndTime: 'Select end time',
            purpose: 'Purpose / Description',
            purposePlaceholder: 'Enter the purpose of this reservation...',
            email: 'Email Address',
            emailPlaceholder: 'your.email@example.com',
            submitterName: 'Full Name',
            submitterNamePlaceholder: 'Enter your full name',
            duration: 'Duration',
            repeat: 'Repeat',
            weekly: 'Weekly',
            monthly: 'Monthly',
            frequency: 'Frequency',
            repeatFor: 'Repeat for',
            weeks: 'weeks',
            months: 'months',
            totalBookings: 'Total bookings',
            until: 'until',
            recurring: 'Recurring',
            occurrences: 'occurrences',
            lastOccurrence: 'Last occurrence',
            repeatMode: 'Repeat Mode',
            sameDayOfMonth: 'Same day of each month',
            nthWeekdayOfMonth: 'The same weekday each month',
            first: 'first',
            second: 'second',
            third: 'third',
            fourth: 'fourth',
            fifth: 'fifth',
            last: 'last',

            // Status
            status: 'Status',
            approved: 'Approved',
            pending: 'Pending',
            back: 'Back',
            colorLegend: 'Color Legend',
            approvedColor: 'Green = Approved',
            pendingColor: 'Yellow = Pending',

            // Confirmation
            confirmReservation: 'Confirm Reservation',
            reviewDetails: 'Please review your reservation details:',
            time: 'Time',

            // Messages
            reservationSubmitted: 'Reservation submitted successfully',
            selectFutureDate: 'Please select a valid date (today or later).',
            validationError: 'Validation error',

            // Errors
            roomRequired: 'Room is required',
            dateRequired: 'Date is required',
            startTimeRequired: 'Start time is required',
            endTimeRequired: 'End time is required',
            purposeRequired: 'Purpose is required',
            emailRequired: 'Email is required',
            submitterNameRequired: 'Full name is required',
            invalidEmail: 'Invalid email format',
            invalidTimeRange: 'Start time must be on 30-minute intervals between 9:00 AM and 9:00 PM',
            endTimeAfterStart: 'End time must be after start time',
            timeConflict: 'Time conflict',
            roomAlreadyReserved: 'Room already reserved from',
            to: 'to',
            fixErrors: 'Please fix the errors above.',
            saveFailed: 'Failed to save reservation. Please try again.',

            // Floor names
            floor1: 'Education & Main Building - Floor 1',
            floor2: 'Education Building - Floor 2',
            chapel: 'Chapel',
            selectBuilding: 'Select Building/Floor',

            // Management page
            managementTitle: '4C Room Reservation - Management',
            floor: 'Floor',
            close: 'Close',
            reservationDetails: 'Reservation Details',

            // Summary Page
            summaryTitle: 'Reservation Summary',
            year: 'Year',
            month: 'Month',
            all: 'All',
            building: 'Building',
            print: 'Print',
            roomNumber: 'Room#',
            startTimeLabel: 'Start Time',
            endTimeLabel: 'End Time',
            submittedTime: 'Submitted Time',
            noReservations: 'No reservations found for the selected filters.',

            // Purge Feature
            purgeReservations: 'Purge Filtered Reservations',
            purgeModalTitle: 'Purge Confirmation',
            purgeConfirmText: 'You are about to delete following reservations:',
            typePermanentlyDelete: 'Type "permanently delete" to enable the button:',
            permanentlyDelete: 'permanently delete',
            confirmPurgeTitle: 'Double Check',
            confirmPurgeMessage: 'Are you absolutely sure? This action cannot be undone.',
            purgeSuccess: 'Reservations purged successfully.',
            purgeError: 'Error purging reservations.',
            purgeButton: 'Purge All'
        },
        zh: {
            // Common
            room: '房间',
            capacity: '容量',
            selectFloor: '选择楼层',
            selectDate: '选择日期',
            minimumCapacity: '房间可容纳人数',
            enterCapacity: '输入人数...',
            multiRoomMode: '多房间模式',
            appTitle: '4C 房间预订',

            // Buttons
            cancel: '取消',
            submit: '提交',
            confirm: '确认',
            language: '语言',
            english: 'English',
            chinese: '中文',
            edit: '编辑',
            actions: '操作',

            // Reservation Form
            createReservation: '创建预订',
            date: '日期',
            startTime: '开始时间',
            endTime: '结束时间',
            selectStartTime: '选择开始时间',
            selectEndTime: '选择结束时间',
            purpose: '用途 / 描述',
            purposePlaceholder: '请输入预订的用途...',
            email: '电子邮件地址',
            emailPlaceholder: 'your.email@example.com',
            submitterName: '姓名',
            submitterNamePlaceholder: '请输入您的姓名',
            duration: '时长',
            repeat: '重复',
            weekly: '每周',
            monthly: '每月',
            frequency: '频率',
            repeatFor: '重复',
            weeks: '周',
            months: '个月',
            totalBookings: '总计预订',
            until: '直到',
            recurring: '重复预订',
            occurrences: '次',
            lastOccurrence: '最后一次',
            repeatMode: '重复模式',
            sameDayOfMonth: '每月同一天',
            nthWeekdayOfMonth: '每月同一个星期几',
            first: '第一个',
            second: '第二个',
            third: '第三个',
            fourth: '第四个',
            fifth: '第五个',
            last: '最后一个',

            // Status
            status: '状态',
            approved: '已批准',
            pending: '待审核',
            back: '返回',
            colorLegend: '颜色说明',
            approvedColor: '绿色 = 已批准',
            pendingColor: '黄色 = 待审核',

            // Confirmation
            confirmReservation: '确认预订',
            reviewDetails: '请确认您的预订详情：',
            time: '时间',

            // Messages
            reservationSubmitted: '预订提交成功',
            selectFutureDate: '请选择有效日期（今天或之后）。',
            validationError: '验证错误',

            // Errors
            roomRequired: '房间是必填项',
            dateRequired: '日期是必填项',
            startTimeRequired: '开始时间是必填项',
            endTimeRequired: '结束时间是必填项',
            purposeRequired: '用途是必填项',
            emailRequired: '电子邮件是必填项',
            submitterNameRequired: '姓名是必填项',
            invalidEmail: '电子邮件格式无效',
            invalidTimeRange: '时间必须是9:00 AM至9:00 PM之间的30分钟间隔',
            endTimeAfterStart: '结束时间必须晚于开始时间',
            timeConflict: '时间冲突',
            roomAlreadyReserved: '房间已被预订，时间从',
            to: '至',
            fixErrors: '请修复上述错误。',
            saveFailed: '保存预订失败，请重试。',

            // Floor names
            floor1: '主堂 - 楼层一',
            floor2: '主堂 - 楼层二',
            chapel: '小礼堂',
            selectBuilding: '选择建筑物/楼层',

            // Management page
            managementTitle: '4C 房间预订 - 管理',
            floor: '楼层',
            close: '关闭',
            reservationDetails: '预订详情',

            // Summary Page
            summaryTitle: '预订汇总',
            year: '年份',
            month: '月份',
            all: '全部',
            building: '大楼',
            print: '打印',
            roomNumber: '房号',
            startTimeLabel: '开始时间',
            endTimeLabel: '结束时间',
            submittedTime: '提交时间',
            noReservations: '未找到符合筛选条件的预订。',

            // Purge Feature
            purgeReservations: '清空已过滤预订',
            purgeModalTitle: '确认清空',
            purgeConfirmText: '您即将删除以下预订：',
            typePermanentlyDelete: '输入 "permanently delete" 以启用按钮：',
            permanentlyDelete: 'permanently delete',
            confirmPurgeTitle: '再次确认',
            confirmPurgeMessage: '您确定要执行此操作吗？删除后将无法恢复。',
            purgeSuccess: '预订已成功清空。',
            purgeError: '清空预订时出错。',
            purgeButton: '全部清空'
        }
    },

    // Get translation for a key
    t(key, defaultValue = key) {
        const translation = this.translations[this.currentLanguage];
        return translation && translation[key] ? translation[key] : defaultValue;
    },

    // Set language
    setLanguage(lang) {
        if (this.translations[lang]) {
            this.currentLanguage = lang;
            // Store in sessionStorage
            sessionStorage.setItem('language', lang);
            // Trigger language change event
            window.dispatchEvent(new CustomEvent('languageChanged', { detail: { language: lang } }));
        }
    },

    // Get current language
    getLanguage() {
        return this.currentLanguage;
    },

    // Toggle between English and Chinese
    toggleLanguage() {
        const newLang = this.currentLanguage === 'en' ? 'zh' : 'en';
        this.setLanguage(newLang);
    },

    // Initialize language from sessionStorage
    init() {
        const savedLang = sessionStorage.getItem('language');
        if (savedLang && this.translations[savedLang]) {
            this.currentLanguage = savedLang;
        }
    }
};

// Initialize i18n on load
I18n.init();
