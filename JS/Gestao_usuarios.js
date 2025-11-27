// JS/Gestao_usuarios.js
// Página de Gestão de Usuários (somente Super Admin e Admin)

import {
    onAuthReady,
    getUsuarios,
    adicionarUsuario,
    atualizarUsuario,
    logout
} from "./Auth.js"; // <- caminho relativo ao próprio arquivo JS

console.log("[Gestao_usuarios] arquivo carregado");

// Perfis disponíveis no sistema (apenas para referência)
const PERFIS_DISPONIVEIS = [
    "Super Admin",
    "Admin",
    "Supervisor",
    "Analista",
    "Visualizador",
    "Auditor",
    "RH"
];

// Referências de DOM (serão preenchidas no init)
let tabelaBody;
let totalUsuariosEl;
let usuariosAtivosEl;
let usuariosInativosEl;

let formCadastro;
let feedbackCadastro;

let modalEditar;
let formEditar;
let tituloModalEditar;
let feedbackEditar;

let inputEditarNome;
let inputEditarEmail;
let selectEditarPerfil;
let selectEditarStatus;

let btnLogout;
let btnFecharModal;
let btnCancelarEdicao;

let usuarioLogado = null;
let usuarioEmEdicaoId = null;

// ======================================================================
// Renderização da Tabela e Contadores
// ======================================================================

function atualizarResumoUsuarios(usuarios) {
    const total = usuarios.length;
    const ativos = usuarios.filter(u => u.status === "Ativo").length;
    const inativos = total - ativos;

    if (totalUsuariosEl) totalUsuariosEl.textContent = total;
    if (usuariosAtivosEl) usuariosAtivosEl.textContent = ativos;
    if (usuariosInativosEl) usuariosInativosEl.textContent = inativos;
}

/**
 * Renderiza a tabela de usuários.
 * Apenas Super Admin consegue editar Super Admin.
 */
function renderizarTabela(usuarios) {
    if (!tabelaBody) {
        console.warn("[Gestao_usuarios] tabelaBody não encontrado");
        return;
    }

    if (!Array.isArray(usuarios) || usuarios.length === 0) {
        tabelaBody.innerHTML = `<tr><td colspan="6">Nenhum usuário encontrado.</td></tr>`;
        atualizarResumoUsuarios([]);
        return;
    }

    atualizarResumoUsuarios(usuarios);

    let html = "";

    usuarios.forEach(usuario => {
        const isSuperAdmin = usuario.perfil === "Super Admin";
        const euSouSuperAdmin = usuarioLogado && usuarioLogado.perfil === "Super Admin";

        // Só Super Admin pode editar outro Super Admin
        const podeEditar = euSouSuperAdmin || !isSuperAdmin;

        const statusClass = usuario.status === "Ativo" ? "status-ativo" : "status-inativo";

        html += `
            <tr>
                <td>${usuario.id}</td>
                <td>${usuario.nome || ""}</td>
                <td>${usuario.email || ""}</td>
                <td>${usuario.perfil || ""}</td>
                <td><span class="status-tag ${statusClass}">${usuario.status || ""}</span></td>
                <td>
                    <button 
                        class="botao-secundario btn-editar-usuario"
                        data-user-id="${usuario.id}"
                        ${podeEditar ? "" : "disabled"}
                        title="${podeEditar ? "Editar usuário" : "Somente Super Admin pode editar este usuário"}"
                    >
                        Editar
                    </button>
                </td>
            </tr>
        `;
    });

    tabelaBody.innerHTML = html;

    // Conectar eventos de edição
    const botoes = document.querySelectorAll(".btn-editar-usuario");
    console.log("[Gestao_usuarios] botões de edição encontrados:", botoes.length);

    botoes.forEach(btn => {
        if (!btn.disabled) {
            btn.addEventListener("click", () => {
                const id = btn.getAttribute("data-user-id");
                console.log("[Gestao_usuarios] clique em Editar, id =", id);
                const usuario = usuarios.find(u => u.id === id);
                if (usuario) {
                    abrirModalEditar(usuario);
                } else {
                    console.warn("[Gestao_usuarios] usuário não encontrado na lista em memória");
                }
            });
        }
    });
}

// ======================================================================
// Carregar usuários do Firestore
// ======================================================================

async function carregarUsuarios() {
    if (tabelaBody) {
        tabelaBody.innerHTML = `<tr><td colspan="6">Carregando usuários...</td></tr>`;
    }

    try {
        const usuarios = await getUsuarios();
        console.log("[Gestao_usuarios] usuários carregados:", usuarios);
        renderizarTabela(usuarios);
    } catch (e) {
        console.error("Erro ao carregar usuários:", e);
        if (tabelaBody) {
            tabelaBody.innerHTML = `<tr><td colspan="6" class="text-red-500">Erro ao carregar usuários.</td></tr>`;
        }
    }
}

// Função para gerar senha segura com pelo menos 7 caracteres
function gerarSenha() {
    const caracteres = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let senha = "";

    // Gera uma senha de 7 caracteres
    for (let i = 0; i < 7; i++) {
        const indice = Math.floor(Math.random() * caracteres.length);
        senha += caracteres[indice];
    }

    // Exibe a senha gerada no console
    console.log("Senha gerada:", senha);
    return senha;
}

// ======================================================================
// Cadastro de novo usuário
// ======================================================================

async function handleCadastroUsuario(event) {
    event.preventDefault();
    if (!formCadastro) return;

    const nome = document.getElementById("nome").value.trim();
    const email = document.getElementById("email").value.trim();
    const perfil = document.getElementById("perfil").value;

    if (!nome || !email || !perfil) {
        if (feedbackCadastro) {
            feedbackCadastro.textContent = "Preencha todos os campos.";
            feedbackCadastro.style.color = "red";
        }
        return;
    }

    // Gerar a senha com 7 caracteres
    const senha = gerarSenha();  // Senha gerada

    if (feedbackCadastro) {
        feedbackCadastro.textContent = "Cadastrando usuário...";
        feedbackCadastro.style.color = "orange";
    }

    try {
        // Tente cadastrar o usuário com o email e senha gerada
        const novoUsuario = await adicionarUsuario(nome, email, senha, perfil);

        if (novoUsuario) {
            if (feedbackCadastro) {
                feedbackCadastro.textContent = `Usuário "${nome}" cadastrado com sucesso! ID: ${novoUsuario.id}`;
                feedbackCadastro.style.color = "green";
            }
            formCadastro.reset();
            carregarUsuarios();
        } else {
            if (feedbackCadastro) {
                feedbackCadastro.textContent = "Falha ao cadastrar. O e-mail pode já estar em uso ou ocorreu um erro.";
                feedbackCadastro.style.color = "red";
            }
        }
    } catch (e) {
        console.error("Erro ao cadastrar usuário:", e);
        if (feedbackCadastro) {
            feedbackCadastro.textContent = "Erro inesperado ao cadastrar usuário.";
            feedbackCadastro.style.color = "red";
        }
    }
}

// ======================================================================
// Modal de Edição
// ======================================================================

// Quando abrir o modal, adicione a classe "aberto" para garantir que o modal apareça
function abrirModalEditar(usuario) {
    console.log("[Gestao_usuarios] abrirModalEditar para:", usuario);
    if (!modalEditar) {
        console.warn("[Gestao_usuarios] modalEditar não encontrado");
        return;
    }

    usuarioEmEdicaoId = usuario.id;

    if (tituloModalEditar) {
        tituloModalEditar.textContent = `Editar Usuário: ${usuario.nome || ""}`;
    }

    inputEditarNome.value = usuario.nome || "";
    inputEditarEmail.value = usuario.email || "";
    selectEditarPerfil.value = usuario.perfil || "Visualizador";
    selectEditarStatus.value = usuario.status || "Ativo";

    // Regras especiais para Super Admin
    const isSuperAdminTarget = usuario.perfil === "Super Admin";
    const euSouSuperAdmin = usuarioLogado && usuarioLogado.perfil === "Super Admin";

    // Se for Super Admin e eu não for Super Admin, travar edição (teoricamente já não chega aqui)
    if (isSuperAdminTarget && !euSouSuperAdmin) {
        selectEditarPerfil.disabled = true;
        inputEditarEmail.disabled = true;
        inputEditarNome.disabled = true;
        selectEditarStatus.disabled = true;
    } else {
        selectEditarPerfil.disabled = false;
        inputEditarEmail.disabled = false;
        inputEditarNome.disabled = false;
        selectEditarStatus.disabled = false;
    }

    feedbackEditar.textContent = "";

    // Adiciona a classe "aberto" para garantir que o modal seja visível
    modalEditar.classList.add('aberto'); 
}

// Fechar o modal
function fecharModalEditar() {
    if (!modalEditar) return;

    // Remove a classe "aberto" para esconder o modal
    modalEditar.classList.remove('aberto');
    usuarioEmEdicaoId = null;
    feedbackEditar.textContent = "";
}

// ======================================================================
// Salvar edição
// ======================================================================

async function handleSalvarEdicao(event) {
    event.preventDefault();
    if (!usuarioEmEdicaoId) return;

    const nome = inputEditarNome.value.trim();
    const email = inputEditarEmail.value.trim();
    const perfil = selectEditarPerfil.value;
    const status = selectEditarStatus.value;

    if (!nome || !email || !perfil || !status) {
        feedbackEditar.textContent = "Preencha todos os campos.";
        feedbackEditar.style.color = "red";
        return;
    }

    feedbackEditar.textContent = "Salvando alterações...";
    feedbackEditar.style.color = "orange";

    const dados = { nome, email, perfil, status };

    try {
        const ok = await atualizarUsuario(usuarioEmEdicaoId, dados);
        if (ok) {
            feedbackEditar.textContent = "Usuário atualizado com sucesso!";
            feedbackEditar.style.color = "green";
            await carregarUsuarios();
            setTimeout(() => fecharModalEditar(), 800);
        } else {
            feedbackEditar.textContent = "Erro ao atualizar usuário. Verifique o console.";
            feedbackEditar.style.color = "red";
        }
    } catch (e) {
        console.error("Erro ao atualizar usuário:", e);
        feedbackEditar.textContent = "Erro inesperado ao atualizar.";
        feedbackEditar.style.color = "red";
    }
}

// ======================================================================
// Inicialização
// ======================================================================

async function initGestaoUsuarios() {
    console.log("[Gestao_usuarios] initGestaoUsuarios chamado");

    // Pegar referências de DOM AGORA (página já carregada)
    tabelaBody = document.getElementById("lista-usuarios-body");
    totalUsuariosEl = document.getElementById("total-usuarios");
    usuariosAtivosEl = document.getElementById("usuarios-ativos");
    usuariosInativosEl = document.getElementById("usuarios-inativos");

    formCadastro = document.getElementById("form-cadastro-usuario");
    feedbackCadastro = document.getElementById("feedback-mensagem");

    modalEditar = document.getElementById("modal-editar");
    formEditar = document.getElementById("form-editar-usuario");
    tituloModalEditar = document.getElementById("modal-editar-titulo");
    feedbackEditar = document.getElementById("editar-feedback");

    inputEditarNome = document.getElementById("editar-nome");
    inputEditarEmail = document.getElementById("editar-email");
    selectEditarPerfil = document.getElementById("editar-perfil");
    selectEditarStatus = document.getElementById("editar-status");

    btnLogout = document.getElementById("btn-logout");
    btnFecharModal = document.getElementById("btn-fechar-modal");
    btnCancelarEdicao = document.getElementById("btn-cancelar-edicao");

    console.log("[Gestao_usuarios] elementos DOM:",
        { tabelaBody, modalEditar, formCadastro, formEditar });

    // Ícones
    if (window.lucide) {
        window.lucide.createIcons();
    }

    // Verifica usuário logado
    usuarioLogado = await onAuthReady();
    console.log("[Gestao_usuarios] usuarioLogado =", usuarioLogado);

    if (!usuarioLogado) {
        alert("Você precisa estar logado para acessar esta página.");
        window.location.href = "../Login/login.html";
        return;
    }

    // Somente Super Admin e Admin podem acessar Gestão de Usuários
    if (usuarioLogado.perfil !== "Super Admin" && usuarioLogado.perfil !== "Admin") {
        alert("Acesso negado. Esta área é restrita a administradores.");
        window.location.href = "../Dashboard/index.html";
        return;
    }

    // Botão de logout
    if (btnLogout) {
        btnLogout.addEventListener("click", (e) => {
            e.preventDefault();
            logout();
        });
    }

    // Cadastro de novo usuário
    if (formCadastro) {
        formCadastro.addEventListener("submit", handleCadastroUsuario);
    }

    // Modal - fechar / cancelar
    if (btnFecharModal) {
        btnFecharModal.addEventListener("click", fecharModalEditar);
    }
    if (btnCancelarEdicao) {
        btnCancelarEdicao.addEventListener("click", fecharModalEditar);
    }

    if (formEditar) {
        formEditar.addEventListener("submit", handleSalvarEdicao);
    }

    // Carrega usuários
    await carregarUsuarios();
}

// Chama init assim que o script for carregado
initGestaoUsuarios().catch(err => {
    console.error("[Gestao_usuarios] erro ao inicializar:", err);
});
