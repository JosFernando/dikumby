# Dikumby: O Nascer do Sol

![Dikumby: O Nascer do Sol](capa.jpg)

Jogo de mundo aberto passado em Luanda. Joga-se no navegador, no computador ou no telemóvel, com amigos ou a solo.

**Jogar já, sem instalar nada: <https://dikumby.vercel.app>**

## Jogar no teu computador

Precisas do [Node.js](https://nodejs.org) ou do [Python 3](https://www.python.org), e do Chrome ou do Edge com a aceleração gráfica ligada.

```bash
git clone https://github.com/JosFernando/dikumby.git
cd dikumby
node servidor.mjs
```

Com Python, a última linha é `python servidor.py`. No Windows também podes fazer duplo clique em `Jogar.bat`.

O jogo abre em `http://127.0.0.1:8123`. Não é preciso `npm install` nem compilar: muda um ficheiro, recarrega a página e vês a diferença.

O botão laranja, **Jogar online**, liga-te à cidade da internet, onde estão as outras pessoas. **Jogar só** funciona sem internet.

### Com amigos na mesma rede Wi-Fi

```bash
node servidor.mjs --amigos
```

A janela mostra um endereço, um código de 4 algarismos e um código QR para abrir no telemóvel. Cabem 8 pessoas.

### Som

As músicas, os efeitos e as vozes da rádio foram feitos com a ElevenLabs e a licença não deixa partilhá-los à parte. Por isso não estão aqui: o jogo vai buscá-los a dikumby.vercel.app quando são precisos. Sem internet, joga-se sem som.

## Teclas principais

| Tecla | O que faz |
|---|---|
| `W` `A` `S` `D` | andar ou conduzir |
| Rato | olhar em volta |
| `Shift` | correr; ao volante, nitro |
| `Espaço` | saltar; ao volante, travão de mão |
| `E` | usar o que está perto: conversar, comprar, sentar, entrar em casa |
| `F` | entrar e sair de um veículo |
| `B` | telemóvel, com a lista do que há para fazer |
| `M` | mapa |
| `K` | quem está na cidade e o que está a acontecer |
| `P` ou `Esc` | pausa e definições |

No telemóvel aparecem botões no ecrã. As outras teclas e a explicação de tudo o que há no jogo estão em [LEIA-ME.txt](LEIA-ME.txt).

## O que está em cada pasta

| Pasta ou ficheiro | O que tem |
|---|---|
| `js/` | o jogo, em módulos JavaScript |
| `css/` | o aspecto dos menus e do ecrã |
| `assets/` | figuras, texturas e letras |
| `vendor/` | Three.js e Rapier |
| `index.html` | a página; `computador.html` e `telemovel-jogo.html` saem dela com `node ferramentas/versoes.mjs` |
| `servidor.mjs`, `servidor.py` | servidor local, sem dependências |

O programa que faz funcionar as cidades da internet não está neste repositório.

## Créditos

- Mapa desenhado a partir de dados do [OpenStreetMap](https://www.openstreetmap.org/copyright), © colaboradores do OpenStreetMap (ODbL).
- Figuras adaptadas da [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (MIT).
- Superfícies da [Poly Haven](https://polyhaven.com/license) (CC0).
- [Three.js](https://threejs.org) (MIT) e [Rapier](https://rapier.rs) (Apache 2.0).

Os textos das licenças estão em [assets/LICENCAS.txt](assets/LICENCAS.txt) e na pasta `vendor/`. As marcas de carros, os partidos e as pessoas do jogo são inventados.
