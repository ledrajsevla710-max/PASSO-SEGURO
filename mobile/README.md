# Passo Seguro para Android

O Capacitor inclui a interface web no APK e abre as telas em uma WebView local. Não há instalação pelo navegador. O site continua independente. A versão de testes usa o mesmo projeto Supabase do site. Use somente contas de teste autorizadas e registros fictícios. Operações realizadas no app podem modificar o banco real.

## Compilação

No Linux, instale Node 24, JDK 21, ImageMagick com o comando convert e o SDK Android com plataforma 36 e Build Tools 35 e 36. Defina ANDROID_HOME e JAVA_HOME.

    cd mobile
    npm ci
    npm run apk

O resultado fica em `android/app/build/outputs/apk/debug/app-debug.apk`. Os diretórios android e www são gerados. Para recriar o projeto nativo do zero, mova o diretório android anterior para fora do projeto e repita a compilação. Preserve as alterações de código nativo em configurar.sh. O fluxo Passo Seguro Android no GitHub Actions gera um artefato de teste após alterações nos arquivos do aplicativo.

O APK é assinado com a chave de teste do ambiente de compilação. Compilações de ambientes diferentes podem exigir desinstalação prévia, apagando os dados locais. Não use essa chave para distribuição pública. A versão de produção precisa de chave estável sob controle do responsável pelo app e validação em aparelhos reais.

## Validação no aparelho

- Confirme ícone, abertura e navegação pelo botão Voltar. Teste login e saída. A sessão permanece no armazenamento da sessão. Os links de e-mail de recuperação e confirmação direcionam ao site.
- Confira uma inspeção fictícia, a foto pela câmera e a escolha de uma imagem de teste na galeria. Os registros online exigem internet. Não existe fila de gravação offline.
- No painel do paciente, configure o lembrete diário, autorize as notificações e teste com o app em segundo plano. O lembrete é local e independente das inspeções. Desative-o no painel ou saia pelo comando Sair. Verifique o comportamento com permissão negada.
- Os avisos remotos de profissionais e cuidadores permanecem na web. Esta versão não inclui biometria nem atualizador automático. Verifique os fluxos de download e compartilhamento no aparelho antes da distribuição.
- Teste com Android 7 ou posterior e WebView atualizado. O aplicativo restringe capturas de tela e desativa backup. Não inclua senhas, chaves privadas ou dados de pacientes no repositório.

## Google Play

Para preparar o Android App Bundle, execute `npm run aab` em mobile com as ferramentas descritas acima. Confira o identificador br.app.passoseguro.autocuidado e incremente versionCode a cada envio. O identificador com sufixo .teste pertence somente ao APK de teste.

O comando `bash assinar-upload.sh` pede a chave no computador do responsável. Por padrão usa o arquivo ~/.passo-seguro/upload.p12 e o alias upload. Para uma chave já cadastrada, passe os argumentos AAB, caminho da chave e alias, nessa ordem. Nunca adicione chaves ou senhas ao Git ou ao pacote de distribuição. Configure a assinatura de apps do Google Play pelo Play Console.

A versão de loja não solicita alarmes exatos. O lembrete pode sofrer atrasos. Para validar o pacote use bundletool validate e confira o manifesto final antes de cada envio.
