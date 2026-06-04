const admin = require("firebase-admin");
try {
  admin.initializeApp();
  const bucket = admin.storage().bucket("convomag-ai.firebasestorage.app");
  console.log("Bucket init ok");
} catch(e) {
  console.log("Error:", e);
}
