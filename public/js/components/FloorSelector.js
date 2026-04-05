// Floor Selector Component
const FloorSelector = {
    container: null,
    floors: [],
    onFloorSelected: null,

    init(containerId, floors, onFloorSelectedCallback) {
        this.container = document.getElementById(containerId);
        this.floors = floors;
        this.onFloorSelected = onFloorSelectedCallback;
        this.render();
    },

    render() {
        if (!this.container) return;

        const floorSelector = document.createElement('div');
        floorSelector.className = 'floor-selector';

        this.floors.forEach(floor => {
            const button = document.createElement('button');
            button.className = 'floor-button';

            // Determine label key based on floor ID
            let labelText = floor.name; // Default fallback
            if (floor.id === 1) labelText = I18n.t('floor1');
            if (floor.id === 2) labelText = I18n.t('floor2');
            if (floor.id === 3) labelText = I18n.t('chapel');

            button.textContent = labelText;
            button.addEventListener('click', () => {
                this.selectFloor(floor.id);
            });
            floorSelector.appendChild(button);
        });

        this.container.innerHTML = '';
        this.container.appendChild(floorSelector);
    },

    selectFloor(floorId) {
        if (this.onFloorSelected) {
            this.onFloorSelected(floorId);
        }
    }
};

