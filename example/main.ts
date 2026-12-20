// Import site styles and libraries
import "../src/styles/bootstrap.scss";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import { initializeThemePicker } from "../theme.ts";

initializeThemePicker();

// Import SDK from the built library
import type { LMSIdentityInput, StatesResponse } from "../src/index.js";
import * as PumpRoomSdk from "../src/index.js";

const apiKey = import.meta.env.VITE_PUMPROOM_API_KEY;
const realm = import.meta.env.VITE_PUMPROOM_REALM;

const identity: LMSIdentityInput = {
  provider: "lms",
  id: "demo_user@inzhenerka.tech",
};

PumpRoomSdk.init({
  apiKey,
  realm,
  cacheUser: true,
});

PumpRoomSdk.setOnInitCallback((data) => {
  console.log("[CB] Instance initialized:", data);
  console.log("[CB] All instances", PumpRoomSdk.getTaskInstances());
});

PumpRoomSdk.setOnTaskLoadedCallback((data) => {
  console.log("[CB] Task loaded:", data);
});

PumpRoomSdk.setOnTaskSubmittedCallback((data) => {
  console.log("[CB] Task submitted:", data);
});

PumpRoomSdk.setOnResultReadyCallback((data) => {
  console.log("[CB] Result ready:", data);
});

// States module testing UI functionality
document.addEventListener("DOMContentLoaded", () => {
  void initializeExample().catch((error: unknown) =>
    console.error("Example initialization failed", error),
  );
});

function getControls() {
  const checkbox1 = document.querySelector<HTMLInputElement>("#checkbox1");
  const checkbox2 = document.querySelector<HTMLInputElement>("#checkbox2");
  const textInput = document.querySelector<HTMLInputElement>("#textInput");
  const sendBtn = document.querySelector<HTMLButtonElement>("#sendBtn");
  const clearStatesBtn = document.querySelector<HTMLButtonElement>("#clearStatesBtn");
  if (!checkbox1 || !checkbox2 || !textInput || !sendBtn || !clearStatesBtn) {
    throw new Error("Missing state controls");
  }
  return { checkbox1, checkbox2, textInput, sendBtn, clearStatesBtn };
}

async function storeState(name: string, value: boolean | string) {
  try {
    await PumpRoomSdk.storeStates([{ name, value }]);
    console.log(`Stored state: ${name} = ${value}`);
  } catch (error) {
    console.error("Error storing state", error);
  }
}

async function initializeExample() {
  await PumpRoomSdk.authenticate({ identity });
  await loadStates();
  const { checkbox1, checkbox2, textInput, sendBtn, clearStatesBtn } = getControls();
  checkbox1.addEventListener("change", () => {
    void storeState("checkbox1State", checkbox1.checked);
  });
  checkbox2.addEventListener("change", () => {
    void storeState("checkbox2State", checkbox2.checked);
  });
  sendBtn.addEventListener("click", () => {
    const textValue = textInput.value.trim();
    if (textValue) void storeState("textInputState", textValue);
  });

  // Дополнительно: обработка нажатия Enter в текстовом поле
  textInput.addEventListener("keypress", (event) => {
    if (event.key === "Enter") {
      sendBtn.click();
    }
  });

  // Add event listener for clear button
  clearStatesBtn.addEventListener("click", () => {
    void clearStates();
  });
  async function clearStates() {
    try {
      await PumpRoomSdk.clearStates(["checkbox1State", "checkbox2State", "textInputState"]);
      console.log("Cleared all states");

      // Reset checkboxes and text input
      checkbox1.checked = false;
      checkbox2.checked = false;
      textInput.value = "";
    } catch (error) {
      console.error(
        `Error clearing states: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}

// Helper function to load states
async function loadStates() {
  try {
    // Use the callback parameter to update UI immediately with cached states
    // and then again with states fetched from the server
    const result = await PumpRoomSdk.fetchStates(
      ["checkbox1State", "checkbox2State", "textInputState"],
      (states) => {
        console.log("Received states via callback:", states);
        updateUIFromStates(states);
      },
    );
    console.log("Fetched states (final result):", result);
  } catch (error) {
    console.error(
      `Error fetching states: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

// Function to update UI from states
function updateUIFromStates(states: StatesResponse) {
  // Get UI elements
  console.log("Updating UI from states...");
  const { checkbox1, checkbox2, textInput } = getControls();

  // Find states by name
  const checkbox1State = states.states.find((state) => state.name === "checkbox1State");
  const checkbox2State = states.states.find((state) => state.name === "checkbox2State");
  const textInputState = states.states.find((state) => state.name === "textInputState");

  if (checkbox1State !== undefined) {
    checkbox1.checked = !!checkbox1State.value;
    console.log("Updated checkbox1 to:", checkbox1.checked);
  }

  if (checkbox2State !== undefined) {
    checkbox2.checked = !!checkbox2State.value;
    console.log("Updated checkbox2 to:", checkbox2.checked);
  }

  // НЕ обновляем текстовое поле из состояния - оставляем его пустым после отправки
  // Это позволяет пользователю вводить новый текст, а предыдущий остается сохраненным в состоянии
  if (textInputState !== undefined && textInputState.value !== null) {
    // Обновляем только если поле пустое (например, при первичной загрузке)
    if (textInput.value === "") {
      textInput.value = String(textInputState.value);
      console.log("Updated textInput to:", textInput.value);
    }
  }
}
