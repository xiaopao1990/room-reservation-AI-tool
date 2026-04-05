// Time utility functions
const TimeUtils = {
  // Time slots: 9:00 AM to 10:00 PM (13 hours, 30-minute intervals = 26 slots)
  START_HOUR: 9,
  END_HOUR: 22,
  SLOT_DURATION: 30, // minutes

  // Convert time string (HH:MM) to slot index (0-25)
  timeToSlotIndex(time) {
    const [hours, minutes] = time.split(':').map(Number);
    const totalMinutes = hours * 60 + minutes;
    const startMinutes = this.START_HOUR * 60;
    const slotIndex = (totalMinutes - startMinutes) / this.SLOT_DURATION;
    // Allow it to return values up to 26 for boundary calculations (e.g. span)
    return Math.max(0, Math.min(26, Math.floor(slotIndex)));
  },

  // Convert slot index (0-25) to time string (HH:MM)
  slotIndexToTime(slotIndex) {
    const totalMinutes = this.START_HOUR * 60 + (slotIndex * this.SLOT_DURATION);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  },

  // Calculate duration in minutes between two times
  calculateDuration(startTime, endTime) {
    const start = this.timeToMinutes(startTime);
    const end = this.timeToMinutes(endTime);
    return Math.max(0, end - start);
  },

  // Convert time string to minutes since midnight
  timeToMinutes(time) {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  },

  // Convert minutes since midnight to time string
  minutesToTime(minutes) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  },

  // Format 24-hour time to 12-hour AM/PM format
  formatTimeForDisplay(time) {
    const [hours, minutes] = time.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
    return `${displayHours}:${String(minutes).padStart(2, '0')} ${period}`;
  },

  // Get all time slots as an array of strings
  getAllTimeSlots() {
    const slots = [];
    for (let i = 0; i < 26; i++) {
      slots.push(this.slotIndexToTime(i));
    }
    return slots;
  },

  // Get number of slots between two times
  getSlotSpan(startTime, endTime) {
    const startSlot = this.timeToSlotIndex(startTime);
    const endSlot = this.timeToSlotIndex(endTime);
    return Math.max(1, endSlot - startSlot);
  },

  // Validate time is within allowed range and on 30-minute intervals
  isValidTime(time) {
    const [hours, minutes] = time.split(':').map(Number);

    // Check if minutes are 0 or 30
    if (minutes !== 0 && minutes !== 30) {
      return false;
    }

    // Check if within 9:00 AM - 10:00 PM range
    const totalMinutes = hours * 60 + minutes;
    const startMinutes = this.START_HOUR * 60;
    const endMinutes = this.END_HOUR * 60;

    return totalMinutes >= startMinutes && totalMinutes <= endMinutes;
  },

  // Get available time slots (for time picker dropdowns)
  getAvailableTimeSlots() {
    const slots = [];
    for (let hour = this.START_HOUR; hour <= this.END_HOUR; hour++) {
      if (hour < this.END_HOUR) {
        slots.push(`${String(hour).padStart(2, '0')}:00`);
        slots.push(`${String(hour).padStart(2, '0')}:30`);
      } else {
        // Last slot is 10:00 PM only
        slots.push(`${String(hour).padStart(2, '0')}:00`);
      }
    }
    return slots;
  }
};

