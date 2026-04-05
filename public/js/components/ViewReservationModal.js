// View Reservation Modal Component
const ViewReservationModal = {
    modal: null,
    content: null,
    reservation: null,
    room: null,
    onEdit: null,
    onDelete: null,

    init(modalId, contentId, onEditCallback, onDeleteCallback) {
        this.modal = document.getElementById(modalId);
        this.content = document.getElementById(contentId);
        this.onEdit = onEditCallback;
        this.onDelete = onDeleteCallback;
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

    open(reservation, room) {
        this.reservation = reservation;
        this.room = room;
        this.render();
        if (this.modal) {
            this.modal.style.display = 'flex';
        }
    },

    close() {
        if (this.modal) {
            this.modal.style.display = 'none';
        }
    },

    isOpen() {
        return this.modal && this.modal.style.display !== 'none';
    },

    render() {
        if (!this.content || !this.reservation || !this.room) return;

        const duration = TimeUtils.calculateDuration(this.reservation.startTime, this.reservation.endTime);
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

        this.content.innerHTML = `
            <div class="modal-header">
                <h2>${I18n.t('reservationDetails')}</h2>
            </div>
            <div class="modal-body">
                <div class="confirmation-modal-content">
                    <div class="confirmation-details">
                        <div class="confirmation-detail-item">
                            <span class="confirmation-detail-label">${I18n.t('room')}:</span>
                            <span class="confirmation-detail-value">${this.room.number}</span>
                        </div>
                        <div class="confirmation-detail-item">
                            <span class="confirmation-detail-label">${I18n.t('date')}:</span>
                            <span class="confirmation-detail-value">${this.formatDate(this.reservation.date)}</span>
                        </div>
                        <div class="confirmation-detail-item">
                            <span class="confirmation-detail-label">${I18n.t('time')}:</span>
                            <span class="confirmation-detail-value">
                                ${TimeUtils.formatTimeForDisplay(this.reservation.startTime)} - 
                                ${TimeUtils.formatTimeForDisplay(this.reservation.endTime)}
                            </span>
                        </div>
                        <div class="confirmation-detail-item">
                            <span class="confirmation-detail-label">${I18n.t('duration')}:</span>
                            <span class="confirmation-detail-value">${durationText}</span>
                        </div>
                        <div class="confirmation-detail-item">
                            <span class="confirmation-detail-label">${I18n.t('submitterName')}:</span>
                            <span class="confirmation-detail-value">${this.reservation.submitterName || ''}</span>
                        </div>
                        <div class="confirmation-detail-item">
                            <span class="confirmation-detail-label">${I18n.t('purpose')}:</span>
                            <span class="confirmation-detail-value">${this.reservation.purpose}</span>
                        </div>
                    </div>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="secondary" id="close-button">${I18n.t('close')}</button>
                <button type="button" class="secondary" id="edit-button">Edit</button>
                <button type="button" class="danger" id="delete-button">Delete</button>
            </div>
        `;

        const closeButton = document.getElementById('close-button');
        const editButton = document.getElementById('edit-button');
        const deleteButton = document.getElementById('delete-button');

        closeButton.addEventListener('click', () => this.close());

        editButton.addEventListener('click', () => {
            if (this.onEdit) {
                this.onEdit(this.reservation, this.room);
            }
            this.close();
        });

        deleteButton.addEventListener('click', () => {
            if (this.onDelete) {
                this.onDelete(this.reservation);
            }
            this.close();
        });
    },

    formatDate(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            timeZone: 'UTC'
        });
    }
};
