import admin from "firebase-admin";

try {
  admin.initializeApp({
      projectId: "convomag-ai"
  });
  const bucket = admin.storage().bucket("convomag-ai.firebasestorage.app");
  console.log("Bucket init ok");
} catch(e) {
  console.log("Error:", e);
}
