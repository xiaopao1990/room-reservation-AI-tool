const SummaryApp = {
    state: {
        reservations: [],
        floors: [],
        allRooms: [],
        filteredReservations: [],
        sortConfig: { field: 'date', direction: 'asc' }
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
            window.location.href = 'admin-auth.html?redirect=summary.html';
            return;
        }

        // Show app content
        const appContainer = document.querySelector('.app-container');
        if (appContainer) {
            appContainer.style.display = 'flex';
        }

        this.initializeLanguageToggle();
        this.initializeComponents();
        this.setupFilters();
        await this.loadInitialData();
        this.attachEventListeners();
        await this.loadReservations();
    },

    initializeComponents() {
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
    },

    initializeLanguageToggle() {
        const langToggle = document.getElementById('lang-toggle');
        const langLabel = document.getElementById('lang-label');
        if (langToggle && langLabel) {
            langToggle.addEventListener('click', () => {
                I18n.toggleLanguage();
                langLabel.textContent = I18n.currentLanguage === 'en' ? '中文' : 'EN';
                this.updateUIForLanguage();
            });
        }
    },

    updateUIForLanguage() {
        // Update all data-i18n elements
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            el.textContent = I18n.t(key);
        });

        // Re-populate dropdowns that use translated names
        this.populateBuildingFilter();
        this.renderTable();
    },

    setupFilters() {
        const yearSelect = document.getElementById('filter-year');
        const monthSelect = document.getElementById('filter-month');
        const dateSelect = document.getElementById('filter-date');

        const now = new Date();
        const currentYear = now.getFullYear();

        // Year filter: 2025 to year after current
        yearSelect.innerHTML = '';
        for (let y = 2025; y <= currentYear + 1; y++) {
            const opt = document.createElement('option');
            opt.value = y;
            opt.textContent = y;
            if (y === currentYear) opt.selected = true;
            yearSelect.appendChild(opt);
        }

        // Month filter
        const currentMonth = now.getMonth() + 1;
        monthSelect.innerHTML = `<option value="all">${I18n.t('all')}</option>`;
        for (let m = 1; m <= 12; m++) {
            const opt = document.createElement('option');
            opt.value = m;
            opt.textContent = m;
            if (m === currentMonth) opt.selected = true;
            monthSelect.appendChild(opt);
        }

        // Date filter
        this.updateDateOptions();
    },

    updateDateOptions() {
        const year = parseInt(document.getElementById('filter-year').value);
        const monthVal = document.getElementById('filter-month').value;
        const dateSelect = document.getElementById('filter-date');

        if (monthVal === 'all') {
            dateSelect.innerHTML = `<option value="all">${I18n.t('all')}</option>`;
            dateSelect.disabled = true;
            return;
        }

        dateSelect.disabled = false;
        const month = parseInt(monthVal);
        dateSelect.innerHTML = `<option value="all">${I18n.t('all')}</option>`;

        const daysInMonth = new Date(year, month, 0).getDate();
        for (let d = 1; d <= daysInMonth; d++) {
            const opt = document.createElement('option');
            opt.value = d;
            opt.textContent = d;
            dateSelect.appendChild(opt);
        }
    },

    async loadInitialData() {
        try {
            this.state.floors = await FirestoreService.fetchFloors();
            this.state.allRooms = this.state.floors.reduce((acc, floor) => acc.concat(floor.rooms || []), []);
            this.populateBuildingFilter();
            this.populateRoomFilter();
        } catch (error) {
            console.error('Error loading initial data:', error);
        }
    },

    populateBuildingFilter() {
        const buildingSelect = document.getElementById('filter-building');
        buildingSelect.innerHTML = `<option value="all">${I18n.t('all')}</option>`;
        this.state.floors.forEach(floor => {
            const opt = document.createElement('option');
            opt.value = floor.id;
            opt.textContent = I18n.t(floor.name);
            buildingSelect.appendChild(opt);
        });
    },

    populateRoomFilter() {
        const buildingId = document.getElementById('filter-building').value;
        const roomSelect = document.getElementById('filter-room');
        roomSelect.innerHTML = `<option value="all">${I18n.t('all')}</option>`;

        let roomsToFilter = [];
        if (buildingId === 'all') {
            // In 'all' mode, we show all rooms. To make uniqueness clear, we use fullId
            roomsToFilter = this.state.floors.reduce((acc, floor) => {
                const floorRooms = (floor.rooms || []).map(r => ({
                    ...r,
                    fullId: `${floor.id}-${r.number}`
                }));
                return acc.concat(floorRooms);
            }, []);
        } else {
            const floor = this.state.floors.find(f => f.id == buildingId);
            if (floor) {
                roomsToFilter = (floor.rooms || []).map(r => ({
                    ...r,
                    fullId: `${floor.id}-${r.number}`
                }));
            }
        }

        roomsToFilter.forEach(room => {
            const opt = document.createElement('option');
            opt.value = room.fullId;
            opt.textContent = room.number;
            roomSelect.appendChild(opt);
        });
    },

    attachEventListeners() {
        document.getElementById('filter-year').addEventListener('change', () => {
            this.updateDateOptions();
            this.loadReservations();
        });
        document.getElementById('filter-month').addEventListener('change', () => {
            this.updateDateOptions();
            this.loadReservations();
        });
        document.getElementById('filter-date').addEventListener('change', () => this.loadReservations());
        document.getElementById('filter-building').addEventListener('change', () => {
            this.populateRoomFilter();
            this.renderTable();
        });
        document.getElementById('filter-room').addEventListener('change', () => this.renderTable());
        document.getElementById('filter-submitter').addEventListener('input', () => this.renderTable());
        document.getElementById('print-button').addEventListener('click', () => {
            // Small delay helps mobile browsers capture the layout correctly
            setTimeout(() => {
                window.print();
            }, 250);
        });
        document.getElementById('purge-button').addEventListener('click', () => this.openPurgeModal());
        document.getElementById('purge-modal-cancel').addEventListener('click', () => this.closePurgeModal());
        document.getElementById('purge-modal-confirm').addEventListener('click', () => this.executePurge());
        document.getElementById('purge-confirm-input').addEventListener('input', (e) => this.handlePurgeTypedInput(e.target.value));

        // Add sorting listeners to table headers
        document.querySelectorAll('.summary-table th[data-sort]').forEach(th => {
            th.addEventListener('click', () => {
                const field = th.getAttribute('data-sort');
                this.handleSort(field);
            });
        });
    },

    handleSort(field) {
        if (this.state.sortConfig.field === field) {
            // Toggle direction
            this.state.sortConfig.direction = this.state.sortConfig.direction === 'asc' ? 'desc' : 'asc';
        } else {
            // New field, default to asc
            this.state.sortConfig.field = field;
            this.state.sortConfig.direction = 'asc';
        }
        this.renderTable();
    },

    async loadReservations() {
        const year = document.getElementById('filter-year').value;
        const month = document.getElementById('filter-month').value;

        try {
            this.state.reservations = await this.fetchReservations(year, month);
            this.renderTable();
        } catch (error) {
            console.error('Error loading reservations:', error);
        }
    },

    async fetchReservations(year, month) {
        let query = db.collection('reservations');

        if (month === 'all') {
            // Fetch for the whole year
            query = query
                .where('date', '>=', `${year}-01-01`)
                .where('date', '<=', `${year}-12-31`);
        } else {
            const monthStr = month.padStart(2, '0');
            query = query
                .where('date', '>=', `${year}-${monthStr}-01`)
                .where('date', '<=', `${year}-${monthStr}-31`);
        }

        const snapshot = await query.get();
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    },

    renderTable() {
        const tableBody = document.getElementById('summary-table-body');
        const buildingFilter = document.getElementById('filter-building').value;
        const roomFilter = document.getElementById('filter-room').value;
        const dateFilter = document.getElementById('filter-date').value;

        let filtered = this.state.reservations;

        // Filter by Date
        const monthFilter = document.getElementById('filter-month').value;
        if (monthFilter !== 'all' && dateFilter !== 'all') {
            const year = document.getElementById('filter-year').value;
            const month = monthFilter.padStart(2, '0');
            const day = dateFilter.padStart(2, '0');
            const targetDate = `${year}-${month}-${day}`;
            filtered = filtered.filter(r => r.date === targetDate);
        }

        // Filter by Building/Floor
        if (buildingFilter !== 'all') {
            // roomId format is e.g. "2-202". Filter by prefix "2-"
            const prefix = buildingFilter + '-';
            filtered = filtered.filter(r => r.roomId && r.roomId.startsWith(prefix));
        }

        // Filter by Room (fullId like "2-202")
        if (roomFilter !== 'all') {
            filtered = filtered.filter(r => r.roomId === roomFilter);
        }

        // Filter by Submitter Name
        const nameFilter = document.getElementById('filter-submitter').value.toLowerCase().trim();
        if (nameFilter) {
            filtered = filtered.filter(r =>
                (r.submitterName || '').toLowerCase().includes(nameFilter)
            );
        }

        // Handle Sorting
        const { field, direction } = this.state.sortConfig;
        filtered.sort((a, b) => {
            let valA = a[field] || '';
            let valB = b[field] || '';

            // Special handling for createdAt (String or Timestamp)
            if (field === 'createdAt') {
                const getTimestamp = (val) => {
                    if (!val) return 0;
                    if (typeof val === 'string') return new Date(val).getTime();
                    if (val.seconds) return val.seconds * 1000;
                    return 0;
                };
                valA = getTimestamp(valA);
                valB = getTimestamp(valB);
            } else {
                // Generic string comparison
                valA = String(valA).toLowerCase();
                valB = String(valB).toLowerCase();

                // If the values are numbers (like room# strings but mostly digits), try to compare as numbers
                if (!isNaN(valA) && !isNaN(valB)) {
                    valA = parseFloat(valA);
                    valB = parseFloat(valB);
                }
            }

            if (valA < valB) return direction === 'asc' ? -1 : 1;
            if (valA > valB) return direction === 'asc' ? 1 : -1;

            // Secondary sort for consistency (Date -> StartTime) if not already sorting by them
            if (field !== 'date' && a.date !== b.date) return a.date.localeCompare(b.date);
            if (field !== 'startTime' && a.startTime !== b.startTime) return a.startTime.localeCompare(b.startTime);

            return 0;
        });

        // Update UI headers
        document.querySelectorAll('.summary-table th').forEach(th => {
            th.classList.remove('sort-asc', 'sort-desc');
            if (th.getAttribute('data-sort') === field) {
                th.classList.add(direction === 'asc' ? 'sort-asc' : 'sort-desc');
            }
        });

        this.state.filteredReservations = filtered;

        if (filtered.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="8" style="text-align:center;">${I18n.t('noReservations')}</td></tr>`;
            return;
        }

        // Disable purge button if no results
        document.getElementById('purge-button').disabled = filtered.length === 0;

        tableBody.innerHTML = filtered.map(r => `
            <tr>
                <td>${r.roomId}</td>
                <td>${r.date}</td>
                <td>${TimeUtils.formatTimeForDisplay(r.startTime)}</td>
                <td>${TimeUtils.formatTimeForDisplay(r.endTime)}</td>
                <td>${r.submitterName || ''}</td>
                <td>${r.purpose || ''}</td>
                <td>${(() => {
                if (!r.createdAt) return '';
                if (typeof r.createdAt === 'string') return r.createdAt;
                if (r.createdAt.seconds) return new Date(r.createdAt.seconds * 1000).toLocaleString();
                return String(r.createdAt);
            })()}</td>
                <td class="no-print">
                    <button class="button-secondary edit-row-button" data-id="${r.id}" style="padding: 4px 8px; font-size: 12px;">
                        ${I18n.t('edit') || 'Edit'}
                    </button>
                </td>
            </tr>
        `).join('');

        // Attach click events to edit buttons
        tableBody.querySelectorAll('.edit-row-button').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const resId = e.target.getAttribute('data-id');
                const reservation = this.state.reservations.find(res => res.id === resId);
                if (reservation) {
                    this.handleReservationClick(reservation);
                }
            });
        });
    },

    handleReservationClick(reservation) {
        const room = this.state.allRooms.find(r => r.id === reservation.roomId);
        if (room) {
            ViewReservationModal.open(reservation, room);
        } else {
            // If room not found (e.g. building not loaded), create a stub room object
            const roomParts = reservation.roomId.split('-');
            const stubRoom = {
                id: reservation.roomId,
                number: roomParts[1] || reservation.roomId,
                capacity: '?'
            };
            ViewReservationModal.open(reservation, stubRoom);
        }
    },

    handleEditReservation(reservation, room) {
        // Need all reservations for the same room and date for validation
        // But since admins can override or we just want to allow simple edits:
        const roomReservations = this.state.reservations.filter(r =>
            r.roomId === reservation.roomId && r.date === reservation.date
        );
        EditReservationModal.open(reservation, room, roomReservations);
    },

    async handleUpdateReservation(reservationId, updatedData) {
        try {
            await FirestoreService.updateReservation(reservationId, updatedData);
            EditReservationModal.close();
            this.showSuccessMessage('Reservation updated successfully');
            await this.loadReservations(); // Refresh table
        } catch (error) {
            console.error('Error updating reservation:', error);
            alert('Failed to update reservation.');
        }
    },

    async handleDeleteReservation(reservation) {
        const confirmed = confirm(`Are you sure you want to delete this reservation?\n\nRoom: ${reservation.roomId}\nDate: ${reservation.date}\nTime: ${reservation.startTime} - ${reservation.endTime}`);
        if (!confirmed) return;

        try {
            await FirestoreService.deleteReservation(reservation.id);
            ViewReservationModal.close();
            this.showSuccessMessage('Reservation deleted successfully');
            await this.loadReservations(); // Refresh table
        } catch (error) {
            console.error('Error deleting reservation:', error);
            alert('Failed to delete reservation.');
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

    openPurgeModal() {
        if (this.state.filteredReservations.length === 0) return;

        const modal = document.getElementById('purge-modal');
        const listContainer = document.getElementById('purge-list');
        const confirmInput = document.getElementById('purge-confirm-input');
        const confirmBtn = document.getElementById('purge-modal-confirm');

        // Reset state
        confirmInput.value = '';
        confirmBtn.disabled = true;

        // Populate list
        listContainer.innerHTML = this.state.filteredReservations.map(r => `
            <div class="purge-list-item">
                <strong>${r.roomId}</strong> | ${r.date} | ${r.submitterName || 'No Name'}
            </div>
        `).join('');

        modal.style.display = 'flex';
    },

    closePurgeModal() {
        document.getElementById('purge-modal').style.display = 'none';
    },

    handlePurgeTypedInput(text) {
        const confirmBtn = document.getElementById('purge-modal-confirm');
        confirmBtn.disabled = text !== I18n.t('permanentlyDelete');
    },

    async executePurge() {
        const doubleCheck = confirm(I18n.t('confirmPurgeMessage'));
        if (!doubleCheck) return;

        try {
            // Use batch deletion if possible, or sequential
            // Firestore limit is 500 ops per batch
            const batch = db.batch();
            let count = 0;

            for (const res of this.state.filteredReservations) {
                const ref = db.collection('reservations').doc(res.id);
                batch.delete(ref);
                count++;

                if (count >= 450) { // Safety margin
                    await batch.commit();
                    // Reset batch if needed (not actually needed if we await and return, but for large sets)
                }
            }

            if (count > 0) {
                await batch.commit();
            }

            alert(I18n.t('purgeSuccess'));
            this.closePurgeModal();
            await this.loadReservations(); // Refresh table
        } catch (error) {
            console.error('Error purging reservations:', error);
            alert(I18n.t('purgeError'));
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

document.addEventListener('DOMContentLoaded', () => SummaryApp.init());
