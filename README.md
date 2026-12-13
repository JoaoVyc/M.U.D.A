# MUDA Hub

Tecnologia assistiva gratuita e de código aberto para quem não fala, não ouve bem, tem afasia ou mobilidade reduzida. Reúne fala por texto e por figuras, legenda ao vivo, radar de sons, aviso quando chamam seu nome e cartão de emergência (SOS).

Funciona **sem internet**, no navegador ou como **aplicativo Android (APK)**.

- Site e pitch: `https://joaovyc.github.io/M.U.D.A/` (app em `index.html`, apresentação em `pitch.html`)
- APK: `https://github.com/JoaoVyc/M.U.D.A/releases/latest` → baixe `MUDA-Hub.apk`

Projeto acadêmico do UniSenaiPR (Matheus Sobolewski Torquato, João Vyctor Caldas de Souza e Kauê Gustavo Fagundes Brasil). **Ainda não foi testado com usuários.**

## Instalar no celular (Android)

1. No celular, abra a página de Releases acima e baixe `MUDA-Hub.apk`.
2. Abra o arquivo. O Android pede para permitir "instalar apps desconhecidos" para o navegador ou o gerenciador de arquivos: permita.
3. Na primeira vez que usar a legenda ou o radar, o app pede o microfone.

Para a legenda funcionar **sem internet**, baixe o português offline no aparelho: Configurações > Google > Reconhecimento de voz offline (o nome varia por fabricante). A voz que fala as frases usa o motor do Android; se não houver voz em português, o app avisa em Ajustes e abre a instalação.

O APK é assinado com uma **chave de teste** que está neste repositório (`android-keys/`). Isso permite instalar versões novas por cima das antigas, mas não serve para distribuição pública. Antes da Play Store ou de um projeto social com muitos aparelhos, gere uma chave própria e guarde-a fora do GitHub.

## O que funciona offline

| Função | Navegador | APK Android |
|---|---|---|
| Fala rápida, frases e figuras | Sim (após a 1ª visita) | Sim |
| Voz que fala a frase | Depende do navegador | Sim, motor de voz do Android |
| Legenda ao vivo | Não (Chrome envia o áudio ao Google) | Sim, com o pacote offline de português |
| Radar de sons | Sim | Sim, com a tela acesa |
| SOS (cartão, ligar, WhatsApp) | Sim; WhatsApp e mapa precisam de rede | Sim; WhatsApp e mapa precisam de rede |
| VLibras | Precisa de internet | Precisa de internet |

## Editar no VS Code

Não precisa instalar nada para mexer no visual e nos textos:

1. Abra a pasta no VS Code e instale a extensão **Live Server**.
2. Clique com o botão direito em `index.html` → **Open with Live Server**.

| Quer mudar | Arquivo |
|---|---|
| Frases da fala rápida e frases prontas | `js/data/phrases.js` |
| Figuras do quadro (texto, cor, pictograma) | `js/data/pictograms.js` |
| Cores, fonte, tamanhos | `css/tokens.css` |
| Roteiro das cenas do pitch | `js/modules/demo.js` |
| Textos da apresentação | `pitch.html` |

Os pictogramas ficam em `assets/pics/` e vêm do [OpenMoji](https://openmoji.org/) (CC BY-SA 4.0). Para trocar um, copie o SVG com o código do emoji para essa pasta e use o código no campo `pic`.

## Gerar o APK

**Pelo GitHub (recomendado):** cada envio para a branch `main` roda `.github/workflows/android.yml`, que gera o APK e publica em Releases. Não precisa de Android Studio.

**No seu computador:** precisa de Node 24+, JDK 21 e Android SDK.

```bash
npm install
npm run android:add      # só na primeira vez: cria a pasta android/ e aplica os ajustes
npm run android:apk      # gera android/app/build/outputs/apk/debug/app-debug.apk
```

## Como o app é feito

- HTML, CSS e JavaScript puro (módulos ES), sem framework e sem etapa de build para o site.
- O APK usa o [Capacitor](https://capacitorjs.com/): o mesmo código roda dentro do Android. A WebView do Android não tem a Web Speech API, então voz, reconhecimento de fala, vibração, tela acesa e compartilhamento usam plugins nativos (`js/core/native.js`).
- Fonte Atkinson Hyperlegible Next (Braille Institute), embutida em `css/fonts.css`.
- Cores das figuras pela Chave de Fitzgerald modificada, padrão em comunicação alternativa: social (rosa), ação (verde), como é (azul), coisa (laranja), lugar (roxo), urgente (vermelho).
- Dados só no aparelho (`localStorage`, prefixo `muda.`). Sem cadastro e sem servidor.

## Limites conhecidos

- O radar é heurístico e não foi validado em campo. Não substitui detector de fumaça.
- O radar não funciona com a tela apagada (exigiria um serviço em segundo plano no Android).
- Partes nativas (voz, legenda, vibração, compartilhar) foram testadas só com uma simulação no computador. Teste num celular real antes de apresentar.
- iPhone: só pelo navegador, sem legenda ao vivo.

## Licença

Código: MIT. Pictogramas: OpenMoji, CC BY-SA 4.0. Fonte: SIL Open Font License 1.1.
