// Authentication Logic
(function () {
    'use strict';

    const form = document.getElementById('auth-form');
    const passcodeInput = document.getElementById('passcode-input');
    const errorMessage = document.getElementById('error-message');
    const submitButton = form.querySelector('button[type="submit"]');

    // Auto-focus on input
    passcodeInput.focus();

    // Handle form submission
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const passcode = passcodeInput.value.trim();

        if (!passcode) {
            showError('Please enter a passcode');
            return;
        }

        // Disable form during verification
        submitButton.disabled = true;
        submitButton.textContent = 'Verifying...';
        errorMessage.textContent = '';

        try {
            // 1. Sign in anonymously if not already signed in
            let user = firebase.auth().currentUser;
            if (!user) {
                const credential = await firebase.auth().signInAnonymously();
                user = credential.user;
            }

            // 2. Attempt to register the role in Firestore
            // This will only succeed if the passcode matches the rules (which use '4crr')
            // For now, we'll try to set it.
            await db.collection('userRoles').doc(user.uid).set({
                role: 'user',
                passcode: passcode, // Passed to rules for verification
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });

            // If we reach here, the role registration succeeded (passcode was correct)
            // Store authentication in session for frontend persistence
            sessionStorage.setItem('authenticated', 'true');
            sessionStorage.setItem('authTime', Date.now().toString());

            // Redirect to main app
            window.location.href = 'index.html';
        } catch (error) {
            console.error('Authentication error:', error);
            showError('Invalid passcode or system error. Please try again.');
            passcodeInput.value = '';
            passcodeInput.focus();
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = 'Access';
        }
    });

    // We no longer need verifyPasscode since the Security Rules handle it via the 'set' operation

    function showError(message) {
        errorMessage.textContent = message;
    }
})();
