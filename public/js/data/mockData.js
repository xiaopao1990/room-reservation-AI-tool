// Mock data for floors and rooms
const MOCK_FLOORS = {
  floors: [
    {
      id: 1,
      name: "Education Building - Floor 1",
      rooms: [
        { id: "1-004", number: "004", floorId: 1, capacity: 20 },
        { id: "1-006", number: "006", floorId: 1, capacity: 20 },
        { id: "1-011", number: "011", floorId: 1, capacity: 20 },
        { id: "1-012", number: "012", floorId: 1, capacity: 20 },
        { id: "1-013", number: "013", floorId: 1, capacity: 20 },
        { id: "1-027", number: "027", floorId: 1, capacity: 30 },
        { id: "1-028", number: "028", floorId: 1, capacity: 30 },
        { id: "1-029", number: "029", floorId: 1, capacity: 30 },
        { id: "1-031", number: "031", floorId: 1, capacity: 20 },
        { id: "1-032", number: "032", floorId: 1, capacity: 20 },
        { id: "1-033", number: "033", floorId: 1, capacity: 20 },
        { id: "1-034", number: "034", floorId: 1, capacity: 20 },
        { id: "1-104", number: "104", floorId: 1, capacity: 40 },
        { id: "1-105", number: "105", floorId: 1, capacity: 40 },
        { id: "1-106", number: "106", floorId: 1, capacity: 40 },
        { id: "1-108", number: "108", floorId: 1, capacity: 40 },
        { id: "1-115", number: "115", floorId: 1, capacity: 40 },
        { id: "1-117", number: "117", floorId: 1, capacity: 40 },
        { id: "1-120", number: "120", floorId: 1, capacity: 40 }
      ]
    },
    {
      id: 2,
      name: "Education Building - Floor 2",
      rooms: [
        { id: "2-202", number: "202", floorId: 2, capacity: 30 },
        { id: "2-203", number: "203", floorId: 2, capacity: 30 },
        { id: "2-204", number: "204", floorId: 2, capacity: 30 },
        { id: "2-205", number: "205", floorId: 2, capacity: 30 },
        { id: "2-212", number: "212", floorId: 2, capacity: 25 },
        { id: "2-214", number: "214", floorId: 2, capacity: 25 },
        { id: "2-215", number: "215", floorId: 2, capacity: 25 },
        { id: "2-205", number: "216", floorId: 2, capacity: 25 }, // Note: 216 was in list, 205 duplicate? List said 217, 215, 216, 214, 212. I see 216.
        { id: "2-217", number: "217", floorId: 2, capacity: 25 }
      ]
    },
    {
      id: 3,
      name: "Chapel",
      rooms: [
        { id: "3-300", number: "300", floorId: 3, capacity: 50 },
        { id: "3-302", number: "302", floorId: 3, capacity: 50 },
        { id: "3-303", number: "303", floorId: 3, capacity: 50 },
        { id: "3-304", number: "304", floorId: 3, capacity: 50 },
        { id: "3-309", number: "309", floorId: 3, capacity: 80 },
        { id: "3-310", number: "310", floorId: 3, capacity: 80 }
      ]
    }
  ]
};

// Data management functions
const DataManager = {
  // Get all floors and rooms
  getFloors() {
    return MOCK_FLOORS.floors;
  },

  // Get rooms for a specific floor
  getRoomsByFloor(floorId) {
    const floor = MOCK_FLOORS.floors.find(f => f.id === floorId);
    return floor ? floor.rooms : [];
  },

  // Get all reservations from localStorage
  getReservations() {
    try {
      const stored = localStorage.getItem('reservations');
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error reading reservations:', error);
      return [];
    }
  },

  // Get reservations for a specific room and date
  getReservationsByRoomAndDate(roomId, date) {
    const allReservations = this.getReservations();
    return allReservations.filter(r => r.roomId === roomId && r.date === date);
  },

  // Get all reservations for a specific date
  getReservationsByDate(date) {
    const allReservations = this.getReservations();
    return allReservations.filter(r => r.date === date);
  },

  // Add a new reservation
  addReservation(reservation) {
    try {
      const reservations = this.getReservations();
      const newReservation = {
        ...reservation,
        id: `res-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        status: reservation.status || 'approved', // Default to approved if not specified
        createdAt: new Date().toISOString()
      };
      reservations.push(newReservation);
      localStorage.setItem('reservations', JSON.stringify(reservations));
      return newReservation;
    } catch (error) {
      console.error('Error adding reservation:', error);
      throw error;
    }
  },

  // Check for time conflicts
  checkConflict(roomId, date, startTime, endTime, excludeReservationId = null) {
    const reservations = this.getReservationsByRoomAndDate(roomId, date);

    return reservations.some(reservation => {
      // Skip the reservation being checked (for edit scenarios)
      if (excludeReservationId && reservation.id === excludeReservationId) {
        return false;
      }

      const resStart = this.timeToMinutes(reservation.startTime);
      const resEnd = this.timeToMinutes(reservation.endTime);
      const newStart = this.timeToMinutes(startTime);
      const newEnd = this.timeToMinutes(endTime);

      // Check for overlap: new start < existing end AND new end > existing start
      return newStart < resEnd && newEnd > resStart;
    });
  },

  // Helper: Convert time string to minutes since midnight
  timeToMinutes(time) {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  },

  // Initialize with some sample reservations if localStorage is empty
  initSampleData() {
    // Optional: Clear or keep simple.
  }
};
