import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { signInAnonymously } from "firebase/auth";
import { auth, storage } from "../Firebase";

async function ensureSignedIn() {
  if (auth.currentUser) return auth.currentUser;
  try {
    const credential = await signInAnonymously(auth);
    return credential.user;
  } catch (err) {
    console.warn("Firebase anonymous auth skipped/failed:", err?.message || err);
    // Do not block upload immediately: if Storage rules allow write without auth, it will succeed
    return null;
  }
}

export async function uploadFileToFirebase(file, path) {
  try {
    await ensureSignedIn();
    const storageRef = ref(storage, path);
    await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(storageRef);
    return downloadURL;
  } catch (err) {
    console.error("Firebase upload error:", err);
    const msg = String(err?.message || "");
    if (
      msg.includes("unauthorized") ||
      msg.includes("permission-denied") ||
      msg.includes("unauthenticated")
    ) {
      throw new Error(
        "Firebase Storage permission denied. In Firebase Console, enable Anonymous Sign-in (under Authentication -> Sign-in method) and verify Storage rules."
      );
    }
    throw new Error(err?.message || "Failed to upload to Firebase");
  }
}
