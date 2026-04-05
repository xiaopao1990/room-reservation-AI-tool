// Edit Reservation Modal Component
const EditReservationModal = {
    modal: null,
    content: null,
    reservation: null,
    room: null,
    form: null,
    onSubmit: null,

    init(modalId, contentId, onSubmitCallback) {
        this.modal = document.getElementById(modalId);
        this.content = document.getElementById(contentId);
        this.onSubmit = onSubmitCallback;
        this.setupEventListeners();
    },

    setupEventListeners() {
        if (this.modal) {
            this.modal.addEventListener('click', (e) => {
                if (e.target === this.modal) {
                    this.close();
                }
            });
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isOpen()) {
                this.close();
            }
        });
    },

    open(reservation, room, existingReservations) {
        this.reservation = reservation;
        this.room = room;
        this.existingReservations = existingReservations;
        this.render();
        if (this.modal) {
            this.modal.style.display = 'flex';
        }
    },

    close() {
        if (this.modal) {
            this.modal.style.display = 'none';
        }
        if (this.form) {
            this.form.reset();
        }
    },

    isOpen() {
        return this.modal && this.modal.style.display !== 'none';
    },

    render() {
        if (!this.content || !this.reservation || !this.room) return;

        const availableTimes = TimeUtils.getAvailableTimeSlots();

        this.content.innerHTML = `
            <div class="modal-header">
                <h2>Edit Reservation - ${I18n.t('room')} ${this.room.number}</h2>
            </div>
            <div class="modal-body">
                <form class="reservation-form" id="edit-reservation-form">
                    <div class="form-group">
                        <label>${I18n.t('date')}</label>
                        <input type="date" id="edit-date" name="date" value="${this.reservation.date}" required>
                    </div>

                    <div class="form-row">
                        <div class="form-group">
                            <label for="edit-start-time">${I18n.t('startTime')} *</label>
                            <select id="edit-start-time" name="startTime" required>
                                ${availableTimes.map(time =>
            `<option value="${time}" ${time === this.reservation.startTime ? 'selected' : ''}>${TimeUtils.formatTimeForDisplay(time)}</option>`
        ).join('')}
                            </select>
                        </div>

                        <div class="form-group">
                            <label for="edit-end-time">${I18n.t('endTime')} *</label>
                            <select id="edit-end-time" name="endTime" required>
                                ${availableTimes.map(time =>
            `<option value="${time}" ${time === this.reservation.endTime ? 'selected' : ''}>${TimeUtils.formatTimeForDisplay(time)}</option>`
        ).join('')}
                            </select>
                        </div>
                    </div>

                    <div id="edit-duration-display" class="duration-display" style="display: none;"></div>

                    <div class="form-group">
                        <label for="edit-submitter-name">${I18n.t('submitterName')} *</label>
                        <input type="text" id="edit-submitter-name" name="submitterName" 
                               value="${this.reservation.submitterName || ''}" required>
                    </div>

                    <div class="form-group">
                        <label for="edit-purpose">${I18n.t('purpose')} *</label>
                        <textarea id="edit-purpose" name="purpose" required>${this.reservation.purpose}</textarea>
                    </div>

                    <div id="edit-form-errors" class="error-message"></div>
                </form>
            </div>
            <div class="modal-footer">
                <button type="button" class="secondary" id="edit-cancel-button">${I18n.t('cancel')}</button>
                <button type="submit" class="submit-button" id="edit-submit-button" form="edit-reservation-form">Save Changes</button>
            </div>
        `;

        this.form = document.getElementById('edit-reservation-form');
        const cancelButton = document.getElementById('edit-cancel-button');
        const startTimeSelect = document.getElementById('edit-start-time');
        const endTimeSelect = document.getElementById('edit-end-time');
        const durationDisplay = document.getElementById('edit-duration-display');

        cancelButton.addEventListener('click', () => this.close());

        // Update end time options and duration
        startTimeSelect.addEventListener('change', () => {
            this.updateEndTimeOptions(startTimeSelect, endTimeSelect);
            this.updateDuration(startTimeSelect, endTimeSelect, durationDisplay);
        });

        endTimeSelect.addEventListener('change', () => {
            this.updateDuration(startTimeSelect, endTimeSelect, durationDisplay);
        });

        // Initialize duration display
        this.updateDuration(startTimeSelect, endTimeSelect, durationDisplay);

        this.form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleSubmit();
        });
    },

    updateEndTimeOptions(startSelect, endSelect) {
        const startValue = startSelect.value;
        const availableTimes = TimeUtils.getAvailableTimeSlots();
        const currentEndValue = endSelect.value;

        endSelect.innerHTML = '';

        if (startValue) {
            const startIndex = availableTimes.indexOf(startValue);
            availableTimes.forEach((time, index) => {
                if (index > startIndex) {
                    const option = document.createElement('option');
                    option.value = time;
                    option.textContent = TimeUtils.formatTimeForDisplay(time);
                    if (time === currentEndValue) {
                        option.selected = true;
                    }
                    endSelect.appendChild(option);
                }
            });
        }
    },

    updateDuration(startSelect, endSelect, durationDisplay) {
        const startTime = startSelect.value;
        const endTime = endSelect.value;

        if (startTime && endTime) {
            const duration = TimeUtils.calculateDuration(startTime, endTime);
            const hours = Math.floor(duration / 60);
            const minutes = duration % 60;
            let durationText = '';

            if (hours > 0) {
                durationText = `${hours} hour${hours > 1 ? 's' : ''}`;
                if (minutes > 0) {
                    durationText += ` ${minutes} minute${minutes > 1 ? 's' : ''}`;
                }
            } else {
                durationText = `${minutes} minute${minutes > 1 ? 's' : ''}`;
            }

            durationDisplay.textContent = `${I18n.t('duration')}: ${durationText}`;
            durationDisplay.style.display = 'block';
        } else {
            durationDisplay.style.display = 'none';
        }
    },

    handleSubmit() {
        if (!this.form) return;

        const formData = new FormData(this.form);
        const updatedData = {
            date: formData.get('date'),
            startTime: formData.get('startTime'),
            endTime: formData.get('endTime'),
            submitterName: formData.get('submitterName'),
            purpose: formData.get('purpose')
        };

        // Validate: check for conflicts (excluding current reservation)
        const conflictingReservations = this.existingReservations.filter(r =>
            r.id !== this.reservation.id &&
            r.roomId === this.reservation.roomId &&
            r.date === updatedData.date
        );

        const testData = {
            ...updatedData,
            roomId: this.reservation.roomId
        };

        const validation = Validation.validateReservation(testData, conflictingReservations);

        if (!validation.isValid) {
            const errorDiv = document.getElementById('edit-form-errors');
            errorDiv.textContent = validation.errors[0];
            return;
        }

        if (this.onSubmit) {
            this.onSubmit(this.reservation.id, updatedData);
        }
    }
};
