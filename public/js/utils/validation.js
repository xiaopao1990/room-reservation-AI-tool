// Validation utilities for reservations

const Validation = {
  // Check if two time ranges overlap
  timesOverlap(start1, end1, start2, end2) {
    const start1Min = this.timeToMinutes(start1);
    const end1Min = this.timeToMinutes(end1);
    const start2Min = this.timeToMinutes(start2);
    const end2Min = this.timeToMinutes(end2);

    return start1Min < end2Min && end1Min > start2Min;
  },

  // Convert time string to minutes
  timeToMinutes(time) {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  },

  // Validate email format
  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  // Check if end time is after start time
  isValidTimeRange(startTime, endTime) {
    const start = this.timeToMinutes(startTime);
    const end = this.timeToMinutes(endTime);
    return end > start;
  },

  // Validate reservation form data
  validateReservation(data, existingReservations = [], excludeReservationId = null) {
    const errors = [];

    // Check required fields
    if (!data.roomId) {
      errors.push(I18n.t('roomRequired'));
    }
    if (!data.date) {
      errors.push(I18n.t('dateRequired'));
    }
    if (!data.startTime) {
      errors.push(I18n.t('startTimeRequired'));
    }
    if (!data.endTime) {
      errors.push(I18n.t('endTimeRequired'));
    }
    if (!data.purpose || data.purpose.trim() === '') {
      errors.push(I18n.t('purposeRequired'));
    }
    if (!data.submitterName || data.submitterName.trim() === '') {
      errors.push(I18n.t('submitterNameRequired'));
    }


    // Validate time format and range
    if (data.startTime && !TimeUtils.isValidTime(data.startTime)) {
      errors.push(I18n.t('invalidTimeRange'));
    }
    if (data.endTime && !TimeUtils.isValidTime(data.endTime)) {
      errors.push(I18n.t('invalidTimeRange'));
    }

    // Validate time range
    if (data.startTime && data.endTime && !this.isValidTimeRange(data.startTime, data.endTime)) {
      errors.push(I18n.t('endTimeAfterStart'));
    }

    // Check for conflicts with existing reservations
    if (data.roomId && data.date && data.startTime && data.endTime) {
      const conflict = existingReservations.find(reservation => {
        if (excludeReservationId && reservation.id === excludeReservationId) {
          return false;
        }
        return reservation.roomId === data.roomId &&
          reservation.date === data.date &&
          this.timesOverlap(data.startTime, data.endTime, reservation.startTime, reservation.endTime);
      });

      if (conflict) {
        errors.push(`${I18n.t('timeConflict')}: ${I18n.t('roomAlreadyReserved')} ${TimeUtils.formatTimeForDisplay(conflict.startTime)} ${I18n.t('to')} ${TimeUtils.formatTimeForDisplay(conflict.endTime)}`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
};

