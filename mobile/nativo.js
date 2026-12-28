import { App } from "@capacitor/app";
import { LocalNotifications as avisos } from "@capacitor/local-notifications";

const id = 813;
const remover = async () => {
  await avisos.cancel({notifications:[{id}]});
  await avisos.removeDeliveredNotifications({notifications:[{id}]}).catch(()=>{});
};
window.PassoSeguroPush = {remover};
App.addListener("backButton", ({canGoBack}) => {
  if (canGoBack) history.back();
  else App.minimizeApp();
});
const porId = id => document.getElementById(id);
document.querySelectorAll("[data-ps-install],[data-ps-update],#ps-update-banner").forEach(el=>el.remove());
const host = porId("ps-push-controles");
if (host && host.dataset.role !== "paciente") {
  host.textContent = "Os avisos remotos desta versão estão disponíveis pelo site. Consulte as atualizações no painel.";
}
async function configurar() {
  const campo = porId("ps-reminder-time"), botao = porId("ps-reminder-toggle");
  const status = porId("ps-reminder-status");
  if (!campo || !botao || !status) return;
  const bloco = porId("ps-reminder-settings");
  host.parentNode.replaceChildren(bloco);
  porId("ps-reminder-calendar")?.remove();
  bloco.querySelector("p:not([id])")?.remove();
  const nota = document.createElement("p");
  nota.textContent = "Lembrete diário neste aparelho, mesmo após a inspeção. Para alterar o horário, desative e ative novamente. O Android pode atrasar o aviso.";
  bloco.append(nota);
  let ativo = false;
  function mostrar(valor) {
    ativo = valor;
    campo.disabled = valor;
    botao.textContent = valor ? "Desativar lembrete" : "Ativar lembrete diário";
    botao.setAttribute("aria-pressed",String(valor));
  }
  botao.disabled = true;
  try {
    const atual = (await avisos.getPending()).notifications.find(n=>n.id===id);
    if (atual?.extra?.hora) campo.value = atual.extra.hora;
    mostrar(Boolean(atual));
    botao.disabled = false;
  } catch {
    status.textContent = "Não foi possível consultar os lembretes do aparelho.";
  }
  botao.onclick = async () => {
    botao.disabled = true;
    try {
      if (ativo) {
        await remover();
        mostrar(false);
        status.textContent = "Lembrete desativado.";
        return;
      }
      const hora = campo.value;
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) {
        status.textContent = "Escolha um horário válido."; return;
      }
      if ((await avisos.requestPermissions()).display !== "granted") {
        status.textContent = "Autorize as notificações nas configurações do Android."; return;
      }
      const [hour, minute] = hora.split(":").map(Number);
      await avisos.schedule({notifications:[{id,title:"Passo Seguro",body:"Reserve um momento para seu autocuidado.",
        schedule:{on:{hour,minute}},extra:{hora}}]});
      mostrar(true);
      status.textContent = "Lembrete ativado para "+hora+".";
    } catch { status.textContent = "Confira a permissão de notificações e tente novamente."; }
    finally { botao.disabled = false; }
  };
}
configurar();
