const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

code = code.replace(/await finalDb\.collection\("magazines"\)\.limit\(1\)\.get\(\);/g, 'const q = query(collection(finalDb, "magazines"), firestoreLimit(1));\n    await getDocs(q);');
code = code.replace(/const snapshot = await finalDb\.collection\("magazines"\)\.orderBy\("created_at", "desc"\)\.get\(\);/g, 'const q = query(collection(finalDb, "magazines"), orderBy("created_at", "desc"));\n    const snapshot = await getDocs(q);');
code = code.replace(/const docRef = finalDb\.collection\("magazines"\)\.doc\(id\);/g, 'const docRef = doc(finalDb, "magazines", id);');
code = code.replace(/const chunkSnapshot = await docRef\.collection\("chunks"\)\.orderBy\("chunk_index", "asc"\)\.get\(\);/g, 'const q = query(collection(finalDb, "magazines", id, "chunks"), orderBy("chunk_index", "asc"));\n    const chunkSnapshot = await getDocs(q);');
code = code.replace(/await finalDb\.collection\("magazines"\)\.doc\(id\)\.update\(updateData\);/g, 'await updateDoc(doc(finalDb, "magazines", id), updateData);');
code = code.replace(/const docRef = finalDb\.collection\("magazines"\)\.doc\(id\);/g, 'const docRef = doc(finalDb, "magazines", id);'); // this is done by previous regex, but just in case
code = code.replace(/const chunks = await docRef\.collection\("chunks"\)\.get\(\);/g, 'const chunks = await getDocs(collection(finalDb, "magazines", id, "chunks"));');
code = code.replace(/const batch = finalDb\.batch\(\);/g, 'const batch = writeBatch(finalDb);');
code = code.replace(/let batch = finalDb\.batch\(\);/g, 'let batch = writeBatch(finalDb);');
code = code.replace(/batch = finalDb\.batch\(\);/g, 'batch = writeBatch(finalDb);');
code = code.replace(/const oldChunks = await docRef\.collection\("chunks"\)\.get\(\);/g, 'const oldChunks = await getDocs(collection(finalDb, "magazines", id, "chunks"));');
code = code.replace(/const chunkRef = docRef\.collection\("chunks"\)\.doc\(\);/g, 'const chunkRef = doc(collection(finalDb, "magazines", id, "chunks"));');

code = code.replace(/const magDoc = await finalDb\.collection\("magazines"\)\.doc\(id\)\.get\(\);/g, 'const magDoc = await getDoc(doc(finalDb, "magazines", id));');
code = code.replace(/if \(\!magDoc\.exists\) /g, 'if (!magDoc.exists()) ');

code = code.replace(/const chunks = await finalDb\.collection\("magazines"\)\.doc\(id\)\.collection\("chunks"\)\.orderBy\("chunk_index", "asc"\)\.get\(\);/g, 'const q = query(collection(finalDb, "magazines", id, "chunks"), orderBy("chunk_index", "asc"));\n    const chunks = await getDocs(q);');
code = code.replace(/await finalDb\.collection\("magazines"\)\.doc\(id\)\.update\(\{ cover_url: coverUrl \}\);/g, 'await updateDoc(doc(finalDb, "magazines", id), { cover_url: coverUrl });');
code = code.replace(/const chunkSnapshot = await finalDb\.collection\("magazines"\)\.doc\(id\)\.collection\("chunks"\)\.orderBy\("chunk_index", "asc"\)\.limit\(5\)\.get\(\);/g, 'const q = query(collection(finalDb, "magazines", id, "chunks"), orderBy("chunk_index", "asc"), firestoreLimit(5));\n    const chunkSnapshot = await getDocs(q);');
code = code.replace(/const chunkSnapshot = await finalDb\.collection\("magazines"\)\.doc\(id\)\.collection\("chunks"\)\.orderBy\("chunk_index", "asc"\)\.limit\(8\)\.get\(\);/g, 'const q = query(collection(finalDb, "magazines", id, "chunks"), orderBy("chunk_index", "asc"), firestoreLimit(8));\n    const chunkSnapshot = await getDocs(q);');
code = code.replace(/const magRef = finalDb\.collection\("magazines"\)\.doc\(\);/g, 'const magRef = doc(collection(finalDb, "magazines"));');
code = code.replace(/const chunkRef = magRef\.collection\("chunks"\)\.doc\(\);/g, 'const chunkRef = doc(collection(finalDb, "magazines", magazineId, "chunks"));');
code = code.replace(/await magRef\.set\(/g, 'await setDoc(magRef, ');
// setDoc needs closing parens fix
code = code.replace(/await setDoc\(magRef, \{\n        title/g, 'await setDoc(magRef, {\n        title');

code = code.replace(/const docRef = finalDb\.collection\("magazines"\)\.doc\(\);/g, 'const docRef = doc(collection(finalDb, "magazines"));');
code = code.replace(/await docRef\.set\(/g, 'await setDoc(docRef, ');
code = code.replace(/await docRef\.update\(\{/g, 'await updateDoc(docRef, {');

code = code.replace(/const chunkSnapshot = await finalDb\.collection\("magazines"\)\.doc\(magazineId\)\.collection\("chunks"\)\.get\(\);/g, 'const chunkSnapshot = await getDocs(collection(finalDb, "magazines", magazineId, "chunks"));');

code = code.replace(/const magDoc = await finalDb\.collection\("magazines"\)\.doc\(magazineIdStr\)\.get\(\);/g, 'const magDoc = await getDoc(doc(finalDb, "magazines", magazineIdStr));');
code = code.replace(/const chunksSnapshot = await finalDb\.collection\("magazines"\)\.doc\(magazineIdStr\)\.collection\("chunks"\)\.orderBy\("chunk_index", "asc"\)\.get\(\);/g, 'const q = query(collection(finalDb, "magazines", magazineIdStr, "chunks"), orderBy("chunk_index", "asc"));\n      const chunksSnapshot = await getDocs(q);');

code = code.replace(/const magRef = finalDb\.collection\("magazines"\)\.doc\(magazineId\);/g, 'const magRef = doc(finalDb, "magazines", magazineId);');
code = code.replace(/await magRef\.get\(\);/g, 'await getDoc(magRef);');
code = code.replace(/const chunksSnapshot = await magRef\.collection\("chunks"\)\.orderBy\("chunk_index"\)\.limit\(10\)\.get\(\);/g, 'const q = query(collection(magRef, "chunks"), orderBy("chunk_index"), firestoreLimit(10));\n    const chunksSnapshot = await getDocs(q);');

// fix setDoc correctly that ends with parenthesis
code = code.replace(/\} \)\;/g, '});');

fs.writeFileSync('server.ts', code);
