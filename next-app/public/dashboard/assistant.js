(() => {
  const consentKey = "daylight-ai-consent-v2";
  const dialog = document.querySelector("#assistantDialog");
  const consent = document.querySelector("#assistantConsent");
  const chat = document.querySelector("#assistantChat");
  const check = document.querySelector("#aiConsentCheck");
  const enable = document.querySelector("#enableAiBtn");
  const disable = document.querySelector("#disableAiBtn");
  const messagesEl = document.querySelector("#chatMessages");
  const form = document.querySelector("#assistantForm");
  const input = document.querySelector("#assistantInput");
  const status = document.querySelector("#chatStatus");
  const history = [];
  let busy = false;

  const allowed = () => localStorage.getItem(consentKey) === "yes";

  function view() {
    consent.hidden = allowed();
    chat.hidden = !allowed();
    disable.hidden = !allowed();
  }

  function bubble(role, text) {
    const element = document.createElement("div");
    element.className = `chat-bubble ${role}`;
    element.textContent = text;
    messagesEl.append(element);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return element;
  }

  function addSpeakButton(text) {
    if (!("speechSynthesis" in window)) return;
    const speak = document.createElement("button");
    speak.type = "button";
    speak.className = "text-button speak-reply";
    speak.textContent = "Speak reply";
    speak.onclick = () => {
      speechSynthesis.cancel();
      speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    };
    messagesEl.append(speak);
  }

  function bindPromptButtons() {
    document.querySelectorAll("[data-prompt]").forEach((button) => {
      button.onclick = () => void send(button.dataset.prompt || "");
    });
  }

  async function send(text) {
    const clean = text.trim();
    if (!clean || busy) return;
    if (!allowed()) {
      status.textContent = "Enable AI chat first to send a message.";
      view();
      return;
    }

    input.value = "";
    input.style.height = "auto";
    if (messagesEl.querySelector(".assistant-welcome")) messagesEl.replaceChildren();
    bubble("user", clean);
    history.push({ role: "user", content: clean });
    busy = true;
    form.querySelector(".chat-send").disabled = true;
    status.textContent = "Daylight is thinking…";

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consent: true, messages: history.slice(-8) }),
        cache: "no-store"
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Daylight could not reply. Please try again.");
      const reply = String(data.reply || "").trim();
      if (!reply) throw new Error("Daylight didn't receive a reply. Please try again.");
      history.push({ role: "assistant", content: reply });
      bubble("assistant", reply);
      addSpeakButton(reply);
      status.textContent = "";
    } catch (error) {
      const message = error instanceof Error ? error.message : "Connection problem. Please try again.";
      bubble("assistant", message);
      status.textContent = "Your message is still here. You can try sending it again.";
      history.pop();
    } finally {
      busy = false;
      form.querySelector(".chat-send").disabled = false;
      input.focus();
    }
  }

  document.querySelector("#openAssistantBtn").onclick = () => {
    view();
    dialog.showModal();
  };
  document.querySelector("#closeAssistantBtn").onclick = () => dialog.close();
  check.onchange = () => { enable.disabled = !check.checked; };
  enable.onclick = () => {
    if (!check.checked) return;
    localStorage.setItem(consentKey, "yes");
    status.textContent = "";
    view();
    input.focus();
  };
  disable.onclick = () => {
    localStorage.removeItem(consentKey);
    history.length = 0;
    messagesEl.innerHTML = "<div class='assistant-welcome'><span class='welcome-sun'><svg class='icon' viewBox='0 0 24 24' aria-hidden='true'><path d='m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7z'/><path d='m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z'/></svg></span><h3>What would help right now?</h3><p>I can help you plan, reflect, study, or shape an idea.</p><div class='starter-prompts'><button type='button' data-prompt='Help me make a calm, realistic plan for today.'>Plan my day</button><button type='button' data-prompt='Teach me one MBA concept in simple terms, then quiz me.'>Study MBA</button><button type='button' data-prompt='Help me reflect on today. Ask one question at a time.'>Reflect with me</button></div></div>";
    status.textContent = "AI chat disabled on this device.";
    bindPromptButtons();
    view();
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    void send(input.value);
  };
  input.onkeydown = (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      void send(input.value);
    }
  };
  input.oninput = () => {
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
  };

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const mic = document.querySelector("#assistantMicBtn");
  if (!SpeechRecognition) {
    mic.disabled = true;
    mic.title = "Dictation is not available in this browser";
  } else {
    mic.onclick = () => {
      const recognition = new SpeechRecognition();
      recognition.lang = navigator.language || "en-IN";
      recognition.interimResults = false;
      recognition.onresult = (event) => {
        input.value = `${input.value} ${event.results[0][0].transcript}`.trim();
        input.dispatchEvent(new Event("input"));
        input.focus();
      };
      recognition.onerror = () => { status.textContent = "Dictation stopped. You can type your message."; };
      recognition.onstart = () => { status.textContent = "Listening…"; };
      recognition.onend = () => { if (status.textContent === "Listening…") status.textContent = ""; };
      try {
        recognition.start();
      } catch {
        status.textContent = "Could not start the microphone. Try typing.";
      }
    };
  }

  bindPromptButtons();
  view();
})();
