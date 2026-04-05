// Reservation Modal Component
const ReservationModal = {
    modal: null,
    content: null,
    room: null,
    date: null,
    onSubmit: null,
    onClose: null,
    form: null,

    init(modalId, contentId, onSubmitCallback, onCloseCallback) {
        this.modal = document.getElementById(modalId);
        this.content = document.getElementById(contentId);
        this.onSubmit = onSubmitCallback;
        this.onClose = onCloseCallback;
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

    open(roomOrRooms, date, existingReservations, initialStartTime = null) {
        this.rooms = Array.isArray(roomOrRooms) ? roomOrRooms : [roomOrRooms];
        this.room = this.rooms[0];
        this.date = date;
        this.initialStartTime = initialStartTime;
        this.render(existingReservations);
        if (this.modal) {
            this.modal.style.display = 'flex';
            // If we have an initial start time, trigger the change event logic to populate end times
            if (this.initialStartTime) {
                const startTimeSelect = document.getElementById('start-time');
                const endTimeSelect = document.getElementById('end-time');
                const durationDisplay = document.getElementById('duration-display');

                if (startTimeSelect && endTimeSelect) {
                    this.updateEndTimeOptions(startTimeSelect, endTimeSelect);
                    // attempt to set a default end time (30 mins later)
                    /* const times = TimeUtils.getAvailableTimeSlots();
                    const startIndex = times.indexOf(this.initialStartTime);
                    if (startIndex >= 0 && startIndex < times.length - 1) {
                         endTimeSelect.value = times[startIndex + 1];
                    } */ // Optional: auto-select 30 min duration
                    this.updateDuration(startTimeSelect, endTimeSelect, durationDisplay);
                }
            }

            // Focus on first input
            setTimeout(() => {
                const firstInput = this.form?.querySelector('input, select');
                if (firstInput) firstInput.focus();
            }, 100);
        }
    },

    close() {
        if (this.modal) {
            this.modal.style.display = 'none';
        }
        if (this.form) {
            this.form.reset();
        }
        this.clearErrors();
        if (this.onClose) {
            this.onClose();
        }
    },

    isOpen() {
        return this.modal && this.modal.style.display !== 'none';
    },

    render(existingReservations) {
        if (!this.content) return;

        const availableTimes = TimeUtils.getAvailableTimeSlots();

        let headerText = `${I18n.t('createReservation')} - `;
        if (this.rooms && this.rooms.length > 1) {
            headerText += `${this.rooms.length} Rooms`;
            // Optional: Add subtitle or tooltip with room numbers
        } else if (this.room) {
            headerText += `${I18n.t('room')} ${this.room.number}`;
        }

        this.content.innerHTML = `
            <div class="modal-header">
                <h2>${headerText}</h2>
                ${this.rooms && this.rooms.length > 1 ? `<div style="font-size: 0.9em; color: #666; margin-top: 4px;">Selected: ${this.rooms.map(r => r.number).join(', ')}</div>` : ''}
            </div>
            <div class="modal-body">
                <form class="reservation-form" id="reservation-form">
                    <div class="form-group">
                        <label>${I18n.t('date')}</label>
                        <input type="text" value="${this.formatDate(this.date)}" readonly>
                    </div>

                    <div class="form-row">
                        <div class="form-group">
                            <label for="start-time">${I18n.t('startTime')} *</label>
                            <select id="start-time" name="startTime" required>
                                <option value="">${I18n.t('selectStartTime')}</option>
                                ${availableTimes.map(time =>
            `<option value="${time}" ${time === this.initialStartTime ? 'selected' : ''}>${TimeUtils.formatTimeForDisplay(time)}</option>`
        ).join('')}
                            </select>
                        </div>

                        <div class="form-group">
                            <label for="end-time">${I18n.t('endTime')} *</label>
                            <select id="end-time" name="endTime" required>
                                <option value="">${I18n.t('selectEndTime')}</option>
                                ${availableTimes.map(time =>
            `<option value="${time}">${TimeUtils.formatTimeForDisplay(time)}</option>`
        ).join('')}
                            </select>
                        </div>
                    </div>

                    <div id="duration-display" class="duration-display" style="display: none;"></div>

                    <div class="form-group">
                        <label for="submitter-name">${I18n.t('submitterName')} *</label>
                        <input type="text" id="submitter-name" name="submitterName" placeholder="${I18n.t('submitterNamePlaceholder')}" required>
                    </div>



                    <div class="form-group">
                        <label for="purpose">${I18n.t('purpose')} *</label>
                        <textarea id="purpose" name="purpose" placeholder="${I18n.t('purposePlaceholder')}" required></textarea>
                    </div>

                    <div class="recurring-section">
                        <div class="recurring-toggle-container" id="repeat-toggle-container">
                            <input type="checkbox" id="repeat-toggle" name="repeat">
                            <label for="repeat-toggle" style="margin-bottom: 0; cursor: pointer;">${I18n.t('repeat')}</label>
                        </div>

                        <div id="recurring-fields" class="recurring-fields" style="display: none;">
                            <div class="form-row">
                                <div class="form-group">
                                    <label for="repeat-frequency">${I18n.t('frequency')}</label>
                                    <select id="repeat-frequency" name="frequency">
                                        <option value="weekly">${I18n.t('weekly')}</option>
                                        <option value="monthly">${I18n.t('monthly')}</option>
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="repeat-duration" id="repeat-duration-label">${I18n.t('repeatFor')} (weeks)</label>
                                    <input type="number" id="repeat-duration" name="duration" value="4" min="1" max="24">
                                </div>
                            </div>
                            
                            <div id="monthly-mode-wrapper" style="display: none; margin-bottom: 12px;">
                                <label style="display: block; font-size: 14px; margin-bottom: 8px;">${I18n.t('repeatMode')}</label>
                                <div style="display: flex; flex-direction: column; gap: 8px;">
                                    <label style="font-weight: normal; cursor: pointer; display: flex; align-items: center; gap: 8px;">
                                        <input type="radio" name="monthlyMode" value="sameDay">
                                        <span id="label-same-day">${I18n.t('sameDayOfMonth')}</span>
                                    </label>
                                    <label style="font-weight: normal; cursor: pointer; display: flex; align-items: center; gap: 8px;">
                                        <input type="radio" name="monthlyMode" value="nthWeekday" checked>
                                        <span id="label-nth-weekday">${I18n.t('nthWeekdayOfMonth')}</span>
                                    </label>
                                </div>
                            </div>

                            <div id="recurring-summary" class="recurring-summary"></div>
                            <div id="recurring-dates-preview" class="recurring-dates-preview"></div>
                        </div>
                    </div>

                    <div id="form-errors" class="error-message"></div>
                </form>
            </div>
            <div class="modal-footer">
                <button type="button" class="secondary" id="cancel-button">${I18n.t('cancel')}</button>
                <button type="submit" class="submit-button" id="submit-button" form="reservation-form">${I18n.t('submit')}</button>
            </div>
        `;

        this.form = document.getElementById('reservation-form');
        const cancelButton = document.getElementById('cancel-button');
        const submitButton = document.getElementById('submit-button');
        const startTimeSelect = document.getElementById('start-time');
        const endTimeSelect = document.getElementById('end-time');
        const durationDisplay = document.getElementById('duration-display');
        const formErrors = document.getElementById('form-errors');

        // Cancel button
        cancelButton.addEventListener('click', () => {
            this.close();
        });

        // Update end time options based on start time
        startTimeSelect.addEventListener('change', () => {
            this.updateEndTimeOptions(startTimeSelect, endTimeSelect);
            this.updateDuration(startTimeSelect, endTimeSelect, durationDisplay);
            this.validateForm(existingReservations);
        });

        endTimeSelect.addEventListener('change', () => {
            this.updateDuration(startTimeSelect, endTimeSelect, durationDisplay);
            this.validateForm(existingReservations);
        });

        // Form submission
        this.form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleSubmit(existingReservations);
        });

        // Real-time validation
        this.form.addEventListener('input', () => {
            this.validateForm(existingReservations);
        });

        // Recurring logic
        const repeatToggle = document.getElementById('repeat-toggle');
        const recurringFields = document.getElementById('recurring-fields');
        const frequencySelect = document.getElementById('repeat-frequency');
        const durationInput = document.getElementById('repeat-duration');
        const durationLabel = document.getElementById('repeat-duration-label');
        const monthlyModeWrapper = document.getElementById('monthly-mode-wrapper');

        repeatToggle.addEventListener('change', () => {
            recurringFields.style.display = repeatToggle.checked ? 'block' : 'none';
            this.updateRecurringOptions();
            this.updateRecurringSummary();
            this.validateForm(existingReservations);
        });

        frequencySelect.addEventListener('change', () => {
            this.updateRecurringOptions();
            this.updateRecurringSummary();
            this.validateForm(existingReservations);
        });

        durationInput.addEventListener('input', () => {
            this.updateRecurringSummary();
            this.validateForm(existingReservations);
        });

        this.form.querySelectorAll('input[name="monthlyMode"]').forEach(radio => {
            radio.addEventListener('change', () => {
                this.updateRecurringSummary();
                this.validateForm(existingReservations);
            });
        });
    },

    updateRecurringOptions() {
        const freq = document.getElementById('repeat-frequency').value;
        const durationLabel = document.getElementById('repeat-duration-label');
        const durationInput = document.getElementById('repeat-duration');
        const monthlyModeWrapper = document.getElementById('monthly-mode-wrapper');

        if (freq === 'weekly') {
            durationLabel.textContent = `${I18n.t('repeatFor')} (${I18n.t('weeks')})`;
            durationInput.max = 24;
            if (parseInt(durationInput.value) > 24) durationInput.value = 24;
            monthlyModeWrapper.style.display = 'none';
        } else {
            durationLabel.textContent = `${I18n.t('repeatFor')} (${I18n.t('months')})`;
            durationInput.max = 6;
            if (parseInt(durationInput.value) > 6) durationInput.value = 6;
            monthlyModeWrapper.style.display = 'block';
            this.updateMonthlyLabels();
        }
    },

    updateMonthlyLabels() {
        const date = new Date(this.date);
        const day = date.getUTCDate();
        const weekday = date.getUTCDay();
        const nth = Math.ceil(day / 7);
        const weekdayName = date.toLocaleDateString(I18n.getLanguage() === 'zh' ? 'zh-CN' : 'en-US', { weekday: 'long', timeZone: 'UTC' });

        const nthWords = ['first', 'second', 'third', 'fourth', 'fifth'];
        const nthWord = I18n.t(nthWords[nth - 1]);

        document.getElementById('label-same-day').textContent = `${I18n.t('sameDayOfMonth')} (${day})`;
        document.getElementById('label-nth-weekday').textContent = `${I18n.t('nthWeekdayOfMonth')} (${nthWord} ${weekdayName})`;
    },

    updateRecurringSummary() {
        const repeatToggle = document.getElementById('repeat-toggle');
        if (!repeatToggle.checked) return;

        const freq = document.getElementById('repeat-frequency').value;
        const duration = parseInt(document.getElementById('repeat-duration').value) || 0;
        const monthlyModeRadio = this.form.querySelector('input[name="monthlyMode"]:checked');
        const monthlyMode = monthlyModeRadio ? monthlyModeRadio.value : 'sameDay';
        const summaryDiv = document.getElementById('recurring-summary');
        const previewDiv = document.getElementById('recurring-dates-preview');

        if (duration <= 0) {
            summaryDiv.textContent = '';
            previewDiv.textContent = '';
            return;
        }

        const dates = this.calculateRecurringDates(this.date, freq, duration, monthlyMode);
        const lastDate = new Date(dates[dates.length - 1]);
        const lastDateStr = lastDate.toLocaleDateString(I18n.getLanguage() === 'zh' ? 'zh-CN' : 'en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'short',
            timeZone: 'UTC'
        });

        summaryDiv.textContent = `${I18n.t('totalBookings')}: ${dates.length} ${I18n.t('until')} ${lastDateStr}`;

        previewDiv.innerHTML = dates.map(d => {
            const dateObj = new Date(d);
            return `<div style="margin-bottom: 2px;">• ${dateObj.toLocaleDateString(I18n.getLanguage() === 'zh' ? 'zh-CN' : 'en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}</div>`;
        }).join('');
    },

    calculateRecurringDates(startDateStr, frequency, count, monthlyMode = 'sameDay') {
        const dates = [];
        const baseDate = new Date(startDateStr);

        for (let i = 0; i < count; i++) {
            const nextDate = new Date(baseDate);
            if (frequency === 'weekly') {
                nextDate.setUTCDate(baseDate.getUTCDate() + (i * 7));
            } else if (frequency === 'monthly') {
                if (monthlyMode === 'sameDay') {
                    nextDate.setUTCMonth(baseDate.getUTCMonth() + i);
                    // Handle edge cases like Jan 31 -> Feb 28
                    if (nextDate.getUTCDate() !== baseDate.getUTCDate()) {
                        nextDate.setUTCDate(0); // Set to last day of previous month
                    }
                } else if (monthlyMode === 'nthWeekday') {
                    const year = baseDate.getUTCFullYear();
                    const month = baseDate.getUTCMonth() + i;
                    const nth = Math.ceil(baseDate.getUTCDate() / 7);
                    const weekday = baseDate.getUTCDay();

                    const calculatedDate = this.getDateOfNthWeekday(year, month, nth, weekday);
                    nextDate.setTime(calculatedDate.getTime());
                }
            }
            dates.push(nextDate.toISOString().split('T')[0]);
        }
        return dates;
    },

    getDateOfNthWeekday(year, month, nth, weekday) {
        // Start from the first day of the month
        const date = new Date(Date.UTC(year, month, 1));

        // Find the first occurrence of the weekday
        while (date.getUTCDay() !== weekday) {
            date.setUTCDate(date.getUTCDate() + 1);
        }

        // Add (nth - 1) weeks
        date.setUTCDate(date.getUTCDate() + (nth - 1) * 7);

        // If we overshot the month (e.g. 5th Monday in a month with only 4), go back to last week of month
        const targetMonth = new Date(Date.UTC(year, month, 1)).getUTCMonth();
        if (date.getUTCMonth() !== targetMonth) {
            const lastDay = new Date(Date.UTC(year, month + 1, 0));
            while (lastDay.getUTCDay() !== weekday) {
                lastDay.setUTCDate(lastDay.getUTCDate() - 1);
            }
            return lastDay;
        }

        return date;
    },

    updateEndTimeOptions(startSelect, endSelect) {
        const startValue = startSelect.value;
        const availableTimes = TimeUtils.getAvailableTimeSlots();

        endSelect.innerHTML = `<option value="">${I18n.t('selectEndTime')}</option>`;

        if (startValue) {
            const startIndex = availableTimes.indexOf(startValue);
            availableTimes.forEach((time, index) => {
                if (index > startIndex) {
                    const option = document.createElement('option');
                    option.value = time;
                    option.textContent = TimeUtils.formatTimeForDisplay(time);
                    endSelect.appendChild(option);
                }
            });
        } else {
            availableTimes.forEach(time => {
                const option = document.createElement('option');
                option.value = time;
                option.textContent = TimeUtils.formatTimeForDisplay(time);
                endSelect.appendChild(option);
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

    validateForm(existingReservations) {
        if (!this.form) return false;

        const formData = new FormData(this.form);
        const data = {
            // If single room, keep backward compat, but we primarily use logic below
            roomId: this.rooms[0].id,
            roomIds: this.rooms.map(r => r.id),
            date: this.date,
            startTime: formData.get('startTime'),
            endTime: formData.get('endTime'),
            purpose: formData.get('purpose'),
            submitterName: formData.get('submitterName')
        };

        // Validate using batch logic
        // We can reuse Validation.validateReservation but loop it ourselves here or use a new method
        // Let's loop here for simplicity to avoid huge changes to Validation util yet
        let isValid = true;
        let errors = [];

        // Basic field validation (shared)
        const basicValidation = Validation.validateReservation({ ...data, roomId: this.rooms[0].id }, [], null);
        if (basicValidation.errors.length > 0) {
            // Filter out specific room conflict errors from basic checks, we check conflicts below
            // actually validateReservation does both.
            // We should check basic fields first.
        }

        // Check for each room
        for (const room of this.rooms) {
            const roomData = { ...data, roomId: room.id };
            const validation = Validation.validateReservation(roomData, existingReservations);
            if (!validation.isValid) {
                isValid = false;
                // Add room specific error info
                validation.errors.forEach(err => {
                    errors.push(`${I18n.t('room')} ${room.number}: ${err}`);
                });
            }
        }

        // Remove duplicates and display
        const uniqueErrors = [...new Set(errors)];

        const submitButton = document.getElementById('submit-button');
        const formErrors = document.getElementById('form-errors');

        if (isValid) {
            submitButton.classList.add('ready');
            formErrors.textContent = '';
        } else {
            submitButton.classList.remove('ready');
            formErrors.innerHTML = uniqueErrors.join('<br>');
        }

        return isValid;
    },

    async handleSubmit(existingReservations) {
        if (!this.form) return;

        const formData = new FormData(this.form);
        const data = {
            roomId: this.rooms[0].id,
            roomIds: this.rooms.map(r => r.id),
            date: this.date,
            startTime: formData.get('startTime'),
            endTime: formData.get('endTime'),
            purpose: formData.get('purpose'),
            submitterName: formData.get('submitterName')
        };

        // Re-validate basic fields
        if (!this.validateForm(existingReservations)) {
            return;
        }

        const isRecurring = formData.get('repeat') === 'on';
        if (isRecurring) {
            const freq = formData.get('frequency');
            const duration = parseInt(formData.get('duration'));
            const monthlyMode = formData.get('monthlyMode') || 'sameDay';
            const dates = this.calculateRecurringDates(this.date, freq, duration, monthlyMode);

            data.recurring = {
                frequency: freq,
                duration: duration,
                monthlyMode: monthlyMode,
                dates: dates
            };

            // Perform multi-date conflict check
            const submitButton = document.getElementById('submit-button');
            const originalText = submitButton.textContent;
            submitButton.disabled = true;
            submitButton.textContent = 'Checking conflicts...';

            try {
                const allConflicts = [];
                // Check each room independently for all dates
                for (const roomId of data.roomIds) {
                    // Optimized: Fetch all reservations for this room and date range in one go?
                    // Firestore doesn't support easy "OR" on dates easily for large ranges without complex queries.
                    // But we can fetch by room and then filter in memory if the range isn't too huge.
                    // For simplicity, let's fetch for each date or use a range if possible.
                    // Let's use fetchReservationsByDate for each date since we already have it.
                    for (const checkDate of dates) {
                        // Skip the first date as it's already validated by validateForm
                        if (checkDate === this.date) continue;

                        const dailyReservations = await FirestoreService.fetchReservationsByDate(checkDate);
                        const roomObject = this.rooms.find(r => r.id === roomId);
                        const validation = Validation.validateReservation({ ...data, roomId, date: checkDate }, dailyReservations);

                        if (!validation.isValid) {
                            validation.errors.forEach(err => {
                                allConflicts.push(`${checkDate} (${roomObject.number}): ${err}`);
                            });
                        }
                    }
                }

                if (allConflicts.length > 0) {
                    const formErrors = document.getElementById('form-errors');
                    formErrors.innerHTML = `<strong>Conflict detected in recurring series:</strong><br>${allConflicts.join('<br>')}`;
                    submitButton.disabled = false;
                    submitButton.textContent = originalText;
                    return;
                }
            } catch (error) {
                console.error('Error checking recurring conflicts:', error);
                alert('Connection error while checking conflicts. Please try again.');
                submitButton.disabled = false;
                submitButton.textContent = originalText;
                return;
            }

            submitButton.disabled = false;
            submitButton.textContent = originalText;
        }

        if (this.onSubmit) {
            this.onSubmit(data);
        }
    },

    clearErrors() {
        const formErrors = document.getElementById('form-errors');
        if (formErrors) {
            formErrors.textContent = '';
        }
        const submitButton = document.getElementById('submit-button');
        if (submitButton) {
            submitButton.classList.remove('ready');
        }
    },

    formatDate(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        // Explicitly use UTC to prevent timezone shifts (e.g. showing previous day)
        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            timeZone: 'UTC'
        });
    }
};

