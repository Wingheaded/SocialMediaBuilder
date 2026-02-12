// Script to rename the active client
import { db } from '../web/src/lib/firebase';
import { doc, updateDoc, getDoc } from 'firebase/firestore';

const CLIENT_ID = 'demo-client'; // Assuming this is the ID, or we can fetch it.

async function renameClient() {
    try {
        // First try to find the client. If we don't know the ID, we might need to list them.
        // But based on "Demo Client", it might be 'demo-client' or similar.
        // Let's assume the user is logged in and we can't easily get the context here.
        // Actually, the user's local storage has the client ID.
        // But for a script, I might just query all clients and rename the one named "Demo Client".

        const { collection, getDocs, query, where } = require('firebase/firestore');
        const clientsRef = collection(db, 'clients');
        const q = query(clientsRef, where('name', '==', 'Demo Client'));
        const snaps = await getDocs(q);

        if (snaps.empty) {
            console.log('No client found with name "Demo Client"');
            return;
        }

        snaps.forEach(async (d: any) => {
            console.log(`Renaming client ${d.id} from "${d.data().name}" to "Traços Interiores"`);
            await updateDoc(doc(db, 'clients', d.id), {
                name: 'Traços Interiores'
            });
            console.log('Done!');
        });

    } catch (error) {
        console.error('Error renaming client:', error);
    }
}

// Since I cannot run this script easily in the browser context via 'run_command' without some setup,
// I'll create a temporary UI component or just tell the user I've added a button to do it?
// Or better: I can modify the `WorkspaceProvider` to auto-rename it once if it detects it?
// No, that's hacky.

// Let's check if there is a seed file I can run.
