const voteForm = document.querySelector("#vote-form");
const voteStatus = document.querySelector("#vote-status");
const voteSubmit = document.querySelector("#vote-submit");
const playerName = document.querySelector("#player-name");
const voteWorld = document.querySelector("#vote-world");
const turnstileSlot = document.querySelector("#turnstile-widget");
const voteConfig = window.EXILIO_VOTE_CONFIG;
const unconfiguredSiteKey = "PREENCHER_COM_A_SITE_KEY_PUBLICA";

let turnstileToken = "";
let turnstileWidgetId;

function showVoteMessage(message, isError = false) {
  voteStatus.textContent = message;
  voteStatus.dataset.error = String(isError);
}

function formatNextVoteTime(timestamp) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(timestamp * 1000));
}

async function loadVoteStatus() {
  const response = await fetch(`${voteConfig.apiBaseUrl}/votes/status`);
  if (!response.ok) {
    throw new Error("Não foi possível consultar o limite de votos.");
  }

  const result = await response.json();
  if (result.eligible) {
    showVoteMessage("Seu IP pode votar agora.");
  } else {
    showVoteMessage(`Seu próximo voto estará disponível em ${formatNextVoteTime(result.nextVoteAt)}.`);
  }
}

function loadTurnstile() {
  const script = document.createElement("script");
  script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  script.async = true;
  script.defer = true;
  script.onload = () => {
    turnstileWidgetId = window.turnstile.render(turnstileSlot, {
      sitekey: voteConfig.turnstileSiteKey,
      callback: (token) => {
        turnstileToken = token;
        voteSubmit.disabled = false;
      },
      "expired-callback": () => {
        turnstileToken = "";
        voteSubmit.disabled = true;
      },
      "error-callback": () => {
        turnstileToken = "";
        voteSubmit.disabled = true;
        showVoteMessage("A verificação anti-robô falhou. Atualize a página e tente novamente.", true);
      },
    });
  };
  script.onerror = () => {
    showVoteMessage("Não foi possível carregar a verificação anti-robô.", true);
  };
  document.head.append(script);
}

voteForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!turnstileToken || !voteWorld.reportValidity() || !playerName.reportValidity()) {
    return;
  }

  voteSubmit.disabled = true;
  showVoteMessage("Registrando seu voto...");

  try {
    const response = await fetch(`${voteConfig.apiBaseUrl}/votes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: playerName.value.trim(),
        world: voteWorld.value,
        turnstileToken,
      }),
    });
    const result = await response.json();

    if (response.status === 429) {
      showVoteMessage(`Seu IP já votou. O próximo voto será liberado em ${formatNextVoteTime(result.nextVoteAt)}.`);
      return;
    }

    if (!response.ok) {
      throw new Error(result.error || "Não foi possível registrar o voto.");
    }

    const worldName = voteWorld.selectedOptions[0].textContent;
    showVoteMessage(`Voto de ${result.username} registrado para ${worldName}. Obrigado por apoiar o ExilioMC!`);
    voteForm.reset();
  } catch (error) {
    showVoteMessage(error.message || "Falha de conexão ao registrar o voto.", true);
  } finally {
    turnstileToken = "";
    if (window.turnstile && turnstileWidgetId !== undefined) {
      window.turnstile.reset(turnstileWidgetId);
    }
    voteSubmit.disabled = true;
  }
});

if (voteConfig && voteConfig.turnstileSiteKey !== unconfiguredSiteKey) {
  loadTurnstile();
  loadVoteStatus().catch((error) => showVoteMessage(error.message, true));
} else {
  turnstileSlot.hidden = true;
  showVoteMessage("A votação ainda precisa ser ativada pelo administrador.");
}
