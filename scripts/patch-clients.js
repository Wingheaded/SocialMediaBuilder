const admin = require('firebase-admin');
const { getFirestore } = require('firebase-admin/firestore');

// Initialize Firebase Admin
// This will attempt to use GOOGLE_APPLICATION_CREDENTIALS or GCloud ADC
try {
    admin.initializeApp({
        projectId: 'social-tracker-dev'
    });
} catch (e) {
    console.error('Failed to initialize Firebase Admin:', e);
}

const db = getFirestore();

async function patchClient() {
    const clientId = 'demo-client';
    const clientRef = db.collection('clients').doc(clientId);
    const membersRef = clientRef.collection('members');

    console.log(`Fetching members for client ${clientId}...`);
    try {
        const membersSnap = await membersRef.get();

        if (membersSnap.empty) {
            console.log('No members found.');
            return;
        }

        const memberIds = membersSnap.docs.map(doc => doc.id);
        console.log(`Found ${memberIds.length} members:`, memberIds);

        await clientRef.update({
            memberIds: memberIds
        });

        console.log('Successfully updated memberIds');
    } catch (error) {
        console.error('Error updating client:', error);
        if (error.code === 7) { // PERMISSION_DENIED
            console.error('\nPermission Denied. Please run: "gcloud auth application-default login" to set up credentials.');
        } else if (error.message && error.message.includes('Could not load the default credentials')) {
            console.error('\nMissing Credentials. Please run: "gcloud auth application-default login" to set up credentials.');
        }
    }
}

patchClient().catch(console.error);
