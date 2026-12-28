// A steel wire: a line round it, the steel, and a glint along its top. Steel is a material, so at
// night it only dims, and the line round it stays dark. It draws the small safety pins on the Stats
// page's race bibs (statsBibPin in app.js). `k` is the class prefix its three strokes take, `w` the
// wire's width, and `edge` how much wider the line round it is.
const pf = (v) => +(+v).toFixed(2);
export function pinWire(d, w, k, edge = 2.6) {
  return `<path class="${k}-w-o" d="${d}" style="stroke-width:${pf(w + edge)}"/><path class="${k}-w" d="${d}" style="stroke-width:${pf(w)}"/>` +
    `<path class="${k}-w-h" d="${d}" style="stroke-width:${pf(w * 0.34)}" transform="translate(0 -${pf(w * 0.28)})"/>`;
}
