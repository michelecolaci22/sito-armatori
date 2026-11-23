(() => {
  const wizard = document.querySelector("[data-charter]");
  if (!wizard) return;

  const steps = [...wizard.querySelectorAll("[data-charter-step]")];
  const indicators = [...wizard.querySelectorAll("[data-charter-indicator]")];
  const yachts = [...wizard.querySelectorAll('input[name="Input.Yacht"]')];
  const slots = [...wizard.querySelectorAll('input[name="Input.Slot"]')];
  const dateInput = wizard.elements.namedItem("Input.Date");
  const guests = wizard.elements.namedItem("Input.Guests");
  const monthTitle = wizard.querySelector("[data-calendar-month]");
  const daysGrid = wizard.querySelector("[data-calendar-days]");
  const calendarStatus = wizard.querySelector("[data-calendar-status]");
  const retry = wizard.querySelector("[data-calendar-retry]");
  const prev = wizard.querySelector("[data-month-prev]");
  const next = wizard.querySelector("[data-month-next]");
  const dateError = wizard.querySelector("[data-date-error]");
  const reviewError = wizard.querySelector("[data-review-error]");
  const submit = wizard.querySelector("[data-charter-submit]");
  const currency = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  const formattedDay = new Intl.DateTimeFormat("it-IT", { dateStyle: "full" });
  const formattedMonth = new Intl.DateTimeFormat("it-IT", { month: "long", year: "numeric" });
  const minMonth = wizard.dataset.minDate.slice(0, 7);
  const maxMonth = wizard.dataset.maxDate.slice(0, 7);
  const availability = new Map();
  let month = dateInput.value.slice(0, 7) || minMonth;
  let activeStep = 0;
  let request;

  if (month < minMonth || month > maxMonth) month = minMonth;
  if (!yachts.some(option => option.checked)) yachts[0].checked = true;

  const selectedYacht = () => yachts.find(option => option.checked);
  const selectedSlot = () => slots.find(option => option.checked);
  const print = (name, value) => { wizard.querySelector(`[data-${name}]`).textContent = value; };
  const pad = value => String(value).padStart(2, "0");
  const dateValue = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const localDate = iso => {
    const [year, number, day = 1] = iso.split("-").map(Number);
    return new Date(year, number - 1, day);
  };

  function showError(element, message) {
    element.textContent = message;
    element.hidden = !message;
  }

  function showStep(index, focus = true) {
    activeStep = index;
    steps.forEach((step, position) => { step.hidden = position !== index; });
    indicators.forEach((indicator, position) => {
      if (position === index) indicator.setAttribute("aria-current", "step");
      else indicator.removeAttribute("aria-current");
      indicator.classList.toggle("is-complete", position < index);
    });

    if (index === 1) loadMonth();
    if (index === 3) updateReview();
    if (focus) steps[index].querySelector("h3").focus();
  }

  function updateYachtDetails() {
    const yacht = selectedYacht();
    print("yacht-name", yacht.dataset.name);
    print("yacht-description", yacht.dataset.description);
    guests.max = yacht.dataset.guests;
    print("guest-limit", `Fino a ${yacht.dataset.guests} ospiti a bordo.`);
    wizard.querySelectorAll("[data-price-for]").forEach(price => {
      price.textContent = currency.format(Number(yacht.dataset[price.dataset.priceFor]));
    });
  }

  function updateSlots() {
    const day = availability.get(dateInput.value);
    slots.forEach(slot => {
      const open = day?.includes(slot.value);
      slot.disabled = !open;
      if (day && !open) slot.checked = false;
      slot.closest("label").querySelector("[data-slot-state]").textContent = day && !open ? "Non prenotabile" : "";
    });
    print("slot-date", dateInput.value ? formattedDay.format(localDate(dateInput.value)) : "Seleziona un giorno per visualizzare gli orari.");
  }

  function selectDay(date, button) {
    dateInput.value = date;
    daysGrid.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-pressed", "true");
    showError(dateError, "");
    updateSlots();
  }

  function renderMonth(days) {
    const first = localDate(month);
    const [year, number] = month.split("-").map(Number);
    const offset = (first.getDay() + 6) % 7;
    const length = new Date(year, number, 0).getDate();
    const dayByDate = new Map(days.map(day => [day.date, day.openSlots]));
    const fragment = document.createDocumentFragment();

    for (let blank = 0; blank < offset; blank++) {
      const spacer = document.createElement("span");
      spacer.setAttribute("aria-hidden", "true");
      fragment.append(spacer);
    }
    for (let day = 1; day <= length; day++) {
      const iso = `${month}-${pad(day)}`;
      const open = iso >= wizard.dataset.minDate && iso <= wizard.dataset.maxDate && dayByDate.get(iso)?.length > 0;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = day;
      button.disabled = !open;
      button.setAttribute("aria-pressed", String(dateInput.value === iso));
      button.setAttribute("aria-label", `${formattedDay.format(localDate(iso))}${open ? "" : ", non prenotabile"}`);
      if (open) button.addEventListener("click", () => selectDay(iso, button));
      fragment.append(button);
    }
    daysGrid.replaceChildren(fragment);
  }

  async function loadMonth() {
    request?.abort();
    request = new AbortController();
    const currentRequest = request;
    const requestedMonth = month;
    const url = new URL(wizard.dataset.availability, location.href);
    url.searchParams.set("yacht", selectedYacht().value);
    url.searchParams.set("month", requestedMonth);

    monthTitle.textContent = formattedMonth.format(localDate(month));
    prev.disabled = month <= minMonth;
    next.disabled = month >= maxMonth;
    retry.hidden = true;
    daysGrid.setAttribute("aria-busy", "true");
    calendarStatus.textContent = "Caricamento del calendario…";
    renderMonth([]);

    try {
      const response = await fetch(url, { signal: currentRequest.signal, cache: "no-store" });
      if (!response.ok) throw new Error("Calendario non disponibile");
      const data = await response.json();
      if (currentRequest.signal.aborted) return;
      data.days.forEach(day => availability.set(day.date, day.openSlots));
      renderMonth(data.days);
      updateSlots();
      calendarStatus.textContent = data.days.some(day => day.openSlots.length)
        ? "I giorni barrati non sono prenotabili."
        : "Nessuna fascia prenotabile in questo mese.";
      if (activeStep === 3) updateReview();
    } catch {
      if (currentRequest.signal.aborted) return;
      calendarStatus.textContent = "Non è stato possibile caricare il calendario.";
      retry.hidden = false;
    } finally {
      if (!currentRequest.signal.aborted) daysGrid.removeAttribute("aria-busy");
    }
  }

  function changeMonth(direction) {
    const date = localDate(month);
    date.setMonth(date.getMonth() + direction);
    month = dateValue(date).slice(0, 7);
    loadMonth();
  }

  function hasBookableSelection() {
    const slot = selectedSlot();
    return Boolean(slot && !slot.disabled && availability.get(dateInput.value)?.includes(slot.value));
  }

  function updateReview() {
    const yacht = selectedYacht();
    const slot = selectedSlot();
    const extras = [
      wizard.querySelector('input[type="checkbox"][name="Input.Catering"]').checked ? "Catering" : "",
      wizard.querySelector('input[type="checkbox"][name="Input.Champagne"]').checked ? "Champagne" : ""
    ].filter(Boolean);
    print("review-yacht", yacht.dataset.name);
    print("review-date", dateInput.value ? formattedDay.format(localDate(dateInput.value)) : "Da scegliere");
    print("review-slot", slot ? `${slot.dataset.label} · ${slot.dataset.time}` : "Da scegliere");
    print("review-extras", extras.join(", ") || "Nessuna preferenza");
    print("review-price", slot ? currency.format(Number(yacht.dataset[slot.value])) : "Da scegliere");
  }

  prev.addEventListener("click", () => changeMonth(-1));
  next.addEventListener("click", () => changeMonth(1));
  retry.addEventListener("click", loadMonth);
  yachts.forEach(yacht => {
    yacht.addEventListener("change", () => {
      request?.abort();
      availability.clear();
      dateInput.value = "";
      slots.forEach(slot => { slot.checked = false; });
      updateYachtDetails();
      updateSlots();
    });
  });
  slots.forEach(slot => slot.addEventListener("change", () => showError(dateError, "")));

  wizard.querySelectorAll("[data-charter-next]").forEach(button => {
    button.addEventListener("click", () => {
      if (activeStep === 1 && !hasBookableSelection()) {
        showError(dateError, "Scegli un giorno e una fascia prenotabile.");
        return;
      }
      showStep(activeStep + 1);
    });
  });
  wizard.querySelectorAll("[data-charter-back]").forEach(button => {
    button.addEventListener("click", () => showStep(activeStep - 1));
  });
  wizard.addEventListener("submit", event => {
    if (activeStep !== 3) {
      event.preventDefault();
      return;
    }
    showError(reviewError, "");
    if (!hasBookableSelection()) {
      event.preventDefault();
      showError(reviewError, "Torna alla tappa Data e orario per scegliere una fascia prenotabile.");
    } else if (!wizard.reportValidity()) {
      event.preventDefault();
    } else {
      submit.disabled = true;
      submit.textContent = "Registrazione in corso…";
    }
  });

  updateYachtDetails();
  const initialStep = wizard.dataset.initialStep === "4" ? 3 : 0;
  wizard.hidden = false;
  showStep(initialStep, false);
  if (initialStep === 3) {
    wizard.querySelector("[data-server-error]")?.focus();
    if (dateInput.value) loadMonth();
  }
})();
