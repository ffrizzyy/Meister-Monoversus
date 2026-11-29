const progressBars = new Map<string, HTMLElement>();

function root(): HTMLElement {
  let element = document.getElementById("game-a11y");
  if (!element) {
    element = document.createElement("div");
    element.id = "game-a11y";
    element.className = "sr-only";
    document.body.append(element);
  }
  return element;
}

export function setProgress(id: string, label: string, value: number, max: number, visible = true): void {
  let element = progressBars.get(id);
  if (!element) {
    element = document.createElement("div");
    element.id = id;
    element.setAttribute("role", "progressbar");
    root().append(element);
    progressBars.set(id, element);
  }
  const roundedValue = Math.max(0, Math.round(value));
  const roundedMax = Math.max(1, Math.round(max));
  if (element.getAttribute("aria-label") !== label) element.setAttribute("aria-label", label);
  if (element.getAttribute("aria-valuenow") !== String(roundedValue)) {
    element.setAttribute("aria-valuenow", String(Math.min(roundedValue, roundedMax)));
  }
  if (element.getAttribute("aria-valuemin") !== "0") element.setAttribute("aria-valuemin", "0");
  if (element.getAttribute("aria-valuemax") !== String(roundedMax)) element.setAttribute("aria-valuemax", String(roundedMax));
  element.hidden = !visible;
}

export function announceStatus(message: string): void {
  const element = root();
  const live = document.getElementById("game-announcement");
  if (!live) {
    const status = document.createElement("p");
    status.id = "game-announcement";
    status.setAttribute("aria-live", "polite");
    element.append(status);
  }
  const status = document.getElementById("game-announcement");
  if (status) status.textContent = message;
}
