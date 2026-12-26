(() => {
  const wizard = document.querySelector("[data-charter]");
  if (!wizard) return;
  wizard.querySelectorAll("[data-profile]").forEach(profile => {
    const main = profile.querySelector("[data-boat-main]");
    const thumbs = profile.querySelectorAll(".charter-thumbs button");
    thumbs.forEach(button => button.addEventListener("click", () => {
      const photo = button.querySelector("img");
      main.src = photo.src;
      main.alt = photo.alt;
      thumbs.forEach(thumb => thumb.setAttribute("aria-pressed", String(thumb === button)));
    }));
  });

  const quote = wizard.elements.namedItem("Input.QuotedPrice");
  const inquiry = wizard.querySelector("[data-inquiry]");
  const proceed = wizard.querySelector("[data-charter-next]");
  let prices;
  let online = false;
  const steps = [...wizard.querySelectorAll("[data-charter-step]")];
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
    if (index === 0) loadMonth();
    if (index === 2) updateReview();
    if (focus) steps[index].querySelector("h3").focus();
  }

  function updateYachtDetails() {
    const yacht = selectedYacht();
    print("yacht-name", yacht.dataset.name);
    print("yacht-description", yacht.dataset.description);
    guests.max = yacht.dataset.guests;
    print("guest-limit", `Fino a ${yacht.dataset.guests} ospiti a bordo.`);
    wizard.querySelectorAll("[data-profile]").forEach(profile => {
      profile.hidden = profile.dataset.profile !== yacht.value;
    });
  }

  function updateSlots() {
    const day = availability.get(dateInput.value);
    wizard.querySelectorAll("[data-price-for]").forEach(price => {
      price.textContent = prices ? currency.format(prices[price.dataset.priceFor]) : "Su richiesta";
    });
    slots.forEach(slot => {
      const open = day?.includes(slot.value);
      slot.disabled = !open;
      if (day && !open) slot.checked = false;
      slot.closest("label").querySelector("[data-slot-state]").textContent = day && !open ? "Non prenotabile" : "";
    });
    const slot = selectedSlot();
    quote.value = slot && prices ? prices[slot.value] : "";
    const direct = online && !!prices;
    inquiry.hidden = direct;
    proceed.hidden = !direct;
    const when = dateInput.value ? formattedDay.format(localDate(dateInput.value)) : formattedMonth.format(localDate(month));
    const message = `Buongiorno, vorrei chiedere disponibilità e prezzo per ${selectedYacht().dataset.name}, ${when}${slot ? ", " + slot.dataset.label : ""}.`;
    inquiry.href = "https://wa.me/393287451542?text=" + encodeURIComponent(message);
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
    const dayByDate = new Map(days.map(day => [day.date, day]));
    const fragment = document.createDocumentFragment();

    for (let blank = 0; blank < offset; blank++) {
      const spacer = document.createElement("span");
      spacer.setAttribute("aria-hidden", "true");
      fragment.append(spacer);
    }
    for (let day = 1; day <= length; day++) {
      const iso = `${month}-${pad(day)}`;
      const info = dayByDate.get(iso);
      const open = info?.openSlots.length > 0;
      const halfDay = open && !info.openSlots.includes("fullday");
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = day;
      button.disabled = !open;
      button.setAttribute("aria-pressed", String(dateInput.value === iso));
      let status = "non prenotabile";
      if (info?.inWindow) {
        if (!open) {
          button.className = "booked";
          status = "prenotato";
        } else if (halfDay) {
          button.className = "partial";
          status = info.openSlots.includes("mattina") ? "solo mattina" : "solo pomeriggio";
        } else {
          button.className = "available";
          status = "disponibile";
        }
      }
      button.setAttribute("aria-label", formattedDay.format(localDate(iso)) + ", " + status);
      button.title = status;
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
    availability.clear();
    prices = null;
    updateSlots();
    renderMonth([]);

    try {
      const response = await fetch(url, { signal: currentRequest.signal, cache: "no-store" });
      if (!response.ok) throw new Error("Calendario non disponibile");
      const data = await response.json();
      if (currentRequest.signal.aborted) return;
      prices = data.prices;
      online = data.online;
      data.days.forEach(day => availability.set(day.date, day.openSlots));
      renderMonth(data.days);
      updateSlots();
      calendarStatus.textContent = data.days.some(day => day.openSlots.length)
        ? ""
        : "Nessuna fascia prenotabile in questo mese.";
      if (activeStep === 2) updateReview();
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
    dateInput.value = "";
    slots.forEach(slot => slot.checked = false);
    month = dateValue(date).slice(0, 7);
    loadMonth();
  }

  function hasBookableSelection() {
    const slot = selectedSlot();
    return Boolean(prices && online && slot && !slot.disabled && availability.get(dateInput.value)?.includes(slot.value));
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
    print("review-price", slot && prices ? currency.format(prices[slot.value]) : "Da verificare");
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
      loadMonth();
    });
  });
  slots.forEach(slot => slot.addEventListener("change", () => { updateSlots(); showError(dateError, ""); }));

  wizard.querySelectorAll("[data-charter-next]").forEach(button => {
    button.addEventListener("click", () => {
      if (activeStep === 0 && !hasBookableSelection()) {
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
    if (activeStep !== 2) {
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
  const initialStep = wizard.dataset.initialStep === "3" ? 2 : 0;
  wizard.hidden = false;
  showStep(initialStep, false);
  if (initialStep === 2) {
    wizard.querySelector("[data-server-error]")?.focus();
    if (dateInput.value) loadMonth();
  }
})();
