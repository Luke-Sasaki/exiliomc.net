const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".navigation");

if (menuToggle && navigation) {
  menuToggle.addEventListener("click", () => {
    const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isExpanded));
    menuToggle.setAttribute("aria-label", isExpanded ? "Abrir menu" : "Fechar menu");
    navigation.classList.toggle("is-open", !isExpanded);
  });

  navigation.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Abrir menu");
      navigation.classList.remove("is-open");
    }
  });
}

document.querySelectorAll(".copy-button").forEach((copyButton) => {
  copyButton.addEventListener("click", async () => {
    const address = copyButton.closest(".server-address, .join-guide-address")
      ?.querySelector("[data-server-address]");
    const feedback = copyButton.closest(".server-address, .join-guide-address")
      ?.querySelector(".copy-feedback");
    if (!address || !feedback) return;

    try {
      await navigator.clipboard.writeText(address.textContent.trim());
      feedback.textContent = "Endereço copiado!";
      feedback.dataset.error = "false";
    } catch {
      feedback.textContent = "Não foi possível copiar. Selecione o endereço.";
      feedback.dataset.error = "true";
    }
  });
});
