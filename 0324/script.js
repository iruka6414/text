const monthLabel = document.getElementById("monthLabel");
const calendarGrid = document.getElementById("calendarGrid");
const selectedDateLabel = document.getElementById("selectedDateLabel");
const eventList = document.getElementById("eventList");
const addEventBtn = document.getElementById("addEventBtn");
const prevMonthBtn = document.getElementById("prevMonthBtn");
const nextMonthBtn = document.getElementById("nextMonthBtn");

const eventModal = document.getElementById("eventModal");
const modalTitle = document.getElementById("modalTitle");
const closeModalBtn = document.getElementById("closeModalBtn");
const cancelFormBtn = document.getElementById("cancelFormBtn");
const eventForm = document.getElementById("eventForm");

const eventIdInput = document.getElementById("eventIdInput");
const titleInput = document.getElementById("titleInput");
const startTimeInput = document.getElementById("startTimeInput");
const endTimeInput = document.getElementById("endTimeInput");
const locationInput = document.getElementById("locationInput");
const noteInput = document.getElementById("noteInput");

const STORAGE_KEY = "calendar_events_v1";
const solarTermCache = {};

const FIXED_HOLIDAYS = {
  "01-01": "元旦",
  "02-28": "和平紀念日",
  "04-04": "兒童節",
  "04-05": "清明節",
  "05-01": "勞動節",
  "10-10": "國慶日"
};

// 農曆節日每年對照（可再擴充）
const LUNAR_HOLIDAYS_BY_YEAR = {
  2026: {
    "02-16": "除夕",
    "02-17": "春節",
    "02-18": "春節初二",
    "06-19": "端午節",
    "09-25": "中秋節"
  },
  2027: {
    "02-05": "除夕",
    "02-06": "春節",
    "02-07": "春節初二",
    "06-09": "端午節",
    "09-15": "中秋節"
  },
  2028: {
    "01-25": "除夕",
    "01-26": "春節",
    "01-27": "春節初二",
    "05-28": "端午節",
    "10-03": "中秋節"
  }
};

const today = stripTime(new Date());
let currentMonth = new Date(today.getFullYear(), today.getMonth(), 1);
let selectedDate = null;
let eventsByDate = loadEvents();

function stripTime(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function pad2(value) {
  return String(value).padStart(2, "0");
}

function formatDateKey(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function formatMonthDay(date) {
  return `${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function getMonthLabel(date) {
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月`;
}

function formatDisplayDate(date) {
  const weekNames = ["日", "一", "二", "三", "四", "五", "六"];
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日（${weekNames[date.getDay()]}）`;
}

function loadEvents() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (error) {
    return {};
  }
}

function saveEvents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(eventsByDate));
}

function getEventsByDate(date) {
  const key = formatDateKey(date);
  const list = eventsByDate[key] || [];
  return [...list].sort((a, b) => a.startTime.localeCompare(b.startTime));
}

function getSolarTermDay(year, index) {
  const C20 = [6.11, 20.84, 4.6295, 19.4599, 6.3826, 21.4155, 5.59, 20.888, 6.318, 21.86, 6.5, 22.2, 7.928, 23.65, 8.35, 23.95, 8.44, 23.822, 9.098, 24.218, 8.218, 23.08, 7.9, 22.6];
  const C21 = [5.4055, 20.12, 3.87, 18.73, 5.63, 20.646, 4.81, 20.1, 5.52, 21.04, 5.678, 21.37, 7.108, 22.83, 7.5, 23.13, 7.646, 23.042, 8.318, 23.438, 7.438, 22.36, 7.18, 21.94];
  const C = year >= 2000 ? C21 : C20;
  return Math.floor((year % 100) * 0.2422 + C[index]) - Math.floor((year % 100 - 1) / 4);
}

function getSolarTermsForYear(year) {
  if (solarTermCache[year]) return solarTermCache[year];

  const names = [
    "小寒", "大寒", "立春", "雨水", "驚蟄", "春分",
    "清明", "穀雨", "立夏", "小滿", "芒種", "夏至",
    "小暑", "大暑", "立秋", "處暑", "白露", "秋分",
    "寒露", "霜降", "立冬", "小雪", "大雪", "冬至"
  ];
  const result = {};

  for (let i = 0; i < 24; i += 1) {
    const month = Math.floor(i / 2) + 1;
    const day = getSolarTermDay(year, i);
    const key = `${pad2(month)}-${pad2(day)}`;
    result[key] = names[i];
  }

  solarTermCache[year] = result;
  return result;
}

function getDateTags(date) {
  const tags = [];
  const year = date.getFullYear();
  const md = formatMonthDay(date);

  if (FIXED_HOLIDAYS[md]) {
    tags.push(FIXED_HOLIDAYS[md]);
  }

  const lunarMap = LUNAR_HOLIDAYS_BY_YEAR[year];
  if (lunarMap && lunarMap[md]) {
    tags.push(lunarMap[md]);
  }

  const solarTerms = getSolarTermsForYear(year);
  if (solarTerms[md]) {
    tags.push(solarTerms[md]);
  }

  return tags;
}

function renderCalendar() {
  monthLabel.textContent = getMonthLabel(currentMonth);
  calendarGrid.innerHTML = "";

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDay = new Date(year, month, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const totalCells = 42;
  for (let i = 0; i < totalCells; i += 1) {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "day-cell";

    let cellDate;
    if (i < startWeekday) {
      const day = daysInPrevMonth - (startWeekday - i - 1);
      cellDate = new Date(year, month - 1, day);
      cell.classList.add("outside");
    } else if (i >= startWeekday + daysInMonth) {
      const day = i - (startWeekday + daysInMonth) + 1;
      cellDate = new Date(year, month + 1, day);
      cell.classList.add("outside");
    } else {
      const day = i - startWeekday + 1;
      cellDate = new Date(year, month, day);
    }

    const dateKey = formatDateKey(cellDate);
    const eventCount = (eventsByDate[dateKey] || []).length;
    const tags = getDateTags(cellDate);

    if (formatDateKey(cellDate) === formatDateKey(today)) {
      cell.classList.add("today");
    }
    if (selectedDate && formatDateKey(cellDate) === formatDateKey(selectedDate)) {
      cell.classList.add("selected");
    }
    if (tags.length || cellDate.getDay() === 0 || cellDate.getDay() === 6) {
      cell.classList.add("holiday-cell");
    }

    const dayNum = document.createElement("span");
    dayNum.className = "day-number";
    dayNum.textContent = String(cellDate.getDate());
    cell.appendChild(dayNum);

    const dots = document.createElement("div");
    dots.className = "event-dot-list";
    const dotAmount = Math.min(eventCount, 4);
    for (let j = 0; j < dotAmount; j += 1) {
      const dot = document.createElement("span");
      dot.className = "event-dot";
      dots.appendChild(dot);
    }
    cell.appendChild(dots);

    if (tags.length) {
      const tagWrap = document.createElement("div");
      tagWrap.className = "holiday-tag-list";

      tags.slice(0, 2).forEach((tag) => {
        const badge = document.createElement("span");
        badge.className = "holiday-tag";
        badge.textContent = tag;
        tagWrap.appendChild(badge);
      });

      cell.appendChild(tagWrap);
    }

    cell.addEventListener("click", () => {
      selectedDate = stripTime(cellDate);
      if (
        selectedDate.getFullYear() !== currentMonth.getFullYear() ||
        selectedDate.getMonth() !== currentMonth.getMonth()
      ) {
        currentMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
      }
      renderAll();
    });

    calendarGrid.appendChild(cell);
  }
}

function renderEventDetails() {
  if (!selectedDate) {
    selectedDateLabel.textContent = "請選擇日期";
    eventList.classList.add("empty");
    eventList.innerHTML = "<p>尚未選擇日期</p>";
    addEventBtn.disabled = true;
    return;
  }

  selectedDateLabel.textContent = formatDisplayDate(selectedDate);
  addEventBtn.disabled = false;

  const events = getEventsByDate(selectedDate);
  if (!events.length) {
    eventList.classList.add("empty");
    eventList.innerHTML = "<p>此日期尚無行程</p>";
    return;
  }

  eventList.classList.remove("empty");
  eventList.innerHTML = "";

  events.forEach((event) => {
    const item = document.createElement("article");
    item.className = "event-item";

    const header = document.createElement("div");
    header.className = "event-item-header";

    const title = document.createElement("h4");
    title.className = "event-title";
    title.textContent = event.title;
    header.appendChild(title);

    const actions = document.createElement("div");
    actions.className = "event-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-secondary";
    editBtn.textContent = "編輯";
    editBtn.addEventListener("click", () => openModal("edit", event));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-danger";
    deleteBtn.textContent = "刪除";
    deleteBtn.addEventListener("click", () => deleteEvent(event.id));

    actions.append(editBtn, deleteBtn);
    header.appendChild(actions);

    const time = document.createElement("p");
    time.className = "event-time";
    time.textContent = `${event.startTime} - ${event.endTime}`;

    const location = document.createElement("p");
    location.className = "event-meta";
    location.textContent = event.location ? `地點：${event.location}` : "地點：未填寫";

    const note = document.createElement("p");
    note.className = "event-meta";
    note.textContent = event.note ? `備註：${event.note}` : "備註：無";

    item.append(header, time, location, note);
    eventList.appendChild(item);
  });
}

function renderAll() {
  renderCalendar();
  renderEventDetails();
}

function openModal(mode, event = null) {
  if (!selectedDate) return;

  modalTitle.textContent = mode === "edit" ? "編輯行程" : "新增行程";
  eventIdInput.value = event ? event.id : "";
  titleInput.value = event ? event.title : "";
  startTimeInput.value = event ? event.startTime : "09:00";
  endTimeInput.value = event ? event.endTime : "10:00";
  locationInput.value = event ? event.location : "";
  noteInput.value = event ? event.note : "";

  eventModal.classList.remove("hidden");
}

function closeModal() {
  eventModal.classList.add("hidden");
  eventForm.reset();
  eventIdInput.value = "";
}

function validateTimeRange(startTime, endTime) {
  return startTime < endTime;
}

function upsertEvent(formData, isEdit) {
  if (!selectedDate) return;

  const key = formatDateKey(selectedDate);
  const existing = eventsByDate[key] || [];

  if (isEdit) {
    let found = false;
    eventsByDate[key] = existing.map((event) => {
      if (event.id === formData.id) {
        found = true;
        return formData;
      }
      return event;
    });
    if (!found) {
      eventsByDate[key] = [...existing, formData];
    }
  } else {
    eventsByDate[key] = [...existing, formData];
  }
  saveEvents();
}

function deleteEvent(eventId) {
  if (!selectedDate) return;
  const confirmed = window.confirm("確定要刪除此行程嗎？");
  if (!confirmed) return;

  const key = formatDateKey(selectedDate);
  const list = eventsByDate[key] || [];
  eventsByDate[key] = list.filter((event) => event.id !== eventId);
  if (!eventsByDate[key].length) {
    delete eventsByDate[key];
  }
  saveEvents();
  renderAll();
}

prevMonthBtn.addEventListener("click", () => {
  currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
  renderAll();
});

nextMonthBtn.addEventListener("click", () => {
  currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1);
  renderAll();
});

addEventBtn.addEventListener("click", () => openModal("create"));
closeModalBtn.addEventListener("click", closeModal);
cancelFormBtn.addEventListener("click", closeModal);

eventModal.addEventListener("click", (event) => {
  if (event.target === eventModal) {
    closeModal();
  }
});

eventForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!selectedDate) return;

  const title = titleInput.value.trim();
  const startTime = startTimeInput.value;
  const endTime = endTimeInput.value;
  const location = locationInput.value.trim();
  const note = noteInput.value.trim();
  const editingId = eventIdInput.value.trim();
  const id = editingId || `ev_${Date.now()}`;

  if (!title) {
    window.alert("請輸入行程標題");
    return;
  }

  if (!validateTimeRange(startTime, endTime)) {
    window.alert("結束時間需晚於開始時間");
    return;
  }

  upsertEvent({ id, title, startTime, endTime, location, note }, Boolean(editingId));
  closeModal();
  renderAll();
});

renderAll();
