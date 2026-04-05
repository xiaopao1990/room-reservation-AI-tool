// Firestore Service (Global Scope)
const FirestoreService = {
    // Fetch all floors (and their rooms)
    async fetchFloors() {
        try {
            // Using global 'db' from firebaseConfig.js
            const snapshot = await db.collection('floors').get();
            let floors = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

            // Intelligent Re-seeding: If database is empty OR missing the new "Chapel" (id 3)
            const hasChapel = floors.some(f => f.id == 3 || f.id === '3');

            if (snapshot.empty || !hasChapel) {
                console.log('Database missing proper floor structure (Chapel). Re-seeding from latest data...');
                await this.seedFloors();
                return MOCK_FLOORS.floors;
            }

            return floors.sort((a, b) => a.id - b.id);
        } catch (error) {
            console.error('Error fetching floors:', error);
            throw error;
        }
    },

    // Seed floors data (One-time setup helper)
    async seedFloors() {
        // MOCK_FLOORS is global from mockData.js
        for (const floor of MOCK_FLOORS.floors) {
            await db.collection('floors').doc(floor.id.toString()).set(floor);
        }
    },

    // Fetch reservations for a specific date
    async fetchReservationsByDate(date) {
        try {
            const snapshot = await db.collection('reservations')
                .where('date', '==', date)
                .get();

            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
        } catch (error) {
            console.error('Error fetching reservations:', error);
            return [];
        }
    },

    // Generic fetch for room and date
    async fetchReservationsByRoomAndDate(roomId, date) {
        try {
            const snapshot = await db.collection('reservations')
                .where('date', '==', date)
                .where('roomId', '==', roomId)
                .get();

            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
        } catch (error) {
            console.error('Error fetching room reservations:', error);
            return [];
        }
    },

    // Create a new reservation
    async createReservation(reservationData) {
        try {
            const user = firebase.auth().currentUser;
            const reservation = {
                ...reservationData,
                userId: user ? user.uid : 'anonymous',
                status: 'approved',
                // Store createdAt in EST as requested
                createdAt: new Date().toLocaleString("en-US", { timeZone: "America/New_York" })
            };

            const docRef = await db.collection('reservations').add(reservation);
            return { id: docRef.id, ...reservation };
        } catch (error) {
            console.error('Error creating reservation:', error);
            throw error;
        }
    },

    // Create multiple reservations in a batch
    async createBatchReservations(data) {
        try {
            const user = firebase.auth().currentUser;
            const batch = db.batch();
            const createdReservations = [];
            const timestamp = new Date().toLocaleString("en-US", { timeZone: "America/New_York" });

            const { roomIds, ...commonData } = data;

            roomIds.forEach(roomId => {
                const docRef = db.collection('reservations').doc();
                const reservation = {
                    ...commonData,
                    roomId: roomId,
                    userId: user ? user.uid : 'anonymous',
                    status: 'approved',
                    createdAt: timestamp
                };
                batch.set(docRef, reservation);
                createdReservations.push({ id: docRef.id, ...reservation });
            });

            await batch.commit();
            return createdReservations;
        } catch (error) {
            console.error('Error creating batch reservations:', error);
            throw error;
        }
    },

    // Create recurring reservations (multiple dates, potentially multiple rooms)
    async createRecurringReservations(data) {
        try {
            const user = firebase.auth().currentUser;
            const batch = db.batch();
            const createdReservations = [];
            const timestamp = new Date().toLocaleString("en-US", { timeZone: "America/New_York" });

            const { roomIds, recurring, ...commonData } = data;
            const dates = recurring.dates;
            const finalRoomIds = roomIds || [data.roomId];

            dates.forEach(date => {
                finalRoomIds.forEach(roomId => {
                    const docRef = db.collection('reservations').doc();
                    const reservation = {
                        ...commonData,
                        date: date,
                        roomId: roomId,
                        userId: user ? user.uid : 'anonymous',
                        status: 'approved',
                        createdAt: timestamp,
                        recurringId: data.recurringId || `rec_${Date.now()}` // Mark them as part of the same series
                    };
                    batch.set(docRef, reservation);
                    createdReservations.push({ id: docRef.id, ...reservation });
                });
            });

            await batch.commit();
            return createdReservations;
        } catch (error) {
            console.error('Error creating recurring reservations:', error);
            throw error;
        }
    },


    // Update an existing reservation
    async updateReservation(id, updatedData) {
        try {
            await db.collection('reservations').doc(id).update(updatedData);
            return { id, ...updatedData };
        } catch (error) {
            console.error('Error updating reservation:', error);
            throw error;
        }
    },

    // Delete a reservation
    async deleteReservation(id) {
        try {
            await db.collection('reservations').doc(id).delete();
            return { success: true, id };
        } catch (error) {
            console.error('Error deleting reservation:', error);
            throw error;
        }
    }
};
