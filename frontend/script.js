const API_BASE_URL = "http://localhost:8080/api";
const SESSION_TOKEN_KEY = "city-service-finder-token";
const SESSION_USER_KEY = "city-service-finder-user";

const authDialog = document.querySelector("#auth-dialog");
const authForm = document.querySelector("#auth-form");
const authError = document.querySelector("#auth-error");
const authNameField = document.querySelector("#auth-name-field");
const providerDialog = document.querySelector("#provider-dialog");
const providerForm = document.querySelector("#provider-form");
const providerError = document.querySelector("#provider-error");
const servicesGrid = document.querySelector("#services-grid");
const emptyState = document.querySelector("#empty-state");
const notice = document.querySelector("#notice");
const categoryFilter = document.querySelector("#category-filter");
const citySearch = document.querySelector("#city-search");

let authMode = "login";
let mineMode = false;
let editingServiceId = null;
let currentListings = [];
let currentUser = readStoredUser();

function readStoredUser() {
  try {
    const storedUser = sessionStorage.getItem(SESSION_USER_KEY);
    return storedUser ? JSON.parse(storedUser) : null;
  } catch {
    sessionStorage.removeItem(SESSION_USER_KEY);
    return null;
  }
}

function getToken() {
  return sessionStorage.getItem(SESSION_TOKEN_KEY);
}

function setNotice(message, isError = false) {
  notice.textContent = message;
  notice.classList.toggle("is-error", isError);
  notice.hidden = !message;
}

function setFormError(element, message) {
  element.textContent = message;
  element.hidden = !message;
}

function errorMessageFrom(payload, fallback) {
  if (payload && payload.message) {
    const fieldErrors = payload.validationErrors
      ? Object.values(payload.validationErrors).filter(Boolean).join(" ")
      : "";
    return fieldErrors ? `${payload.message}. ${fieldErrors}` : payload.message;
  }
  return fallback;
}

async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body) headers.set("Content-Type", "application/json");

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error("Could not reach the service. Check that the backend is running and try again.");
  }

  if (response.status === 204) return null;

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error(response.ok
      ? "The server returned an unreadable response."
      : `The request failed (${response.status}).`);
  }

  if (!response.ok) {
    throw new Error(errorMessageFrom(payload, `The request failed (${response.status}).`));
  }
  return payload;
}

function updateAccountUI() {
  const signedIn = Boolean(getToken() && currentUser);
  document.querySelector("#login-button").hidden = signedIn;
  document.querySelector("#register-button").hidden = signedIn;
  document.querySelector("#account-name").hidden = !signedIn;
  document.querySelector("#account-name").textContent = signedIn ? `Hi, ${currentUser.name}` : "";
  document.querySelector("#logout-button").hidden = !signedIn;
  document.querySelector("#my-listings-button").hidden = !signedIn;
  document.querySelector("#add-listing-button").hidden = !signedIn;
  document.querySelector("#empty-add-button").hidden = !signedIn;
}

function updateCategoryButtons() {
  document.querySelectorAll(".category-chip").forEach((button) => {
    const selected = button.dataset.category === categoryFilter.value;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

function updateResultsHeading() {
  const heading = document.querySelector("#results-title");
  const kicker = document.querySelector("#results-kicker");
  heading.firstChild.textContent = mineMode ? "My listings " : "Local services ";
  kicker.textContent = mineMode ? "YOUR NEIGHBORHOOD CONTRIBUTION" : "GOOD WORK, CLOSE BY";
  document.querySelector("#my-listings-button").textContent = mineMode ? "Browse all services" : "My listings";
}

function createServiceCard(service) {
  const card = document.createElement("article");
  card.className = "service-card";

  const top = document.createElement("div");
  top.className = "service-card-top";
  const category = document.createElement("span");
  category.className = "service-category";
  category.textContent = service.category;
  const city = document.createElement("span");
  city.className = "service-city";
  city.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="10" r="2" stroke="currentColor" stroke-width="2"/></svg>';
  city.append(document.createTextNode(service.city));
  top.append(category, city);

  const name = document.createElement("h3");
  name.textContent = service.name;
  const description = document.createElement("p");
  description.className = "service-description";
  description.textContent = service.description;

  const bottom = document.createElement("div");
  bottom.className = "service-card-bottom";
  const phone = document.createElement("a");
  phone.className = "phone-link";
  phone.href = `tel:${service.phone.replace(/[^\d+]/g, "")}`;
  phone.textContent = service.phone;
  bottom.append(phone);

  if (mineMode && currentUser && service.ownerId === currentUser.userId) {
    const actions = document.createElement("div");
    actions.className = "service-actions";
    const editButton = document.createElement("button");
    editButton.className = "small-action";
    editButton.type = "button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => openProviderDialog(service));
    const deleteButton = document.createElement("button");
    deleteButton.className = "small-action delete-action";
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteService(service.id));
    actions.append(editButton, deleteButton);
    bottom.append(actions);
  }

  card.append(top, name, description, bottom);
  return card;
}

function renderServices(services) {
  currentListings = services;
  servicesGrid.replaceChildren(...services.map(createServiceCard));
  document.querySelector("#result-count").textContent = services.length;
  emptyState.hidden = services.length > 0;
  if (services.length === 0) {
    emptyState.querySelector("h3").textContent = mineMode ? "No listings from you yet" : "No listings just yet";
    emptyState.querySelector("p").textContent = mineMode
      ? "Add a local service and help people in your city find you."
      : "Try a different city or category, or be the first to add a service in your area.";
  }
}

async function loadServices() {
  mineMode = false;
  updateResultsHeading();
  updateCategoryButtons();
  setNotice("Looking for local services…");
  servicesGrid.replaceChildren();
  emptyState.hidden = true;

  const params = new URLSearchParams();
  if (citySearch.value.trim()) params.set("city", citySearch.value.trim());
  if (categoryFilter.value) params.set("category", categoryFilter.value);

  try {
    const query = params.toString();
    const services = await apiRequest(`/services${query ? `?${query}` : ""}`);
    renderServices(services);
    setNotice("");
  } catch (error) {
    setNotice(error.message, true);
  }
}

async function loadMyListings() {
  mineMode = true;
  updateResultsHeading();
  setNotice("Loading your listings…");
  servicesGrid.replaceChildren();
  emptyState.hidden = true;
  try {
    const services = await apiRequest("/services/mine");
    renderServices(services);
    setNotice("");
  } catch (error) {
    setNotice(error.message, true);
  }
}

function renderAuthMode() {
  const registering = authMode === "register";
  document.querySelector("#auth-title").textContent = registering ? "Make yourself at home." : "Good to have you.";
  document.querySelector("#auth-description").textContent = registering
    ? "Create an account to share and manage local services."
    : "Log in to manage your local service listings.";
  document.querySelector("#auth-submit").textContent = registering ? "Create account" : "Log in";
  const nameInput = authNameField.querySelector("input");
  nameInput.required = registering;
  nameInput.autocomplete = "name";
  authNameField.hidden = !registering;
  authForm.elements.password.autocomplete = registering ? "new-password" : "current-password";
  const switchText = registering ? "Already have an account? " : "New to City Service Finder? ";
  const switchLabel = registering ? "Log in" : "Create an account";
  const switchContainer = document.querySelector("#auth-switch");
  switchContainer.replaceChildren(document.createTextNode(switchText));
  const switchButton = document.createElement("button");
  switchButton.type = "button";
  switchButton.textContent = switchLabel;
  switchButton.addEventListener("click", () => openAuthDialog(registering ? "login" : "register"));
  switchContainer.append(switchButton);
}

function openAuthDialog(mode = "login") {
  authMode = mode;
  authForm.reset();
  setFormError(authError, "");
  renderAuthMode();
  authDialog.showModal();
}

function openProviderDialog(service = null) {
  if (!getToken()) {
    openAuthDialog("register");
    return;
  }
  editingServiceId = service ? service.id : null;
  providerForm.reset();
  setFormError(providerError, "");
  document.querySelector("#provider-title").textContent = service ? "Update your service." : "Add a local service.";
  providerForm.elements.name.value = service ? service.name : "";
  providerForm.elements.phone.value = service ? service.phone : "";
  providerForm.elements.city.value = service ? service.city : "";
  providerForm.elements.category.value = service ? service.category : "";
  providerForm.elements.description.value = service ? service.description : "";
  providerForm.querySelector('button[type="submit"]').textContent = service ? "Save changes" : "Publish listing";
  providerDialog.showModal();
}

document.querySelector("#search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  loadServices();
});

document.querySelectorAll(".category-chip").forEach((button) => {
  button.addEventListener("click", () => {
    categoryFilter.value = button.dataset.category;
    updateCategoryButtons();
    loadServices();
  });
});

categoryFilter.addEventListener("change", () => {
  updateCategoryButtons();
  loadServices();
});

document.querySelector("#clear-filters-button").addEventListener("click", () => {
  citySearch.value = "";
  categoryFilter.value = "";
  updateCategoryButtons();
  loadServices();
});

document.querySelectorAll("[data-auth-open]").forEach((button) => {
  button.addEventListener("click", () => openAuthDialog(button.dataset.authOpen));
});

document.querySelectorAll("[data-dialog-close]").forEach((button) => {
  button.addEventListener("click", () => button.closest("dialog").close());
});

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setFormError(authError, "");
  const formData = new FormData(authForm);
  const isRegister = authMode === "register";
  const payload = {
    email: formData.get("email"),
    password: formData.get("password"),
  };
  if (isRegister) payload.name = formData.get("name");

  try {
    const result = await apiRequest(`/auth/${isRegister ? "register" : "login"}`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    sessionStorage.setItem(SESSION_TOKEN_KEY, result.token);
    currentUser = { userId: result.userId, name: result.name, email: result.email };
    sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(currentUser));
    updateAccountUI();
    authDialog.close();
    setNotice(`You're signed in as ${currentUser.name}.`);
    if (mineMode) await loadMyListings();
  } catch (error) {
    setFormError(authError, error.message);
  }
});

providerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setFormError(providerError, "");
  const formData = new FormData(providerForm);
  const payload = Object.fromEntries(formData.entries());
  const isEditing = editingServiceId !== null;

  try {
    await apiRequest(`/services${isEditing ? `/${editingServiceId}` : ""}`, {
      method: isEditing ? "PUT" : "POST",
      body: JSON.stringify(payload),
    });
    providerDialog.close();
    editingServiceId = null;
    await loadMyListings();
    setNotice(isEditing ? "Your listing has been updated." : "Your service is now listed.");
  } catch (error) {
    setFormError(providerError, error.message);
  }
});

async function deleteService(id) {
  if (!window.confirm("Delete this service listing? This cannot be undone.")) return;
  setNotice("Deleting your listing…");
  try {
    await apiRequest(`/services/${id}`, { method: "DELETE" });
    await loadMyListings();
    setNotice("Your listing has been deleted.");
  } catch (error) {
    setNotice(error.message, true);
  }
}

document.querySelector("#my-listings-button").addEventListener("click", () => {
  if (mineMode) loadServices();
  else loadMyListings();
});

document.querySelector("#add-listing-button").addEventListener("click", () => openProviderDialog());
document.querySelector("#empty-add-button").addEventListener("click", () => openProviderDialog());

document.querySelector("#logout-button").addEventListener("click", () => {
  sessionStorage.removeItem(SESSION_TOKEN_KEY);
  sessionStorage.removeItem(SESSION_USER_KEY);
  currentUser = null;
  mineMode = false;
  updateAccountUI();
  loadServices();
});

updateAccountUI();
updateResultsHeading();
loadServices();