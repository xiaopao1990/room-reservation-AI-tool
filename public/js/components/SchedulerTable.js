// Scheduler Table Component
const SchedulerTable = {
    container: null,
    rooms: [],
    reservations: [],
    selectedDate: null,
    onRoomClick: null,
    onReservationClick: null,
    timeSlots: [],

    init(containerId, onRoomClickCallback, onReservationClickCallback = null) {
        this.container = document.getElementById(containerId);
        this.onRoomClick = onRoomClickCallback;
        this.onReservationClick = onReservationClickCallback;
        this.timeSlots = TimeUtils.getAllTimeSlots();
        this.multiRoomMode = false;
        this.selectedRoomIds = new Set();
    },

    render(rooms, reservations, date) {
        console.log('SchedulerTable.render called with:', { rooms, reservations, date });
        console.log('onReservationClick:', this.onReservationClick);

        if (!this.container) {
            console.error('Container not found');
            return;
        }

        this.rooms = rooms;
        this.reservations = reservations;
        this.selectedDate = date;

        const table = document.createElement('div');
        table.className = 'scheduler-table';

        // Create time header row
        const timeHeaderRow = document.createElement('div');
        timeHeaderRow.className = 'time-header-row';

        // Empty cell for room column
        const roomHeaderCell = document.createElement('div');
        roomHeaderCell.className = 'room-header-cell';
        roomHeaderCell.textContent = I18n.t('room');
        timeHeaderRow.appendChild(roomHeaderCell);

        // Time slot headers
        this.timeSlots.forEach(time => {
            const timeCell = document.createElement('div');
            timeCell.className = 'time-header-cell';
            timeCell.textContent = TimeUtils.formatTimeForDisplay(time);
            timeHeaderRow.appendChild(timeCell);
        });

        table.appendChild(timeHeaderRow);

        // Create room rows and store row index
        this.rooms.forEach((room, rowIndex) => {
            const roomRowWrapper = this.createRoomRow(room, reservations, date, rowIndex);
            table.appendChild(roomRowWrapper);
        });

        this.container.innerHTML = '';
        this.container.appendChild(table);

        // Render reservation bars after grid is created
        // Use requestAnimationFrame to ensure layout is complete
        requestAnimationFrame(() => {
            this.renderReservationBars(reservations, date);
        });
    },

    createRoomRow(room, reservations, date, rowIndex) {
        // Create wrapper that uses display: contents to participate in parent grid
        const roomRow = document.createElement('div');
        roomRow.className = 'room-row';
        roomRow.dataset.roomId = room.id;
        roomRow.dataset.rowIndex = rowIndex;

        // Room label cell
        const roomLabel = document.createElement('div');
        roomLabel.className = 'room-label';

        let checkboxHtml = '';
        if (this.multiRoomMode) {
            const isSelected = this.selectedRoomIds.has(room.id);
            checkboxHtml = `
                <div class="room-checkbox" style="margin-right: 8px;">
                    <input type="checkbox" ${isSelected ? 'checked' : ''} readonly style="pointer-events: none;">
                </div>
            `;
        }

        roomLabel.innerHTML = `
            <div style="display: flex; align-items: center;">
                ${checkboxHtml}
                <div>
                    <div style="font-size: 16px; font-weight: 600;">${I18n.t('room')} ${room.number}</div>
                    <div style="font-size: 12px; color: var(--color-text-secondary); margin-top: 4px;">
                        ${I18n.t('capacity')}: ${room.capacity}
                    </div>
                </div>
            </div>
        `;
        roomRow.appendChild(roomLabel);

        // Get reservations for this room and date (store for later bar rendering)
        const roomReservations = reservations.filter(r =>
            r.roomId === room.id && r.date === date
        );

        // Store reservations on the row for later processing
        roomRow.dataset.reservations = JSON.stringify(roomReservations.map(r => ({
            id: r.id,
            startTime: r.startTime,
            endTime: r.endTime,
            status: r.status
        })));

        // Create time slot cells (no bars here, they'll be added separately)
        this.timeSlots.forEach((time, index) => {
            const timeSlot = document.createElement('div');
            timeSlot.className = 'time-slot';
            timeSlot.dataset.time = time;
            timeSlot.dataset.slotIndex = index;
            timeSlot.dataset.roomId = room.id; // Add room ID to each time slot for easy lookup
            roomRow.appendChild(timeSlot);
        });

        // Add click handler to the entire row
        roomRow.addEventListener('click', (e) => {
            // Don't trigger if clicking on a reservation bar
            if (e.target.closest('.reservation-bar')) return;

            // Detect if clicking on the label part (to toggle selection) OR if in multi-mode generally
            const clickedLabel = e.target.closest('.room-label');

            if (this.multiRoomMode) {
                // In multi-room mode:
                // If clicking label -> toggle selection
                if (clickedLabel) {
                    this.toggleRoomSelection(room.id);
                    return;
                }

                // If clicking slot -> initiate booking for SELECTED rooms
                const timeSlot = e.target.closest('.time-slot');
                if (timeSlot) {
                    const initialTime = timeSlot.dataset.time;

                    if (this.onRoomClick) {
                        // Use Selection. If selection empty, use current.
                        let targetRooms = [];
                        if (this.selectedRoomIds.size > 0) {
                            targetRooms = this.rooms.filter(r => this.selectedRoomIds.has(r.id));
                        } else {
                            targetRooms = [room];
                        }
                        this.onRoomClick(targetRooms, initialTime);
                    }
                }
            } else {
                // Standard Single Mode
                if (this.onRoomClick) {
                    const timeSlot = e.target.closest('.time-slot');
                    const initialTime = timeSlot ? timeSlot.dataset.time : null;
                    console.log('Single mode click - timeSlot:', timeSlot, 'initialTime:', initialTime);

                    this.onRoomClick(room, initialTime);
                }
            }
        });

        return roomRow;
    },

    getReservationStartingAtSlot(reservations, slotIndex) {
        for (let reservation of reservations) {
            const resStartSlot = TimeUtils.timeToSlotIndex(reservation.startTime);
            if (slotIndex === resStartSlot) {
                return reservation;
            }
        }
        return null;
    },

    // Render reservation bars positioned absolutely relative to the grid
    renderReservationBars(reservations, date) {
        console.log('renderReservationBars called with:', reservations.length, 'reservations');
        const table = this.container.querySelector('.scheduler-table');
        if (!table) {
            console.error('Scheduler table not found');
            return;
        }

        // Remove existing bars
        const existingBars = table.querySelectorAll('.reservation-bar');
        console.log('Removing', existingBars.length, 'existing bars');
        existingBars.forEach(bar => bar.remove());

        const tableRect = table.getBoundingClientRect();

        // Group reservations by room
        const reservationsByRoom = {};
        reservations.filter(r => r.date === date).forEach(reservation => {
            if (!reservationsByRoom[reservation.roomId]) {
                reservationsByRoom[reservation.roomId] = [];
            }
            reservationsByRoom[reservation.roomId].push(reservation);
        });

        // Process each room
        Object.keys(reservationsByRoom).forEach(roomId => {
            const roomReservations = reservationsByRoom[roomId];

            // Find room label for this room
            const roomLabels = Array.from(table.querySelectorAll('.room-label'));
            const roomLabel = roomLabels.find(label => {
                const roomRow = label.closest('.room-row');
                return roomRow && roomRow.dataset.roomId === roomId;
            });

            if (!roomLabel) return;

            // Find all time slots for this room using data attribute
            const allTimeSlots = Array.from(table.querySelectorAll('.time-slot'));
            const rowTimeSlots = allTimeSlots
                .filter(slot => slot.dataset.roomId === roomId)
                .sort((a, b) => parseInt(a.dataset.slotIndex) - parseInt(b.dataset.slotIndex));

            if (rowTimeSlots.length === 0) return;

            const firstTimeSlot = rowTimeSlots[0];
            const cellWidth = firstTimeSlot.offsetWidth;
            const cellHeight = roomLabel.offsetHeight;
            const gapSize = 1;

            const roomLabelRect = roomLabel.getBoundingClientRect();
            const rowTop = roomLabelRect.top - tableRect.top;

            roomReservations.forEach(reservation => {
                const startSlot = TimeUtils.timeToSlotIndex(reservation.startTime);
                const endSlot = TimeUtils.timeToSlotIndex(reservation.endTime);
                const span = endSlot - startSlot;

                if (span <= 0 || startSlot >= rowTimeSlots.length) return;

                // Get position of the starting time slot cell
                const startCell = rowTimeSlots[startSlot];
                if (!startCell) return;

                const startCellRect = startCell.getBoundingClientRect();
                const leftOffset = startCellRect.left - tableRect.left + 4;
                const topOffset = rowTop + 8;
                const width = (span * cellWidth) + ((span - 1) * gapSize) - 8;

                // Create bar
                const bar = document.createElement('div');
                bar.className = 'reservation-bar';

                // Add status class
                if (reservation.status === 'pending') {
                    bar.classList.add('reservation-bar-pending');
                } else {
                    bar.classList.add('reservation-bar-approved');
                }

                bar.style.position = 'absolute';
                bar.style.left = `${leftOffset}px`;
                bar.style.top = `${topOffset}px`;
                bar.style.width = `${width}px`;
                bar.style.height = `${cellHeight - 16}px`;
                bar.style.cursor = 'pointer';

                // Add text content
                const name = reservation.submitterName || 'Unknown';
                const purpose = reservation.purpose || '';

                bar.innerHTML = `
                    <div class="reservation-bar-name" title="${name}">${name}</div>
                    ${width > 60 ? `<div class="reservation-bar-purpose" title="${purpose}">${purpose}</div>` : ''}
                `;

                // Store reservation data on the element
                bar.dataset.reservationId = reservation.id;
                bar.dataset.reservationData = JSON.stringify(reservation);

                console.log('Creating reservation bar for:', reservation.id, 'at position:', { leftOffset, topOffset, width });

                // Add click handler for reservation bars
                bar.addEventListener('click', (e) => {
                    e.stopPropagation();
                    console.log('Reservation bar clicked:', reservation);
                    console.log('onReservationClick callback:', this.onReservationClick);
                    // Use onReservationClick if available (management mode)
                    if (this.onReservationClick && typeof this.onReservationClick === 'function') {
                        console.log('Calling onReservationClick...');
                        this.onReservationClick(reservation);
                    } else {
                        console.log('No onReservationClick callback available');
                    }
                });

                table.appendChild(bar);
            });
        });
    },

    updateRooms(rooms) {
        if (this.selectedDate) {
            this.render(rooms, this.reservations, this.selectedDate);
        }
    },

    updateReservations(reservations) {
        if (this.selectedDate && this.rooms.length > 0) {
            this.render(this.rooms, reservations, this.selectedDate);
        }
    },

    // Recalculate bar positions when window is resized
    handleResize() {
        if (this.selectedDate && this.reservations.length > 0) {
            this.renderReservationBars(this.reservations, this.selectedDate);
        }
    },

    // Multi-Room Features
    setMultiRoomMode(enabled) {
        this.multiRoomMode = enabled;
        this.selectedRoomIds = new Set();
        // Re-render to show/hide checkboxes
        if (this.selectedDate) {
            this.render(this.rooms, this.reservations, this.selectedDate);
        }
    },

    toggleRoomSelection(roomId) {
        if (this.selectedRoomIds.has(roomId)) {
            this.selectedRoomIds.delete(roomId);
        } else {
            this.selectedRoomIds.add(roomId);
        }
        // Re-render to update checkbox state (or just update key element for performance)
        // Full re-render is safer for now to ensure consistency
        this.render(this.rooms, this.reservations, this.selectedDate);
    }
};

