// Математика, которая даёт одинаковый результат во всех браузерах.
// Нужна, чтобы матч у всех игроков комнаты шёл секунда в секунду одинаково.
(function (root) {
  const PI = 3.141592653589793, TAU = 6.283185307179586, LN2 = 0.6931471805599453, P2 = [1]; for (let i = 1; i < 64; i++) P2[i] = P2[i - 1] * 2;
  function sin(x) { x -= Math.floor(x / TAU + .5) * TAU; if (x > PI / 2) x = PI - x; else if (x < -PI / 2) x = -PI - x; const q = x * x; return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110 * (1 - q / 156)))))); }
  const cos = x => sin(x + PI / 2);
  function exp(x) { if (x < -40) return 0; const k = Math.floor(x / LN2 + .5), r = x - k * LN2; let s = 1; for (let i = 13; i > 0; i--) s = 1 + s * r / i; return k >= 0 ? s * P2[k > 63 ? 63 : k] : s / P2[-k]; }
  function log(x) { let k = 0; while (x > 1.5) { x /= 2; k++; } while (x < .75) { x *= 2; k--; } const y = (x - 1) / (x + 1), q = y * y; let s = 0; for (let i = 21; i > 0; i -= 2) s = s * q + 1 / i; return 2 * y * s + k * LN2; }
  const pow = (a, b) => a <= 0 ? 0 : exp(b * log(a)), hypot = (a, b) => Math.sqrt(a * a + b * b);
  const DM = { sin, cos, exp, log, pow, hypot }; if (typeof module !== 'undefined' && module.exports) module.exports = DM; else root.DM = DM;
})(typeof globalThis !== 'undefined' ? globalThis : this);
