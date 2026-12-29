const gallery = document.querySelector(".gallery");
const photos = [...gallery.querySelectorAll("[data-caption]")];
const caption = gallery.querySelector("figcaption");
const previousPhoto = gallery.querySelector(".gallery-prev");
const nextPhoto = gallery.querySelector(".gallery-next");
let photoIndex = 0;

function changePhoto(offset) {
  photos[photoIndex].hidden = true;
  photoIndex = (photoIndex + offset + photos.length) % photos.length;
  photos[photoIndex].hidden = false;
  caption.textContent = photos[photoIndex].dataset.caption;
}

previousPhoto.hidden = false;
nextPhoto.hidden = false;
previousPhoto.addEventListener("click", () => changePhoto(-1));
nextPhoto.addEventListener("click", () => changePhoto(1));

const navToggle = document.querySelector(".nav-toggle");
const headerNav = document.querySelector(".header-nav");
const sideLinks = document.querySelectorAll(".side-nav a");

function setHeaderNav(isOpen) {
  headerNav.hidden = !isOpen;
  navToggle.setAttribute("aria-expanded", String(isOpen));
}

function updateActiveLink() {
  const section = location.hash || "#home";
  for (const link of sideLinks) {
    if (link.hash === section) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  }
}

navToggle.hidden = false;
navToggle.addEventListener("click", () => setHeaderNav(headerNav.hidden));
headerNav.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    setHeaderNav(false);
    navToggle.focus({ preventScroll: true });
  }
});

document.addEventListener("click", (event) => {
  if (!navToggle.contains(event.target) && !headerNav.contains(event.target)) {
    setHeaderNav(false);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !headerNav.hidden) {
    setHeaderNav(false);
    navToggle.focus();
  }
});

window.addEventListener("hashchange", updateActiveLink);
updateActiveLink();

const menuPhotoDialog = document.querySelector(".menu-photo-dialog");
const menuPhotoTitle = document.querySelector("#menu-photo-title");
const menuPhotoPrice = document.querySelector("#menu-photo-price");
const menuPhotoPreview = document.querySelector(".menu-photo-preview");
let menuPhotoTrigger;

document.querySelector(".menu-grid").addEventListener("click", (event) => {
  const trigger = event.target.closest(".menu-photo-button");
  if (!trigger) return;

  const card = trigger.closest(".menu-card");
  const enlargedPhoto = trigger.querySelector("img").cloneNode();
  enlargedPhoto.loading = "eager";
  menuPhotoTitle.textContent = card.querySelector("h3").textContent;
  menuPhotoPrice.textContent = card.querySelector("data").textContent;
  menuPhotoPreview.replaceChildren(enlargedPhoto);
  menuPhotoTrigger = trigger;
  menuPhotoDialog.showModal();
});

menuPhotoDialog.addEventListener("click", (event) => {
  if (event.target === menuPhotoDialog) menuPhotoDialog.close();
});

menuPhotoDialog.addEventListener("close", () => {
  menuPhotoTrigger.focus({ preventScroll: true });
});

const reservationForm = document.querySelector(".reservation-form");
const reservationFields = [...reservationForm.querySelectorAll("input, select")];
const reservationList = document.querySelector(".reservation-list");
const reservationCount = document.querySelector(".reservation-count");
const reservationEmpty = document.querySelector(".reservation-empty");
const reservationStatus = document.querySelector(".reservation-status");
const reservationItem = document.querySelector("#reservation-item");
const reservationSubmit = document.querySelector(".reservation-submit");
const reservationCancel = document.querySelector(".reservation-cancel");
const reservationPrefix = "bamboo-cafe.reservation.v1.";
const reservationMenus = new Set(
  [...document.querySelectorAll(".menu-card h3")].map((heading) => heading.textContent.trim())
);
let editingReservationKey = null;
let latestReservationSave = 0;

for (const menu of reservationMenus) {
  reservationForm.elements.menu.add(new Option(menu, menu));
}

function reservationFieldError(field) {
  switch (field.name) {
    case "nickname":
      if (!field.value.trim()) return "별명을 입력해 주세요.";
      if (field.value.trim().length > 20) return "별명은 20자까지 입력할 수 있어요.";
      break;
    case "menu":
      if (!reservationMenus.has(field.value)) return "메뉴를 선택해 주세요.";
      break;
    case "quantity":
      if (field.validity.valueMissing && !field.validity.badInput) return "개수를 입력해 주세요.";
      if (!field.validity.valid) return "개수는 1~10 사이의 정수로 입력해 주세요.";
      break;
    case "pickupTime":
      if (!field.validity.valid) return "찾을 시간을 확인해 주세요.";
      break;
  }
  return "";
}

function showReservationFieldError(field, message) {
  const warning = document.getElementById(field.getAttribute("aria-describedby"));
  warning.textContent = message;
  warning.hidden = !message;
  if (message) {
    field.setAttribute("aria-invalid", "true");
  } else {
    field.removeAttribute("aria-invalid");
  }
}

function validateReservationField(field) {
  const message = reservationFieldError(field);
  showReservationFieldError(field, message);
  return !message;
}

function resetReservationForm() {
  reservationForm.reset();
  for (const field of reservationFields) showReservationFieldError(field, "");
  editingReservationKey = null;
  reservationSubmit.textContent = "메모 저장";
  reservationCancel.hidden = true;
}

function editReservation(key, entry) {
  editingReservationKey = key;
  for (const field of reservationFields) {
    field.value = entry[field.name] ?? "";
    showReservationFieldError(field, "");
  }
  reservationSubmit.textContent = "변경 저장";
  reservationCancel.hidden = false;
  reservationStatus.textContent = "예약 메모를 고치는 중이에요.";
  reservationForm.scrollIntoView({ block: "start" });
  reservationForm.elements.nickname.focus({ preventScroll: true });
}

function deleteReservation(key) {
  if (!window.confirm("정말 지울까요?")) return;

  try {
    localStorage.removeItem(key);
  } catch {
    reservationStatus.textContent = "이 메모를 지울 수 없어요.";
    return;
  }

  if (editingReservationKey === key) resetReservationForm();
  reservationStatus.textContent = "예약 메모를 지웠어요.";
  renderReservations();
  const focusTarget = reservationList.querySelector(".reservation-delete") ?? reservationSubmit;
  focusTarget.focus({ preventScroll: true });
}

function renderReservations() {
  try {
    const entries = Object.keys(localStorage)
      .filter((key) => key.startsWith(reservationPrefix))
      .map((key) => ({ key, entry: JSON.parse(localStorage.getItem(key)) }))
      .filter(({ entry }) => entry !== null)
      .sort((first, second) => second.entry.savedAt - first.entry.savedAt);
    latestReservationSave = Math.max(latestReservationSave, entries[0]?.entry.savedAt ?? 0);

    const items = entries.map(({ key, entry }) => {
      const item = reservationItem.content.cloneNode(true);
      item.querySelector(".reservation-item-menu").textContent = entry.menu;
      item.querySelector(".reservation-item-quantity").textContent = `${entry.quantity}개`;
      item.querySelector(".reservation-item-pickup").textContent = `찾을 시간 ${entry.pickupTime || "미정"}`;
      const edit = item.querySelector(".reservation-edit");
      const remove = item.querySelector(".reservation-delete");
      edit.setAttribute("aria-label", `${entry.menu} 예약 고치기`);
      remove.setAttribute("aria-label", `${entry.menu} 예약 지우기`);
      edit.addEventListener("click", () => editReservation(key, entry));
      remove.addEventListener("click", () => deleteReservation(key));
      return item;
    });
    reservationList.replaceChildren(...items);
    reservationCount.textContent = `예약 ${entries.length}건`;
    reservationList.hidden = entries.length === 0;
    reservationEmpty.hidden = entries.length > 0;
  } catch {
    reservationStatus.textContent = "이 브라우저에서 저장한 메모를 불러올 수 없어요.";
  }
}

reservationForm.addEventListener("input", (event) => {
  if (event.target.hasAttribute("aria-invalid")) validateReservationField(event.target);
});

reservationCancel.addEventListener("click", () => {
  resetReservationForm();
  reservationStatus.textContent = "";
  reservationForm.elements.nickname.focus();
});

reservationForm.addEventListener("submit", (event) => {
  event.preventDefault();
  reservationStatus.textContent = "";
  const invalidFields = reservationFields.filter((field) => !validateReservationField(field));
  if (invalidFields.length) {
    invalidFields[0].focus();
    return;
  }

  const changes = {
    nickname: reservationForm.elements.nickname.value.trim(),
    menu: reservationForm.elements.menu.value,
    quantity: reservationForm.elements.quantity.valueAsNumber,
    pickupTime: reservationForm.elements.pickupTime.value,
  };

  const editing = editingReservationKey !== null;
  try {
    const key = editingReservationKey ?? reservationPrefix + crypto.randomUUID();
    const previous = editing ? JSON.parse(localStorage.getItem(key)) : null;
    if (editing && !previous) {
      resetReservationForm();
      reservationStatus.textContent = "이미 지워진 메모예요.";
      renderReservations();
      return;
    }
    const entry = { ...changes, savedAt: Math.max(Date.now(), latestReservationSave + 1) };
    localStorage.setItem(key, JSON.stringify(entry));
  } catch {
    reservationStatus.textContent = "이 브라우저에 메모를 저장할 수 없어요.";
    return;
  }

  resetReservationForm();
  reservationStatus.textContent = editing ? "예약 메모를 고쳤어요." : "예약 메모를 저장했어요.";
  renderReservations();
});

window.addEventListener("storage", (event) => {
  if (event.key === null || event.key.startsWith(reservationPrefix)) renderReservations();
});

renderReservations();
