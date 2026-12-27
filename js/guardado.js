// O que fica guardado neste aparelho: as opções de cada versão do jogo e a gravação
export const KEY = 'mare-alta-luanda';
export const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* sem armazenamento */ } } };
