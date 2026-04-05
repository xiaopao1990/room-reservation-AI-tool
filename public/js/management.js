// Management Application Logic
const ManagementApp = {
    state: {
        selectedFloor: null,
        selectedDate: null,
        allRooms: [],
        filteredRooms: [],
        capacityFilter: 0,
        reservations: []
    },

    async init() {
        // 1. Wait for Firebase and Auth SDK to be ready
        const waitForAuth = async () => {
            while (typeof firebase === 'undefined' || typeof firebase.auth !== 'function') {
                console.log('Waiting for Firebase Auth...');
                await new Promise(resolve => setTimeout(resolve, 50));
            }
        };
        await waitForAuth();

        // 2. Wait for Firebase Auth
        await new Promise((resolve) => {
            const unsubscribe = firebase.auth().onAuthStateChanged(async (user) => {
                if (!user && sessionStorage.getItem('adminAuthenticated') === 'true') {
                    try {
                        await firebase.auth().signInAnonymously();
                    } catch (e) {
                        console.error('Anonymous sign-in failed during init:', e);
                    }
                }
                unsubscribe();
                resolve();
            });
        });

        // 2. Check admin authentication
        if (!this.checkAuth()) {
            window.location.href = 'admin-auth.html?redirect=management.html';
            return;
        }

        // Show app content
        const appContainer = document.querySelector('.app-container');
        if (appContainer) {
            appContainer.style.display = 'flex';
        }

        // Initialize language toggle
        this.initializeLanguageToggle();

        // Initialize components
        this.initializeComponents();

        // Load initial floors
        await this.loadFloors();

        // Set default date to today
        this.setDefaultDate();

        console.log('4C Room Reservation Management System initialized');
    },

    initializeLanguageToggle() {
        const langToggle = document.getElementById('lang-toggle');
        const langLabel = document.getElementById('lang-label');

        if (langToggle && langLabel) {
            langToggle.addEventListener('click', () => {
                I18n.toggleLanguage();
                langLabel.textContent = I18n.currentLanguage === 'en' ? '中文' : 'EN';
                this.updateUIForLanguage();
                window.dispatchEvent(new Event('languageChanged'));
            });
        }
    },

    updateUIForLanguage() {
        // Update page title
        document.querySelector('h1').textContent = I18n.t('managementTitle') || '4C Room Reservation - Management';

        // Re-render components to update labels
        if (this.state.selectedDate) {
            this.renderScheduler();
        }

        // Update toolbar labels
        const floorLabel = document.querySelector('label[for="toolbar-floor-select"]');
        const dateLabel = document.querySelector('label[for="toolbar-date-input"]');
        if (floorLabel) floorLabel.textContent = I18n.t('floor') || 'Floor:';
        if (dateLabel) dateLabel.textContent = I18n.t('date') || 'Date:';
    },

    initializeComponents() {
        CapacityFilter.init('capacity-filter-container', (capacity) => {
            this.handleCapacityFilter(capacity);
        });

        SchedulerTable.init(
            'scheduler-table-container',
            this.handleRoomClick.bind(this), // Room click callback for creating reservations
            this.handleReservationClick.bind(this) // Reservation click callback for viewing/editing
        );

        // Initialize ReservationModal for creating new reservations
        ReservationModal.init(
            'reservation-modal',
            'reservation-content',
            this.handleReservationSubmit.bind(this),
            () => { } // onClose callback
        );

        // Initialize ConfirmationModal
        ConfirmationModal.init(
            'confirmation-modal',
            'confirmation-content',
            this.handleReservationConfirm.bind(this),
            () => { } // onCancel callback
        );

        ViewReservationModal.init(
            'view-reservation-modal',
            'view-reservation-content',
            this.handleEditReservation.bind(this),
            this.handleDeleteReservation.bind(this)
        );

        EditReservationModal.init(
            'edit-reservation-modal',
            'edit-reservation-content',
            this.handleUpdateReservation.bind(this)
        );

        this.initializeToolbar();
    },

    initializeToolbar() {
        const floorSelect = document.getElementById('toolbar-floor-select');
        const dateInput = document.getElementById('toolbar-date-input');

        if (floorSelect) {
            floorSelect.addEventListener('change', (e) => {
                const floorId = parseInt(e.target.value);
                if (floorId) {
                    this.handleFloorSelected(floorId);
                }
            });
        }

        if (dateInput) {
            const todayEST = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
            dateInput.min = todayEST;

            dateInput.addEventListener('change', (e) => {
                const date = e.target.value;
                if (date) {
                    this.handleDateSelected(date);
                }
            });
        }
    },

    async loadFloors() {
        try {
            const floors = await FirestoreService.fetchFloors();
            this.populateToolbarFloors(floors);

            // Auto-select first floor
            if (floors.length > 0) {
                this.handleFloorSelected(floors[0].id);
            }
        } catch (error) {
            console.error("Failed to load floors", error);
        }
    },

    populateToolbarFloors(floors) {
        const floorSelect = document.getElementById('toolbar-floor-select');
        if (!floorSelect) return;

        floorSelect.innerHTML = floors.map(floor =>
            `<option value="${floor.id}">${I18n.t(floor.name)}</option>`
        ).join('');
    },

    setDefaultDate() {
        const dateInput = document.getElementById('toolbar-date-input');
        if (dateInput) {
            const todayEST = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
            dateInput.value = todayEST;
            this.handleDateSelected(todayEST);
        }
    },

    async handleFloorSelected(floorId) {
        this.state.selectedFloor = floorId;

        const floors = await FirestoreService.fetchFloors();
        const floor = floors.find(f => f.id == floorId);

        if (floor) {
            this.state.allRooms = floor.rooms || [];
            this.applyCapacityFilter();
        }

        if (this.state.selectedDate) {
            await this.loadReservations();
        }
    },

    async handleDateSelected(date) {
        this.state.selectedDate = date;
        await this.loadReservations();
    },

    async loadReservations() {
        if (!this.state.selectedDate) return;

        try {
            const reservations = await FirestoreService.fetchReservationsByDate(this.state.selectedDate);
            this.state.reservations = reservations;
            this.renderScheduler();
        } catch (error) {
            console.error("Failed to load reservations", error);
        }
    },

    renderScheduler() {
        if (!this.state.selectedDate) return;

        SchedulerTable.render(
            this.state.filteredRooms,
            this.state.reservations,
            this.state.selectedDate
        );
    },

    handleCapacityFilter(capacity) {
        this.state.capacityFilter = capacity;
        this.applyCapacityFilter();
    },

    applyCapacityFilter() {
        if (this.state.capacityFilter > 0) {
            this.state.filteredRooms = this.state.allRooms.filter(
                room => room.capacity >= this.state.capacityFilter
            );
        } else {
            this.state.filteredRooms = [...this.state.allRooms];
        }

        this.renderScheduler();
    },

    async handleRoomClick(roomOrRooms, initialTime = null) {
        if (!this.state.selectedDate) return;

        const rooms = Array.isArray(roomOrRooms) ? roomOrRooms : [roomOrRooms];
        ReservationModal.open(rooms, this.state.selectedDate, this.state.reservations, initialTime);
    },

    async handleReservationSubmit(reservationData) {
        const isBatch = reservationData.roomIds && reservationData.roomIds.length > 1;

        try {
            if (isBatch) {
                const allReservationsOnDate = await FirestoreService.fetchReservationsByDate(reservationData.date);

                for (const roomId of reservationData.roomIds) {
                    const roomData = { ...reservationData, roomId };
                    const validation = Validation.validateReservation(roomData, allReservationsOnDate);
                    if (!validation.isValid) {
                        alert(`Room (ID ${roomId}): ${validation.errors[0]}`);
                        return;
                    }
                }
            } else {
                const existingReservations = await FirestoreService.fetchReservationsByRoomAndDate(
                    reservationData.roomId,
                    reservationData.date
                );

                const validation = Validation.validateReservation(reservationData, existingReservations);
                if (!validation.isValid) {
                    alert(validation.errors.join(', '));
                    return;
                }
            }

            ReservationModal.close();
            const room = this.state.allRooms.find(r => r.id === reservationData.roomId);
            ConfirmationModal.open(reservationData, room);
        } catch (error) {
            console.error('Error validating reservation:', error);
            alert('Error validating reservation. Please try again.');
        }
    },

    async handleReservationConfirm(reservationData) {
        try {
            const isBatch = reservationData.roomIds && reservationData.roomIds.length > 1;

            if (isBatch) {
                await FirestoreService.createBatchReservations(reservationData);
            } else {
                await FirestoreService.createReservation(reservationData);
            }

            ConfirmationModal.close();
            this.showSuccessMessage('Reservation created successfully');
            await this.loadReservations();
        } catch (error) {
            console.error('Error creating reservation:', error);
            alert('Failed to create reservation. Please try again.');
        }
    },

    handleReservationClick(reservation) {
        console.log('handleReservationClick called with:', reservation);
        console.log('All rooms:', this.state.allRooms);
        // Find the room for this reservation
        const room = this.state.allRooms.find(r => r.id === reservation.roomId);
        console.log('Found room:', room);
        if (room) {
            ViewReservationModal.open(reservation, room);
        } else {
            console.error('Room not found for reservation:', reservation.roomId);
        }
    },

    handleEditReservation(reservation, room) {
        EditReservationModal.open(reservation, room, this.state.reservations);
    },

    async handleUpdateReservation(reservationId, updatedData) {
        try {
            await FirestoreService.updateReservation(reservationId, updatedData);
            EditReservationModal.close();
            this.showSuccessMessage('Reservation updated successfully');
            await this.loadReservations();
        } catch (error) {
            console.error('Error updating reservation:', error);
            alert('Failed to update reservation. Please try again.');
        }
    },

    async handleDeleteReservation(reservation) {
        const confirmed = confirm(`Are you sure you want to delete this reservation?\n\nRoom: ${reservation.roomId}\nDate: ${reservation.date}\nTime: ${reservation.startTime} - ${reservation.endTime}`);

        if (!confirmed) return;

        try {
            await FirestoreService.deleteReservation(reservation.id);
            this.showSuccessMessage('Reservation deleted successfully');
            await this.loadReservations();
        } catch (error) {
            console.error('Error deleting reservation:', error);
            alert('Failed to delete reservation. Please try again.');
        }
    },

    showSuccessMessage(message) {
        const successMessage = document.getElementById('success-message');
        if (successMessage) {
            successMessage.textContent = message;
            successMessage.style.display = 'block';

            setTimeout(() => {
                successMessage.style.display = 'none';
            }, 3000);
        }
    },

    checkAuth() {
        const authenticated = sessionStorage.getItem('adminAuthenticated');
        const authTime = sessionStorage.getItem('adminAuthTime');

        if (!authenticated || authenticated !== 'true') return false;

        if (authTime) {
            const now = Date.now();
            const sessionAge = now - parseInt(authTime);
            const maxAge = 24 * 60 * 60 * 1000; // 24 hours
            if (sessionAge > maxAge) {
                sessionStorage.removeItem('adminAuthenticated');
                sessionStorage.removeItem('adminAuthTime');
                return false;
            }
        }
        return true;
    }
};

// Initialize
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        ManagementApp.init();
    });
} else {
    ManagementApp.init();
}
