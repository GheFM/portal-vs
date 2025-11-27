document.getElementById('formDenuncia').addEventListener('submit', async function(event) {
    event.preventDefault(); // Impede o envio do formulário e a recarga da página

    // Coleta os valores do formulário
    const tipo = document.getElementById('tipo').value;
    const data = document.getElementById('data').value;
    const relato = document.getElementById('relato').value;
    const evidencia = document.getElementById('evidencia').files[0]; // Arquivo da evidência

    // Feedback para o usuário enquanto o envio está em andamento
    const feedback = document.querySelector('.aviso-anonimato');
    feedback.textContent = "Enviando denúncia...";

    let evidenciaUrl = null;

    // Se houver arquivo de evidência, envia para o Firebase Storage
    if (evidencia) {
        const storageRef = firebase.storage().ref(`evidencias/${evidencia.name}`);
        const uploadTask = storageRef.put(evidencia);

        // Espera até o upload ser concluído
        try {
            const snapshot = await uploadTask;
            evidenciaUrl = await snapshot.ref.getDownloadURL();
        } catch (uploadError) {
            console.error('Erro ao fazer upload da evidência:', uploadError);
            feedback.textContent = "Erro ao enviar a evidência. Tente novamente.";
            feedback.style.color = "red";
            return;
        }
    }

    // Chama a função criarDenuncia que já está no Auth.js
    try {
        // Certifique-se de importar a função criarDenuncia do Auth.js
        await criarDenuncia(tipo, data, relato, evidenciaUrl);

        feedback.textContent = "Denúncia enviada com sucesso!";
        feedback.style.color = "green";

        // Limpar o formulário após o envio
        document.getElementById('formDenuncia').reset();
    } catch (error) {
        console.error('Erro ao criar denúncia:', error);
        feedback.textContent = "Erro ao enviar a denúncia. Tente novamente.";
        feedback.style.color = "red";
    }
});