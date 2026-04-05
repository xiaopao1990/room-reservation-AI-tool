// Main Application Logic
const App = {
    state: {
        selectedFloor: 'all',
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

        // 2. Wait for Firebase Auth to initialize and ensure anonymous sign-in
        await new Promise((resolve) => {
            const unsubscribe = firebase.auth().onAuthStateChanged(async (user) => {
                if (!user) {
                    if (sessionStorage.getItem('authenticated') === 'true') {
                        try {
                            await firebase.auth().signInAnonymously();
                        } catch (e) {
                            console.error('Anonymous sign-in failed during init:', e);
                        }
                    }
                }
                unsubscribe();
                resolve();
            });
        });

        // 2. Check authentication/role
        if (!this.checkAuth()) {
            window.location.href = 'auth.html';
            return;
        }

        // Show app content after auth check passes
        const appContainer = document.querySelector('.app-container');
        if (appContainer) {
            appContainer.style.display = 'flex';
        }

        // Initialize language toggle
        this.initializeLanguageToggle();

        // Initialize back button
        this.initializeBackButton();

        // Initialize AI Assistant sidebar
        this.initializeAiAssistant();

        // Initialize components
        this.initializeComponents();

        // Set default date to today (EST)
        const todayEST = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
        this.state.selectedDate = todayEST;

        // Load initial floors and rooms
        await this.loadFloors();

        // Initial room load for "all"
        await this.handleFloorSelected('all', true);

        // Initial reservations load
        const reservations = await FirestoreService.fetchReservationsByDate(todayEST);
        this.state.reservations = reservations;

        // Update UI with current language
        this.updateUIForLanguage();

        // Hide back button as we skip selection levels
        const backButton = document.getElementById('back-button');
        if (backButton) backButton.style.display = 'none';

        // Listen for language changes
        window.addEventListener('languageChanged', () => {
            this.updateUIForLanguage();
        });

        // Set initial date in toolbar
        const dateInput = document.getElementById('toolbar-date-input');
        if (dateInput) {
            dateInput.value = todayEST;
        }

        console.log('4C Room Reservation System initialized with Firestore (Global/Compat Mode)');
    },

    initializeLanguageToggle() {
        const langToggle = document.getElementById('lang-toggle');
        const langLabel = document.getElementById('lang-label');

        if (langToggle && langLabel) {
            // Set initial label
            this.updateLanguageToggleLabel();

            langToggle.addEventListener('click', () => {
                const currentLang = I18n.getLanguage();
                const newLang = currentLang === 'en' ? 'zh' : 'en';
                I18n.setLanguage(newLang);
                this.updateLanguageToggleLabel();
            });
        }
    },

    initializeAiAssistant() {
        const aiToggle = document.getElementById('ai-toggle');
        const aiSidebar = document.getElementById('ai-sidebar');

        if (aiToggle && aiSidebar) {
            // Only show the toggle on desktop (based on width check as backup to CSS)
            if (window.innerWidth > 1024) {
                aiToggle.style.display = 'block';
            }

            window.addEventListener('resize', () => {
                if (window.innerWidth <= 1024) {
                    aiToggle.style.display = 'none';
                    aiSidebar.classList.remove('open');
                } else {
                    aiToggle.style.display = 'block';
                }
            });

            aiToggle.addEventListener('click', () => {
                const isOpen = aiSidebar.classList.toggle('open');
                aiToggle.classList.toggle('active', isOpen);
                
                // Update button text based on state and language
                this.updateAiToggleLabel(isOpen);
            });
            
            // Initial label
            this.updateAiToggleLabel(false);
        }
    },

    updateAiToggleLabel(isOpen) {
        const aiToggle = document.getElementById('ai-toggle');
        if (!aiToggle) return;
        
        const currentLang = I18n.getLanguage();
        if (isOpen) {
            aiToggle.textContent = currentLang === 'en' ? 'Close Chat' : '关闭聊天';
        } else {
            aiToggle.textContent = currentLang === 'en' ? 'AI Assistant' : 'AI 助手';
        }
    },

    initializeBackButton() {
        const backButton = document.getElementById('back-button');
        const backButtonText = document.getElementById('back-button-text');

        if (backButton && backButtonText) {
            backButtonText.textContent = I18n.t('back');

            backButton.addEventListener('click', () => {
                this.handleBack();
            });
        }
    },

    handleBack() {
        const schedulerView = document.getElementById('scheduler-view');
        const dateSelection = document.getElementById('date-selection');
        const floorSelection = document.getElementById('floor-selection');

        if (schedulerView && schedulerView.style.display !== 'none') {
            // Go back to date selection
            schedulerView.style.display = 'none';
            dateSelection.style.display = 'block';
            this.updateBackButtonVisibility();
            this.updateToolbarVisibility();
        } else if (dateSelection && dateSelection.style.display !== 'none') {
            // Go back to floor selection
            dateSelection.style.display = 'none';
            floorSelection.style.display = 'block';
            this.state.selectedDate = null;
            DatePicker.reset();
            this.updateBackButtonVisibility();
            this.updateToolbarVisibility();
        }
    },

    updateBackButtonVisibility() {
        const backButton = document.getElementById('back-button');
        const floorSelection = document.getElementById('floor-selection');

        if (backButton) {
            // Show back button if not on floor selection
            const isOnFloorSelection = floorSelection && floorSelection.style.display !== 'none';
            backButton.style.display = isOnFloorSelection ? 'none' : 'block';
        }
    },

    updateToolbarVisibility() {
        // Toolbar logic: We only show this if we are in Scheduler View.
        // Wait, the toolbar IS INSIDE scheduler view section in HTML.
        // So it naturally hides.
        // But we need to initialize its values.
    },

    updateLanguageToggleLabel() {
        const langLabel = document.getElementById('lang-label');
        if (langLabel) {
            const currentLang = I18n.getLanguage();
            langLabel.textContent = currentLang === 'en' ? I18n.t('chinese') : I18n.t('english');
        }
    },

    updateUIForLanguage() {
        // Update header title
        const appTitle = document.getElementById('app-title');
        if (appTitle) {
            appTitle.textContent = I18n.t('appTitle');
        }

        // Update back button
        const backButtonText = document.getElementById('back-button-text');
        if (backButtonText) {
            backButtonText.textContent = I18n.t('back');
        }

        // Update section titles
        const floorSelectionTitle = document.getElementById('floor-selection-title');
        if (floorSelectionTitle) {
            floorSelectionTitle.textContent = I18n.t('selectFloor'); // Or 'selectBuilding'
        }

        const dateSelectionTitle = document.getElementById('date-selection-title');
        if (dateSelectionTitle) {
            dateSelectionTitle.textContent = I18n.t('selectDate');
        }

        // Update all elements with data-i18n attribute
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            el.textContent = I18n.t(key);
        });

        // Update success message
        const successMessage = document.getElementById('success-message');
        if (successMessage) {
            successMessage.textContent = I18n.t('reservationSubmitted');
        }

        // Update AI Toggle label
        if (this.updateAiToggleLabel) {
            const aiSidebar = document.getElementById('ai-sidebar');
            const isOpen = aiSidebar && aiSidebar.classList.contains('open');
            this.updateAiToggleLabel(isOpen);
        }

        // Update toolbar floor options text
        this.populateToolbarFloors();

        // Re-render components that have dynamic text
        this.reRenderComponents();
    },

    async reRenderComponents() {
        // Just reload floors into selector (re-localized)
        const floors = await FirestoreService.fetchFloors();
        FloorSelector.init('floor-selector-container', floors, (floorId) => {
            this.handleFloorSelected(floorId);
        });

        // Ensure map switching logic runs if we are viewing a floor
        if (this.state.selectedFloor) {
            this.updateSchedulerMap(this.state.selectedFloor);
        }

        // Re-render DatePicker
        DatePicker.init('date-picker-container', (date) => {
            this.handleDateSelected(date);
        });

        // Re-render CapacityFilter
        CapacityFilter.init('capacity-filter-container', (capacity) => {
            this.handleCapacityFilterChange(capacity);
        });

        // Re-render SchedulerTable if date is selected
        if (this.state.selectedDate) {
            this.renderScheduler();
        }
    },

    updateSchedulerMap(floorId) {
        const mapContainer = document.getElementById('scheduler-map-container');
        if (!mapContainer) return;

        // Clear current content
        mapContainer.innerHTML = '';

        const createMapImg = (src) => {
            const img = document.createElement('img');
            img.src = src;
            img.alt = 'Floor Map';
            img.className = 'responsive-map';
            img.style.maxWidth = '60%';
            img.style.height = 'auto';
            return img;
        };

        let maps = [];
        if (floorId === 'all') {
            maps = ['map/church_map_all.png'];
        } else if (floorId == 1) {
            maps = ['map/enducation_floor1.png', 'map/main_floor1.png'];
        } else if (floorId == 2) {
            maps = ['map/church_map_floor_2.png'];
        } else if (floorId == 3) {
            maps = ['map/church_map_chapel.png'];
        }

        if (maps.length > 0) {
            maps.forEach(src => {
                mapContainer.appendChild(createMapImg(src));
            });
            mapContainer.style.display = 'flex';
        } else {
            mapContainer.style.display = 'none';
        }
    },



    initializeComponents() {
        // Initialize Date Picker (Main Flow)
        DatePicker.init('date-picker-container', (date) => {
            this.handleDateSelected(date);
        });

        // Initialize Capacity Filter
        CapacityFilter.init('capacity-filter-container', (capacity) => {
            this.handleCapacityFilterChange(capacity);
        });

        // Initialize Scheduler Table
        SchedulerTable.init('scheduler-table-container', (room, initialTime) => {
            this.handleRoomClick(room, initialTime);
        });

        // Initialize Toolbar Controls
        this.initializeToolbar();

        // Handle window resize
        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => {
                SchedulerTable.handleResize();
            }, 250);
        });

        // Initialize Reservation Modal
        ReservationModal.init(
            'reservation-modal',
            'reservation-modal-content',
            (reservationData) => {
                this.handleReservationSubmit(reservationData);
            },
            () => { /* Close callback */ }
        );

        // Initialize Confirmation Modal
        ConfirmationModal.init(
            'confirmation-modal',
            'confirmation-modal-content',
            (reservationData) => {
                this.handleReservationConfirm(reservationData);
            },
            () => { /* Cancel callback */ }
        );
    },

    initializeToolbar() {
        const floorSelect = document.getElementById('toolbar-floor-select');
        const dateInput = document.getElementById('toolbar-date-input');
        const multiRoomToggle = document.getElementById('multi-room-toggle');

        if (multiRoomToggle) {
            multiRoomToggle.addEventListener('change', (e) => {
                const isMultiRoom = e.target.checked;
                if (SchedulerTable && SchedulerTable.setMultiRoomMode) {
                    SchedulerTable.setMultiRoomMode(isMultiRoom);
                }
            });
        }

        if (floorSelect) {
            floorSelect.addEventListener('change', (e) => {
                const floorId = e.target.value;
                this.handleFloorSelected(floorId, true);
            });
        }

        if (dateInput) {
            // Set min date to today (EST)
            const todayEST = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
            dateInput.min = todayEST;

            dateInput.addEventListener('change', (e) => {
                const date = e.target.value;
                // Reuse DatePicker validation logic
                const isValid = DatePicker.isValidDate(date);

                if (date && isValid) {
                    this.handleDateSelected(date);
                } else if (date) {
                    alert(I18n.t('selectFutureDate'));
                    dateInput.value = this.state.selectedDate || '';
                }
            });
        }
    },

    async loadFloors() {
        try {
            const floors = await FirestoreService.fetchFloors();
            FloorSelector.init('floor-selector-container', floors, (floorId) => {
                this.handleFloorSelected(floorId);
            });

            // Look for duplicates or incorrect names if we just seeded? 
            // We trust FirestoreService checks.
            this.populateToolbarFloors(floors);

        } catch (error) {
            console.error("Failed to load floors", error);
        }
    },

    populateToolbarFloors(floors) {
        // If floors not passed, fetch from memory or re-fetch?
        // Better to fetch from DataManager or service cache if available.
        // For now, assume global MOCK_FLOORS or passing logic. 
        // Let's use FirestoreService.fetchFloors (it caches in promise usually? No).

        const floorSelect = document.getElementById('toolbar-floor-select');
        if (!floorSelect) return;

        // Clear options
        floorSelect.innerHTML = '';

        // We need floor list. If called from init, we have it. If from i18n update, we might need it.
        // Simplest: use DataManager.getFloors() which mimics mock data structure
        // But FirestoreService might have different data.
        // Let's rely on FirestoreService.

        FirestoreService.fetchFloors().then(floorList => {
            // Add "All" option
            const allOption = document.createElement('option');
            allOption.value = 'all';
            allOption.text = I18n.t('all');
            if (this.state.selectedFloor === 'all') allOption.selected = true;
            floorSelect.appendChild(allOption);

            floorList.forEach(floor => {
                const option = document.createElement('option');
                option.value = floor.id;

                // Localize
                let labelText = floor.name;
                if (floor.id === 1 || floor.id === '1') labelText = I18n.t('floor1');
                if (floor.id === 2 || floor.id === '2') labelText = I18n.t('floor2');
                if (floor.id === 3 || floor.id === '3') labelText = I18n.t('chapel');

                option.text = labelText;
                if (this.state.selectedFloor == floor.id) {
                    option.selected = true;
                }
                floorSelect.appendChild(option);
            });
        });
    },

    handleFloorSelected(floorId, isFromToolbar = false) {
        this.state.selectedFloor = floorId;

        // Update toolbar selection if changed from outside
        const floorSelect = document.getElementById('toolbar-floor-select');
        if (floorSelect) floorSelect.value = floorId;

        this.loadRoomsForFloor(floorId, isFromToolbar);
    },

    async loadRoomsForFloor(floorId, isFromToolbar) {
        // Fetch fresh floor data
        const floors = await FirestoreService.fetchFloors();

        let rooms = [];
        if (floorId === 'all') {
            rooms = floors.reduce((acc, f) => acc.concat(f.rooms || []), []);
        } else {
            const floor = floors.find(f => f.id == floorId);
            if (floor && floor.rooms) {
                rooms = floor.rooms;
            }
        }

        if (rooms.length > 0) {
            this.state.allRooms = rooms;
            this.state.filteredRooms = rooms;

            // Update Map
            this.updateSchedulerMap(floorId);

            if (!isFromToolbar) {
                // If not from toolbar, we just ensure scheduler is visible
                document.getElementById('floor-selection').style.display = 'none';
                document.getElementById('date-selection').style.display = 'none';
                document.getElementById('scheduler-view').style.display = 'block';
            } else {
                // Stay in Scheduler View, just update rooms
                this.state.capacityFilter = 0;
                CapacityFilter.reset();
                this.applyRoomFilter();
            }

            // Update back button visibility
            if (document.getElementById('back-button')) {
                document.getElementById('back-button').style.display = 'none';
            }
        }
    },

    async handleDateSelected(date) {
        this.state.selectedDate = date;

        // Update toolbar date
        const dateInput = document.getElementById('toolbar-date-input');
        if (dateInput) dateInput.value = date;

        // Load reservations for this date
        const reservations = await FirestoreService.fetchReservationsByDate(date);
        this.state.reservations = reservations;

        // Show scheduler view (if not already)
        document.getElementById('floor-selection').style.display = 'none';
        document.getElementById('date-selection').style.display = 'none';
        document.getElementById('scheduler-view').style.display = 'block';

        // Render scheduler
        this.renderScheduler();

        // Update back button visibility
        this.updateBackButtonVisibility();
    },

    handleCapacityFilterChange(capacity) {
        this.state.capacityFilter = capacity;
        this.applyRoomFilter();
    },

    applyRoomFilter() {
        if (this.state.capacityFilter === 0) {
            this.state.filteredRooms = [...this.state.allRooms];
        } else {
            this.state.filteredRooms = this.state.allRooms.filter(room =>
                room.capacity >= this.state.capacityFilter
            );
        }

        // Update scheduler if date is selected
        if (this.state.selectedDate) {
            this.renderScheduler();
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

    async handleRoomClick(roomOrRooms, initialTime = null) {
        if (!this.state.selectedDate) return;

        // Determine if single room or multiple
        const rooms = Array.isArray(roomOrRooms) ? roomOrRooms : [roomOrRooms];

        // Fetch reservations for ALL involved rooms?
        // Optimization: Maybe fetch all for the floor already exists in state? 
        // Yes, this.state.reservations has all reservations for the floor/date.
        // So we can pass that list, and filtering happens in Modal or validation.

        // Actually, ReservationModal expects existingReservations directly for validation.
        // We should pass ALL reservations for the date, and let validation filter by room ID.
        // OR fetch specifically for these rooms.

        // Let's use FirestoreService to get relevant ones if needed, or just rely on state.reservations if it's up to date.
        // this.state.reservations is populated by renderScheduler -> fetchReservationsByDate.
        // So it should be accurate.

        console.log('handleRoomClick called with initialTime:', initialTime);
        ReservationModal.open(rooms, this.state.selectedDate, this.state.reservations, initialTime);
    },

    async handleReservationSubmit(reservationData) {
        const isBatch = reservationData.roomIds && reservationData.roomIds.length > 1;

        if (isBatch) {
            // Batch Validation
            // We fetch all reservations for the date
            const allReservationsOnDate = await FirestoreService.fetchReservationsByDate(reservationData.date);

            for (const roomId of reservationData.roomIds) {
                const roomData = { ...reservationData, roomId };
                const validation = Validation.validateReservation(roomData, allReservationsOnDate);
                if (!validation.isValid) {
                    alert(`${I18n.t('room')} (ID ${roomId}): ${validation.errors[0]}`);
                    return;
                }
            }

            ReservationModal.close();
            // Pass minimal room info or let confirmation modal handle it
            // We need to pass something representing the "Room" context
            const firstRoom = this.state.allRooms.find(r => r.id === reservationData.roomId);
            ConfirmationModal.open(reservationData, firstRoom);

        } else {
            // Single Logic
            const existingReservations = await FirestoreService.fetchReservationsByRoomAndDate(
                reservationData.roomId,
                reservationData.date
            );

            const validation = Validation.validateReservation(
                reservationData,
                existingReservations
            );

            if (!validation.isValid) {
                alert(I18n.t('validationError') + ': ' + validation.errors.join(', '));
                return;
            }

            ReservationModal.close();
            const room = this.state.allRooms.find(r => r.id === reservationData.roomId);
            ConfirmationModal.open(reservationData, room);
        }
    },

    async handleReservationConfirm(reservationData) {
        try {
            const isBatch = reservationData.roomIds && reservationData.roomIds.length > 1;
            const isRecurring = reservationData.recurring;

            if (isRecurring) {
                await FirestoreService.createRecurringReservations(reservationData);
            } else if (isBatch) {
                await FirestoreService.createBatchReservations(reservationData);
            } else {
                await FirestoreService.createReservation(reservationData);
            }

            ConfirmationModal.close();
            this.showSuccessMessage();

            if (this.state.selectedDate) {
                const reservations = await FirestoreService.fetchReservationsByDate(this.state.selectedDate);
                this.state.reservations = reservations;
                this.renderScheduler();
            }
        } catch (error) {
            console.error('Error saving reservation:', error);
            alert(I18n.t('saveFailed'));
        }
    },

    checkAuth() {
        const authenticated = sessionStorage.getItem('authenticated');
        const authTime = sessionStorage.getItem('authTime');

        if (!authenticated || authenticated !== 'true') {
            return false;
        }

        // Optional: Check if session is too old (e.g., 24 hours)
        if (authTime) {
            const now = Date.now();
            const sessionAge = now - parseInt(authTime);
            const maxAge = 24 * 60 * 60 * 1000; // 24 hours

            if (sessionAge > maxAge) {
                sessionStorage.removeItem('authenticated');
                sessionStorage.removeItem('authTime');
                return false;
            }
        }

        return true;
    },

    showSuccessMessage() {
        const successMessage = document.getElementById('success-message');
        if (successMessage) {
            successMessage.textContent = I18n.t('reservationSubmitted');
            successMessage.style.display = 'block';

            setTimeout(() => {
                successMessage.style.display = 'none';
            }, 5000);
        }
    }
};

// Initialize
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        App.init();
    });
} else {
    App.init();
}
