
const form = document.getElementById("goalForm");
const message = document.getElementById("formMessage");
const saveButton = document.getElementById("saveGoalBtn");

async function loadExistingGoal() {
  const { data: sessionData, error: sessionError } =
    await window.supabaseClient.auth.getSession();

  if (sessionError) {
    message.textContent = "Could not verify your account. Please refresh.";
    return;
  }

  if (!sessionData.session) {
    message.textContent = "Please sign in before setting your goals.";
    saveButton.disabled = true;
    return;
  }

  const { data, error } = await window.supabaseClient
    .from("user_goals")
    .select("*")
    .eq("user_id", sessionData.session.user.id)
    .maybeSingle();

  if (error) {
    console.error(error);
    message.textContent = "Could not load your saved goals.";
    return;
  }

  if (data) {
    const goalOption = form.querySelector(
      `input[name="goal"][value="${data.goal}"]`
    );

    if (goalOption) goalOption.checked = true;

    form.elements.current_level.value = data.current_level || "unknown";
    form.elements.target_level.value = data.target_level || "B2";
    form.elements.daily_minutes.value = String(data.daily_minutes || 30);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  saveButton.disabled = true;
  message.textContent = "Saving your goals...";

  try {
    const { data: sessionData, error: sessionError } =
      await window.supabaseClient.auth.getSession();

    if (sessionError) throw sessionError;

    const session = sessionData.session;

    if (!session) {
      throw new Error("Please sign in first.");
    }

    const formData = new FormData(form);

    const goalData = {
      user_id: session.user.id,
      goal: formData.get("goal"),
      current_level: formData.get("current_level"),
      target_level: formData.get("target_level"),
      daily_minutes: Number(formData.get("daily_minutes")),
      updated_at: new Date().toISOString()
    };

    const { error } = await window.supabaseClient
      .from("user_goals")
      .upsert(goalData, { onConflict: "user_id" });

    if (error) throw error;

    message.textContent = "Your goals have been saved!";

    setTimeout(() => {
      window.location.href = "index.html";
    }, 1200);

  } catch (error) {
    console.error("Goal saving error:", error);
    message.textContent = error.message || "Something went wrong.";
    saveButton.disabled = false;
  }
});

loadExistingGoal();
