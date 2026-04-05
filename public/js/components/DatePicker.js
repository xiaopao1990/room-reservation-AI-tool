// Date Picker Component
const DatePicker = {
    container: null,
    onDateSelected: null,
    input: null,

    init(containerId, onDateSelectedCallback) {
        this.container = document.getElementById(containerId);
        this.onDateSelected = onDateSelectedCallback;
        this.render();
    },

    render() {
        if (!this.container) return;

        const dateInputWrapper = document.createElement('div');
        dateInputWrapper.className = 'date-input-wrapper';

        const label = document.createElement('label');
        label.textContent = I18n.t('selectDate');
        label.setAttribute('for', 'date-input');

        this.input = document.createElement('input');
        this.input.type = 'date';
        this.input.id = 'date-input';
        this.input.required = true;

        // Set minimum date to today (EST)
        const todayEST = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
        this.input.min = todayEST;

        // Add change event listener
        this.input.addEventListener('change', (e) => {
            const selectedDate = e.target.value;
            if (this.isValidDate(selectedDate)) {
                this.selectDate(selectedDate);
            } else {
                alert(I18n.t('selectFutureDate'));
                this.input.value = '';
            }
        });

        dateInputWrapper.appendChild(label);
        dateInputWrapper.appendChild(this.input);
        this.container.innerHTML = '';
        this.container.appendChild(dateInputWrapper);
    },

    isValidDate(dateString) {
        if (!dateString) return false;

        // Compare string directly with EST today string (YYYY-MM-DD compares lexically correctly)
        const todayEST = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
        return dateString >= todayEST;
    },

    selectDate(date) {
        if (this.onDateSelected) {
            this.onDateSelected(date);
        }
    },

    reset() {
        if (this.input) {
            this.input.value = '';
        }
    }
};

