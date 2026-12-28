// Math.hypot aguenta números disparatados sem perder uma casa e por isso é umas 17 vezes mais lenta do que uma raiz quadrada; além disso, cada
// navegador pode dar o último algarismo à sua maneira. O jogo mede distâncias milhares de vezes por fotograma, sempre dentro da mesma cidade:
// chega-lhe a raiz, que é igual em todo o lado. Tem de ser o primeiro ficheiro a entrar, para todos os outros a apanharem já trocada
Math.hypot = (a = 0, b = 0, c = 0, d = 0) => Math.sqrt(a * a + b * b + c * c + d * d);
