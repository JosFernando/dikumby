// O relógio da cidade: quantos segundos dura cada hora. Das 8 às 18 horas o tempo anda devagar (35 minutos de dia claro), a madrugada passa
// depressa e o serão dá para sair à noite. Um dia inteiro são 50 minutos. Fica à parte do céu para o painel também saber que horas são lá dentro
const DURA = [[0, 40], [2, 24], [4.6, 24], [5.8, 70], [7.6, 210], [17.6, 210], [18.6, 90], [20, 60], [23, 60], [24, 40]];
const troco = h => { let k = 1; while (k < DURA.length - 1 && h > DURA[k][0]) k++; return k; };
export const duraHora = h => { const k = troco(h), [a, p] = DURA[k - 1], [b, q] = DURA[k]; return p + (q - p) * Math.min(1, Math.max(0, (h - a) / (b - a))); };
// Quantos segundos passaram desde a meia-noite até à hora h, e ao contrário: que horas são ao fim de tantos segundos do dia
const SOMA = DURA.map(() => 0); for (let k = 1; k < DURA.length; k++) SOMA[k] = SOMA[k - 1] + (DURA[k - 1][1] + DURA[k][1]) / 2 * (DURA[k][0] - DURA[k - 1][0]);
export const DIA_SEG = SOMA[SOMA.length - 1];
export const segDe = h => { const k = troco(h), [a, p] = DURA[k - 1], [b, q] = DURA[k], x = h - a; return SOMA[k - 1] + p * x + (q - p) / (b - a) * x * x / 2; };
export const horaDe = s => { let k = 1; while (k < SOMA.length - 1 && s > SOMA[k]) k++; const [a, p] = DURA[k - 1], [b, q] = DURA[k], m = (q - p) / (b - a), r = s - SOMA[k - 1]; return a + (Math.abs(m) < 1e-9 ? r / p : (Math.sqrt(p * p + 2 * m * r) - p) / m); };
