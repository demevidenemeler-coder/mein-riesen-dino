// Ältere Tablets (Browser-Teil vor Version 99) kennen roundRect noch nicht: hier nachgereicht, runde Ecken inklusive
const p = CanvasRenderingContext2D.prototype;
if (!p.roundRect) p.roundRect = function (x, y, b, h, r = 0) {
  const e = Math.min(+(Array.isArray(r) ? r[0] : r) || 0, b / 2, h / 2);
  this.moveTo(x + e, y); this.arcTo(x + b, y, x + b, y + h, e); this.arcTo(x + b, y + h, x, y + h, e); this.arcTo(x, y + h, x, y, e); this.arcTo(x, y, x + b, y, e); this.closePath();
};
