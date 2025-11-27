import { auth, db, onAuthStateChanged } from "./firebase";
import { doc, getDoc } from "firebase/firestore";

let nomeUsuario = "";
let ultimoLogin = "";

// Função para buscar os dados do usuário
async function getUserData(userId) {
    try {
        const userDocRef = doc(db, "usuarios", userId); // A coleção "usuarios" e o ID do usuário
        const userDocSnap = await getDoc(userDocRef);

        if (userDocSnap.exists()) {
            nomeUsuario = userDocSnap.data().nome;
            ultimoLogin = userDocSnap.data().ultimoLogin;
        } else {
            console.log("Usuário não encontrado!");
        }
    } catch (error) {
        console.error("Erro ao obter dados do usuário: ", error);
    }
}

// Função que carrega as informações do usuário autenticado
function loadUserData() {
    onAuthStateChanged(auth, (user) => {
        if (user) {
            // Usuário autenticado
            getUserData(user.uid).then(() => {
                // Atualiza a interface
                document.getElementById('nome-usuario').innerText = nomeUsuario;
                document.getElementById('ultimo-login').innerText = ultimoLogin;
            });
        } else {
            console.log("Usuário não autenticado");
        }
    });
}

// Chame a função de carregamento de dados quando a página for carregada
window.onload = loadUserData;
