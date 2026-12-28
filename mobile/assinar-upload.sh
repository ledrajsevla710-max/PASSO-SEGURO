#!/usr/bin/env bash
# Execute na máquina de quem controla a publicação. As ferramentas do JDK solicitam a senha.
set -euo pipefail
umask 077
bundle="${1:-android/app/build/outputs/bundle/release/app-release.aab}"
chave="${2:-$HOME/.passo-seguro/upload.p12}"
alias_chave="${3:-upload}"
saida="${bundle%.aab}-assinado.aab"
[[ -f "$bundle" && ! -e "$saida" ]] || { echo 'Verifique se existe o AAB original e se a saída está livre.'; exit 1; }
if [[ ! -f "$chave" ]]; then
  echo 'Só crie uma chave nova para o primeiro envio ou uma redefinição aprovada pelo Google.'
  read -r -p 'Digite CRIAR para gerar uma chave nova, ou Enter para cancelar. ' escolha
  [[ "$escolha" == CRIAR ]] || exit 1
  mkdir -p "$(dirname "$chave")"
  keytool -genkeypair -storetype PKCS12 -keystore "$chave" -alias "$alias_chave" -keyalg RSA -keysize 3072 -validity 10000
fi
jarsigner -keystore "$chave" -signedjar "$saida" "$bundle" "$alias_chave"
jarsigner -verify "$saida"
echo "AAB assinado em $saida"
echo "Mantenha cópia segura da chave $chave e guarde a senha separadamente."
