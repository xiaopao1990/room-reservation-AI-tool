// Administrator Authentication Logic
(function () {
    'use strict';

    const form = document.getElementById('auth-form');
    const passcodeInput = document.getElementById('passcode-input');
    const errorMessage = document.getElementById('error-message');
    const submitButton = form.querySelector('button[type="submit"]');

    // Auto-focus on input
    passcodeInput.focus();

    // Get redirect path
    const urlParams = new URLSearchParams(window.location.search);
    const redirectPath = urlParams.get('redirect') || 'management.html';

    // Handle form submission
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const passcode = passcodeInput.value.trim();

        if (!passcode) {
            showError('Please enter the admin passcode');
            return;
        }

        // Disable form during verification
        submitButton.disabled = true;
        submitButton.textContent = 'Verifying Admin Access...';
        errorMessage.textContent = '';

        try {
            // 1. Sign in anonymously if not already signed in
            let user = firebase.auth().currentUser;
            if (!user) {
                const credential = await firebase.auth().signInAnonymously();
                user = credential.user;
            }

            // 2. Attempt to register the admin role in Firestore
            await db.collection('userRoles').doc(user.uid).set({
                role: 'admin',
                passcode: passcode, // Passed to rules for verification
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });

            // Store admin authentication in session
            sessionStorage.setItem('adminAuthenticated', 'true');
            sessionStorage.setItem('adminAuthTime', Date.now().toString());

            // Redirect to intended page
            window.location.href = redirectPath;
        } catch (error) {
            console.error('Admin authentication error:', error);
            showError('Invalid admin passcode or insufficient permissions.');
            passcodeInput.value = '';
            passcodeInput.focus();
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = 'Access Admin Console';
        }
    });

    // verifyAdminPasscode is no longer needed as Rules handle validation

    function showError(message) {
        errorMessage.textContent = message;
    }
})();
