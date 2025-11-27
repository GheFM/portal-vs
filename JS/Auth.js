// ================================
// 🔥 Firebase Inicialização
// ================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { 
    getAuth, 
    signInWithEmailAndPassword, 
    onAuthStateChanged,
    createUserWithEmailAndPassword,
    signOut 
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";

import { 
    getFirestore, 
    collection,
    doc,
    getDoc,
    getDocs,
    setDoc,
    updateDoc,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// ================================
// 🔧 CONFIG
// ================================
const firebaseConfig = {
  apiKey: "AIzaSyBjpm077oYrBKGQZrAlCMZHHp_wOU7rGiY",
  authDomain: "portalvsprod.firebaseapp.com",
  projectId: "portalvsprod",
  storageBucket: "portalvsprod.firebasestorage.app",
  messagingSenderId: "817838500416",
  appId: "1:817838500416:web:2e4cb2587e4b285ffa8da5",
  measurementId: "G-VD7PC38LG5"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const COLLECTION = "Usuarios";

// ================================
// 👤 LOGIN
// ================================
export async function login(email, password) {
    try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const uid = cred.user.uid;

        const ref = doc(db, COLLECTION, uid);
        const snap = await getDoc(ref);

        if (!snap.exists()) {
            console.warn("⚠ Usuário logou mas NÃO possui documento no Firestore!");
            return {
                id: uid,
                email,
                nome: cred.user.email,
                perfil: "Padrão",
                status: "Ativo"
            };
        }

        const dados = snap.data();
        console.log("🔹 Dados carregados do Firestore:", dados);

        return { id: uid, ...dados };

    } catch (error) {
        console.error("Erro no login:", error);
        return null;
    }
}

// ================================
// 🚪 LOGOUT
// ================================
export async function logout() {
    await signOut(auth);
    window.location.href = "../Login/login.html";
}

// ================================
// ⏳ AGUARDAR USUÁRIO LOGADO
// ================================
export function onAuthReady() {
    return new Promise(resolve => {
        onAuthStateChanged(auth, async (user) => {
            if (!user) {
                resolve(null);
                return;
            }

            console.log("👤 UID logado:", user.uid);

            const ref = doc(db, COLLECTION, user.uid);
            const snap = await getDoc(ref);

            if (!snap.exists()) {
                console.warn("⚠ Firestore: Documento NÃO encontrado para este usuário.");
                resolve({
                    id: user.uid,
                    email: user.email,
                    perfil: "Padrão",
                    status: "Ativo"
                });
            } else {
                console.log("🟢 Firestore retornou:", snap.data());
                resolve({
                    id: user.uid,
                    ...snap.data()
                });
            }
        });
    });
}

// ================================
// 📌 GET TODOS USUÁRIOS
// ================================
export async function getUsuarios() {
    try {
        const col = collection(db, COLLECTION);
        const snap = await getDocs(col);

        const lista = [];
        snap.forEach(docu => lista.push({ id: docu.id, ...docu.data() }));

        return lista;

    } catch (error) {
        console.error("Erro ao listar usuários:", error);
        return [];
    }
}

// ================================
// ➕ ADICIONAR USUÁRIO
// ================================
export async function adicionarUsuario(nome, email, perfil) {
    try {
        const senhaInicial = String(Math.floor(Math.random() * 90000) + 10000);

        const cred = await createUserWithEmailAndPassword(auth, email, senhaInicial);
        const uid = cred.user.uid;

        const dados = {
            id: uid,
            nome,
            email,
            perfil,
            status: "Ativo",
            criadoEm: new Date()
        };

        await setDoc(doc(db, COLLECTION, uid), dados);

        console.log("🟢 Usuário criado:", dados);

        return dados;

    } catch (error) {
        console.error("Erro ao adicionar usuário:", error);
        return null;
    }
}

// ================================
// ✏ ATUALIZAR USUÁRIO
// ================================
export async function atualizarUsuario(id, dados) {
    try {
        const ref = doc(db, COLLECTION, id);
        await updateDoc(ref, dados);
        return true;

    } catch (error) {
        console.error("Erro ao atualizar usuário:", error);
        return false;
    }
}

// ================================
// ❌ EXCLUIR USUÁRIO
// ================================
export async function excluirUsuario(id) {
    try {
        await deleteDoc(doc(db, COLLECTION, id));
        return true;

    } catch (error) {
        console.error("Erro ao excluir usuário:", error);
        return false;
    }
}

// ================================
// 📝 FUNÇÃO PARA CRIAR DENÚNCIA
// ================================
export async function criarDenuncia(tipo, data, relato, evidencia) {
    const usuarioLogado = await onAuthReady();  // Pega o usuário logado

    if (!usuarioLogado) {
        console.error("Erro: Nenhum usuário logado.");
        return;
    }

    try {
        // Dados da denúncia
        const denuncia = {
            tipo: tipo,
            data: data,
            relato: relato,
            evidencia: evidencia || null, // Pode ser null se não houver arquivo
            status: "Pendente", // Inicialmente 'Pendente'
            usuarioId: usuarioLogado.id,  // ID do usuário logado
            dataCriacao: new Date(),
        };

        // Salva a denúncia no Firestore
        await setDoc(doc(db, "denuncias", `${Date.now()}`), denuncia);
        console.log("🟢 Denúncia criada com sucesso!");

    } catch (error) {
        console.error("Erro ao criar denúncia:", error);
    }
}