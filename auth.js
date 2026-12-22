
(() => {
  const authClient = window.supabaseClient;

  const authForm = document.getElementById("authForm");
  const authTitle = document.getElementById("authTitle");
  const authDescription = document.getElementById("authDescription");
  const authButton = document.getElementById("authButton");
  const authMessage = document.getElementById("authMessage");
  const switchButton = document.getElementById("switchButton");
  const switchDescription = document.getElementById("switchDescription");

  let isSignUp = false;

  function showMessage(message, success = false) {
    authMessage.textContent = message;
    authMessage.style.color = success ? "#31845b" : "#c04b4b";
  }

  function updateMode() {
    if (isSignUp) {
      authTitle.textContent = "Create your account.";
      authDescription.textContent = "Start your English speaking journey.";
      authButton.textContent = "Create Account";
      switchDescription.textContent = "Already have an account?";
      switchButton.textContent = "Log In";
    } else {
      authTitle.textContent = "Welcome back.";
      authDescription.textContent = "Continue your English speaking journey.";
      authButton.textContent = "Log In";
      switchDescription.textContent = "Don't have an account?";
      switchButton.textContent = "Sign Up";
    }

    showMessage("");
  }

  switchButton.addEventListener("click", () => {
    isSignUp = !isSignUp;
    updateMode();
  });

  async function createProfile(user) {
    const { error } = await authClient
      .from("profiles")
      .upsert({ id: user.id }, { onConflict: "id" });

    if (error) throw error;
  }

  authForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!authClient) {
      showMessage("Supabase connection is unavailable.");
      return;
    }

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    authButton.disabled = true;
    authButton.textContent = "Please wait...";
    showMessage("");

    try {
      if (isSignUp) {
        const { data, error } = await authClient.auth.signUp({
          email,
          password
        });

        if (error) throw error;

        if (data.session && data.user) {
          await createProfile(data.user);
          showMessage("Account created successfully!", true);
          window.location.href = "speaking.html";
        } else {
          showMessage(
            "Registration successful! Please check your email to confirm your account.",
            true
          );
        }
      } else {
        const { data, error } = await authClient.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        await createProfile(data.user);
        showMessage("Login successful! Redirecting...", true);
        window.location.href = "speaking.html";
      }
    } catch (error) {
      console.error("Authentication error:", error);
      showMessage(error.message || "Something went wrong.");
    } finally {
      authButton.disabled = false;
      authButton.textContent = isSignUp ? "Create Account" : "Log In";
    }
  });

  async function checkSession() {
    const { data, error } = await authClient.auth.getSession();

    if (error) {
      console.error("Session error:", error);
      return;
    }

    if (data.session) {
      window.location.href = "speaking.html";
    }
  }

  if (!authClient) {
    showMessage("Supabase connection is unavailable.");
  } else {
    checkSession();
  }
})();
