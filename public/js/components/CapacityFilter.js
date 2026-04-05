// Capacity Filter Component
const CapacityFilter = {
    container: null,
    onFilterChange: null,
    input: null,

    init(containerId, onFilterChangeCallback) {
        this.container = document.getElementById(containerId);
        this.onFilterChange = onFilterChangeCallback;
        this.render();
    },

    render() {
        if (!this.container) return;

        const filterWrapper = document.createElement('div');
        filterWrapper.className = 'capacity-filter';

        const label = document.createElement('label');
        label.textContent = I18n.t('minimumCapacity');
        label.setAttribute('for', 'capacity-input');

        this.input = document.createElement('input');
        this.input.type = 'number';
        this.input.id = 'capacity-input';
        this.input.min = '0';
        this.input.placeholder = I18n.t('enterCapacity');

        // Add input event listener for real-time filtering
        this.input.addEventListener('input', (e) => {
            const capacity = parseInt(e.target.value) || 0;
            this.filter(capacity);
        });

        filterWrapper.appendChild(label);
        filterWrapper.appendChild(this.input);
        this.container.innerHTML = '';
        this.container.appendChild(filterWrapper);
    },

    filter(capacity) {
        if (this.onFilterChange) {
            this.onFilterChange(capacity);
        }
    },

    reset() {
        if (this.input) {
            this.input.value = '';
            this.filter(0);
        }
    },

    getValue() {
        return this.input ? (parseInt(this.input.value) || 0) : 0;
    }
};

