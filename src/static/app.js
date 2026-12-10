document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const signupContainer = document.getElementById("signup-container");
  const messageDiv = document.getElementById("message");
  const teacherLoginButton = document.getElementById("teacher-login-button");
  const teacherLoginLabel = document.getElementById("teacher-login-label");
  const teacherLoginDialog = document.getElementById("teacher-login-dialog");
  const teacherLoginForm = document.getElementById("teacher-login-form");
  const teacherLoginError = document.getElementById("teacher-login-error");
  const teacherLoginCancel = document.getElementById("teacher-login-cancel");
  let teacherAuth = null;

  function getAuthorizationHeader(username, password) {
    const bytes = new TextEncoder().encode(`${username}:${password}`);
    const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join("");
    return `Basic ${btoa(binary)}`;
  }

  function updateTeacherControls() {
    signupContainer.hidden = !teacherAuth;
    teacherLoginLabel.textContent = teacherAuth
      ? `Log out (${teacherAuth.username})`
      : "Teacher Login";
    teacherLoginButton.setAttribute(
      "aria-label",
      teacherAuth ? `Log out ${teacherAuth.username}` : "Teacher login"
    );
  }

  function showMessage(text, messageType) {
    messageDiv.textContent = text;
    messageDiv.className = `message ${messageType}`;
  }

  async function getResponseMessage(response) {
    try {
      const result = await response.json();
      return result.detail || result.message || "An error occurred";
    } catch {
      return "An error occurred";
    }
  }

  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      if (!response.ok) {
        throw new Error("Failed to load activities");
      }

      const activities = await response.json();
      activitiesList.innerHTML = "";
      activitySelect.replaceChildren(new Option("-- Select an activity --", ""));

      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft =
          details.max_participants - details.participants.length;
        const participantsHTML =
          details.participants.length > 0
            ? `<div class="participants-section">
                <h5>Participants:</h5>
                <ul class="participants-list">
                  ${details.participants
                    .map(
                      (email) => `<li>
                        <span class="participant-email">${email}</span>
                        ${
                          teacherAuth
                            ? `<button class="delete-btn" type="button" data-activity="${name}" data-email="${email}" aria-label="Unregister ${email}">❌</button>`
                            : ""
                        }
                      </li>`
                    )
                    .join("")}
                </ul>
              </div>`
            : "<p><em>No participants yet</em></p>";

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
          <div class="participants-container">${participantsHTML}</div>
        `;
        activitiesList.appendChild(activityCard);

        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });

      document.querySelectorAll(".delete-btn").forEach((button) => {
        button.addEventListener("click", handleUnregister);
      });
    } catch {
      activitiesList.innerHTML =
        "<p>Failed to load activities. Please try again later.</p>";
    }
  }

  async function handleUnauthorized(response) {
    if (response.status === 401) {
      teacherAuth = null;
      updateTeacherControls();
      await fetchActivities();
    }
  }

  async function handleUnregister(event) {
    const button = event.currentTarget;
    const activity = button.getAttribute("data-activity");
    const email = button.getAttribute("data-email");

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/unregister?email=${encodeURIComponent(email)}`,
        {
          method: "DELETE",
          headers: { Authorization: teacherAuth.authorization },
        }
      );

      if (response.ok) {
        showMessage(await getResponseMessage(response), "success");
        await fetchActivities();
      } else {
        showMessage(await getResponseMessage(response), "error");
        await handleUnauthorized(response);
      }

      setTimeout(() => messageDiv.classList.add("hidden"), 5000);
    } catch {
      showMessage("Failed to unregister. Please try again.", "error");
    }
  }

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = activitySelect.value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
          headers: { Authorization: teacherAuth.authorization },
        }
      );

      if (response.ok) {
        showMessage(await getResponseMessage(response), "success");
        signupForm.reset();
        await fetchActivities();
      } else {
        showMessage(await getResponseMessage(response), "error");
        await handleUnauthorized(response);
      }

      setTimeout(() => messageDiv.classList.add("hidden"), 5000);
    } catch {
      showMessage("Failed to sign up. Please try again.", "error");
    }
  });

  teacherLoginButton.addEventListener("click", () => {
    if (teacherAuth) {
      teacherAuth = null;
      updateTeacherControls();
      fetchActivities();
      return;
    }

    teacherLoginError.textContent = "";
    teacherLoginError.classList.add("hidden");
    teacherLoginForm.reset();
    teacherLoginDialog.showModal();
  });

  teacherLoginCancel.addEventListener("click", () => {
    teacherLoginDialog.close();
  });

  teacherLoginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const username = document.getElementById("teacher-username").value;
    const password = document.getElementById("teacher-password").value;
    const authorization = getAuthorizationHeader(username, password);

    try {
      const response = await fetch("/auth/login", {
        method: "POST",
        headers: { Authorization: authorization },
      });

      if (!response.ok) {
        throw new Error(await getResponseMessage(response));
      }

      const result = await response.json();
      teacherAuth = { username: result.username, authorization };
      teacherLoginDialog.close();
      updateTeacherControls();
      await fetchActivities();
    } catch (error) {
      teacherLoginError.textContent =
        error.message || "Unable to sign in. Please try again.";
      teacherLoginError.classList.remove("hidden");
    }
  });

  updateTeacherControls();
  fetchActivities();
});
