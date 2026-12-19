// A classic window scrollbar reserves a strip outside the painted page. Even
// a transparent track there shows only the flat canvas colour. Put a native
// scrollbar over the desk instead, leaving the window in charge of scrolling.
function overlayScrollbar() {
  const root = document.documentElement;
  const bar = document.createElement("div");
  bar.className = "page-scrollbar";
  bar.setAttribute("aria-hidden", "true");
  bar.tabIndex = -1;
  const spacer = bar.appendChild(document.createElement("div"));
  document.body.append(bar);

  // Measure with overflow forced. Systems with overlay scrollbars already
  // paint the artwork right to the edge and need no second scroller.
  const width = bar.offsetWidth - bar.clientWidth;
  if (!width || getComputedStyle(bar).position !== "fixed") {
    bar.remove();
    return;
  }
  bar.style.width = width + "px";
  root.classList.add("overlay-scroll");

  // Ignore our own scroll events in both directions. Writing back on every
  // frame would interrupt smooth scrolling and native thumb drags.
  let last = 0, dragging = false;
  function followWindow() {
    if (dragging || window.scrollY === last) return;
    bar.scrollTop = window.scrollY;
    last = bar.scrollTop;
  }
  bar.addEventListener("scroll", () => {
    if (bar.hidden || bar.scrollTop === last) return;
    last = bar.scrollTop;
    window.scrollTo({ top: last, behavior: "instant" });
  });
  // The charm list measures rows as they come into view. Changing the
  // handle's length mid-drag moves it out from under the pointer.
  bar.addEventListener("mousedown", (event) => {
    event.preventDefault(); // Keep keyboard focus in the notebook.
    dragging = true;
  });
  function release() {
    if (!dragging) return;
    dragging = false;
    requestAnimationFrame(measure);
  }
  window.addEventListener("mouseup", release, true);
  window.addEventListener("blur", release);
  window.addEventListener("scroll", followWindow);

  function measure() {
    if (dragging) return;
    const height = root.scrollHeight;
    bar.hidden = height <= root.clientHeight;
    spacer.style.height = height + "px";
    root.style.setProperty("--page-scroll-width", bar.hidden ? "0px" : width + "px");
    bar.scrollTop = window.scrollY;
    last = bar.scrollTop;
  }
  const observer = new ResizeObserver(measure);
  observer.observe(root);
  observer.observe(document.body);
  // On the 404 page the sheet can grow beyond the fixed-height body.
  const sheet = document.querySelector(".nf main");
  if (sheet) observer.observe(sheet);
  window.addEventListener("resize", measure);
  measure();
}

if ("ResizeObserver" in window && matchMedia("(pointer: fine)").matches) overlayScrollbar();
