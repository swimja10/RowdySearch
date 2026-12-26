import type { College, Department } from "../data/colleges.ts";

// The Subjects menu in the header: colleges on the left, and the subjects of the one you point at
// on the right. The markup is in components/Header.astro. Without this script, or if the download
// fails, "Subjects" is still a plain link to the page that lists the same things.
//
// It opens by pointing at "Subjects" with a mouse, or with the arrow button next to it (keyboard
// and touch). In the menu, the Right arrow key goes from a college to its subjects, and Left goes
// back.

const MENU_FILE = "/subjects-menu.json";

// Moving from "Subjects" down to the menu can leave both for a moment, so closing waits this long.
const CLOSE_AFTER_MS = 200;
// Moving across to the subjects can cross other colleges on the way. A college has to be pointed
// at for this long before it takes over.
const SWITCH_AFTER_MS = 70;

const COLLEGE_STYLE =
  "block rounded-md px-3 py-2 text-zinc-300 outline-none focus-visible:ring-2 focus-visible:ring-orange-500";
const ACTIVE_COLLEGE_STYLE = ["bg-zinc-700", "text-zinc-100"];
// A line of text is 26px tall (leading-6.5) and nothing adds to that, so a name that takes two lines
// takes exactly two rows, and the rows stay level from one column to the next.
const DEPARTMENT_STYLE = "mb-6.5 leading-6.5";
const SUBJECT_STYLE =
  "-mx-2 flex rounded-md px-2 outline-none hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-orange-500";

let download: Promise<College[]> | undefined;

function loadMenu(): Promise<College[]> {
  if (download === undefined) {
    download = fetch(MENU_FILE).then((response) => {
      if (!response.ok) throw new Error(`${MENU_FILE} answered ${response.status}`);
      return response.json();
    });
    // Forget a failed download, so the next try starts a new one.
    download.catch(() => {
      download = undefined;
    });
  }
  return download;
}

function setUp(trigger: HTMLElement, panel: HTMLElement) {
  // "!" tells TypeScript these are never null: Header.astro has all three.
  const button = trigger.querySelector("button")!;
  const collegeList = panel.querySelector<HTMLElement>("[data-colleges]")!;
  const subjectList = panel.querySelector<HTMLElement>("[data-college-subjects]")!;
  let wanted = false; // open, or about to be once the download arrives
  let closeTimer: ReturnType<typeof setTimeout> | undefined;
  let switchTimer: ReturnType<typeof setTimeout> | undefined;

  async function open() {
    clearTimeout(closeTimer);
    wanted = true;
    try {
      const colleges = await loadMenu();
      if (!wanted) return;
      if (collegeList.childElementCount === 0) drawColleges(colleges);
      panel.hidden = false;
      button.setAttribute("aria-expanded", "true");
    } catch {
      wanted = false; // the link still works
    }
  }

  function close() {
    clearTimeout(closeTimer);
    clearTimeout(switchTimer);
    wanted = false;
    panel.hidden = true;
    button.setAttribute("aria-expanded", "false");
  }

  function drawColleges(colleges: College[]) {
    for (const college of colleges) {
      const link = document.createElement("a");
      link.href = `/subjects/#${college.slug}`;
      link.className = COLLEGE_STYLE;
      link.textContent = college.name;
      link.addEventListener("focus", () => show(college, link));
      link.addEventListener("pointerenter", () => {
        clearTimeout(switchTimer);
        switchTimer = setTimeout(() => show(college, link), SWITCH_AFTER_MS);
      });
      link.addEventListener("pointerleave", () => clearTimeout(switchTimer));
      const item = document.createElement("li");
      item.append(link);
      collegeList.append(item);
    }
    show(colleges[0], collegeList.querySelector("a")!);
  }

  function show(college: College, link: HTMLAnchorElement) {
    for (const other of collegeList.querySelectorAll("a")) {
      other.classList.remove(...ACTIVE_COLLEGE_STYLE);
      other.removeAttribute("data-active");
    }
    link.classList.add(...ACTIVE_COLLEGE_STYLE);
    link.dataset.active = "";
    subjectList.replaceChildren(...splitIntoColumns(college.departments).map(drawColumn));
  }

  button.hidden = false;
  button.addEventListener("click", () => {
    if (panel.hidden) open();
    else close();
  });

  for (const part of [trigger, panel]) {
    part.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") open();
    });
    part.addEventListener("pointerleave", (event) => {
      if (event.pointerType !== "mouse") return;
      clearTimeout(closeTimer);
      closeTimer = setTimeout(close, CLOSE_AFTER_MS);
    });
    part.addEventListener("focusout", (event) => {
      const next = event.relatedTarget;
      if (next instanceof Node && !trigger.contains(next) && !panel.contains(next)) close();
    });
  }

  panel.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight" && collegeList.contains(document.activeElement)) {
      event.preventDefault();
      subjectList.querySelector("a")?.focus();
    } else if (event.key === "ArrowLeft" && subjectList.contains(document.activeElement)) {
      event.preventDefault();
      collegeList.querySelector<HTMLElement>("[data-active]")?.focus();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || panel.hidden) return;
    const focusWasInside = panel.contains(document.activeElement);
    close();
    if (focusWasInside) button.focus();
  });
  document.addEventListener("pointerdown", (event) => {
    const target = event.target as Node;
    if (!panel.hidden && !trigger.contains(target) && !panel.contains(target)) close();
  });
  // The browser can bring a page back from memory (Back) just as it was left, menu open.
  window.addEventListener("pagehide", close);
}

// Splits the departments into three columns, still in alphabetical order, that are as close to the
// same height as they can be. It tries every pair of places to split. Squaring the heights makes one
// tall column cost more than two medium ones.
function splitIntoColumns(departments: Department[]): Department[][] {
  let best: Department[][] = [departments];
  let lowestCost = Infinity;
  for (let first = 1; first <= departments.length; first++) {
    for (let second = first; second <= departments.length; second++) {
      const columns = [
        departments.slice(0, first),
        departments.slice(first, second),
        departments.slice(second),
      ];
      const cost = columns.reduce((total, column) => total + rowsIn(column) ** 2, 0);
      if (cost < lowestCost) {
        best = columns;
        lowestCost = cost;
      }
    }
  }
  return best;
}

// How many rows a column takes: each department has its name, its subjects, and an empty row.
function rowsIn(column: Department[]): number {
  return column.reduce((rows, department) => rows + department.subjects.length + 2, 0);
}

function drawColumn(departments: Department[]): HTMLElement {
  const column = document.createElement("div");
  column.append(...departments.map(drawDepartment));
  return column;
}

// One department: its name on top, and its subjects under it.
function drawDepartment(department: Department): HTMLElement {
  const group = document.createElement("section");
  group.className = DEPARTMENT_STYLE;
  const heading = document.createElement("h3");
  heading.className = "font-semibold text-zinc-100";
  heading.textContent = department.name;
  group.append(heading);

  for (const subject of department.subjects) {
    const link = document.createElement("a");
    link.href = subject.url;
    link.className = SUBJECT_STYLE;
    const code = document.createElement("span");
    code.className = "w-12 shrink-0 text-orange-400";
    code.textContent = subject.code;
    const name = document.createElement("span");
    name.className = "text-zinc-300";
    name.textContent = subject.name ?? "";
    link.append(code, name);
    group.append(link);
  }
  return group;
}

const trigger = document.querySelector<HTMLElement>("[data-subjects-trigger]");
const panel = document.querySelector<HTMLElement>("[data-subjects-panel]");
if (trigger !== null && panel !== null) setUp(trigger, panel);
