// Confirmation Modal Component
const ConfirmationModal = {
    modal: null,
    content: null,
    reservation: null,
    room: null,
    onConfirm: null,
    onCancel: null,

    init(modalId, contentId, onConfirmCallback, onCancelCallback) {
        this.modal = document.getElementById(modalId);
        this.content = document.getElementById(contentId);
        this.onConfirm = onConfirmCallback;
        this.onCancel = onCancelCallback;
        this.setupEventListeners();
    },

    setupEventListeners() {
        // Close modal when clicking overlay
        if (this.modal) {
            this.modal.addEventListener('click', (e) => {
                if (e.target === this.modal) {
                    this.close();
                }
            });
        }

        // Close on Escape key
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
        if (this.onCancel) {
            this.onCancel();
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

        // Multi-Room Display Logic
        let roomDisplayValue = this.room.number;
        if (this.reservation.roomIds && this.reservation.roomIds.length > 1) {
            // We might not have all room objects here easily unless we fetch them or pass them.
            // But we know the IDs. Ideally pass names.
            // For now, let's just list the count or if possible, names?
            // "Multi-Room (3 Rooms)" or similar is safe.
            // Or "Room 101, 102, ..." if we had access.
            // We can try to rely on IDs or just generic text if names missing.
            roomDisplayValue = `${this.reservation.roomIds.length} Rooms (Includes ${this.room.number})`;
        }

        this.content.innerHTML = `
            <div class="modal-header">
                <h2>${I18n.t('confirmReservation')}</h2>
            </div>
            <div class="modal-body">
                <div class="confirmation-modal-content">
                    <p style="margin-bottom: 20px;">${I18n.t('reviewDetails')}</p>
                    
                    <div class="confirmation-details">
                        <div class="confirmation-detail-item">
                            <span class="confirmation-detail-label">${I18n.t('room')}:</span>
                            <span class="confirmation-detail-value">${roomDisplayValue}</span>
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

                        ${this.reservation.recurring ? `
                            <div class="confirmation-details recurring-info" style="margin-top: 20px; border: 1px solid var(--color-primary); background-color: var(--color-light-blue);">
                                <div style="font-weight: 700; color: var(--color-primary); margin-bottom: 10px; display: flex; align-items: center; gap: 8px;">
                                    <span>📅 ${I18n.t('recurring')}</span>
                                    <span style="font-size: 11px; background: var(--color-primary); color: white; padding: 2px 6px; border-radius: 10px;">
                                        ${this.reservation.recurring.frequency === 'weekly' ? I18n.t('weekly') : I18n.t('monthly')}
                                    </span>
                                </div>
                                <div style="font-size: 14px; margin-bottom: 8px;">
                                    ${I18n.t('totalBookings')}: <strong>${this.reservation.recurring.dates.length}</strong>
                                </div>
                                <div style="font-size: 12px; color: #555; max-height: 120px; overflow-y: auto; background: white; padding: 10px; border-radius: var(--radius-small);">
                                    ${this.reservation.recurring.dates.map(d => {
            const dateObj = new Date(d);
            return `<div style="padding: 4px 0; border_bottom: 1px solid #eee;">• ${dateObj.toLocaleDateString(I18n.getLanguage() === 'zh' ? 'zh-CN' : 'en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}</div>`;
        }).join('')}
                                </div>
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="secondary" id="cancel-confirmation-button">${I18n.t('cancel')}</button>
                <button type="button" id="confirm-button">${I18n.t('confirm')}</button>
            </div>
        `;

        const cancelButton = document.getElementById('cancel-confirmation-button');
        const confirmButton = document.getElementById('confirm-button');

        cancelButton.addEventListener('click', () => {
            this.close();
        });

        confirmButton.addEventListener('click', () => {
            if (this.onConfirm) {
                this.onConfirm(this.reservation);
            }
        });
    },

    formatDate(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        // Explicitly use UTC to prevent timezone shifts
        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            timeZone: 'UTC'
        });
    }
};

