# Decisões de design e tecnologia (versão 2.0)

## Visual
- **Ideia central: a prancha de comunicação** usada em CAA (comunicação alternativa). Cartões coloridos pela classe da palavra, um visor escuro onde a frase aparece e o amarelo de sinalização para tudo que pede atenção.
- **Cores das figuras: Chave de Fitzgerald modificada**, padrão em CAA (Proloquo2Go, TD Snap, ARASAAC): social rosa, ação verde, descrição azul, coisa laranja, lugar roxo, urgente vermelho. Ajuda a pessoa e quem a apoia a achar a figura mais rápido.
- **Pictogramas OpenMoji em SVG local** no lugar dos emojis do sistema: os emojis mudam de aparência em cada marca de celular e alguns (🫃, 🪶) não existem em Androids antigos, aparecendo como quadrado vazio. Próximo passo: avaliar os pictogramas do ARASAAC com fonoaudiólogos.
- **Fonte Atkinson Hyperlegible Next** (Braille Institute), feita para baixa visão, embutida no CSS para funcionar offline.
- **Contraste**: todos os pares de texto principais ficam entre 5,3:1 e 17:1 (conferido por script nos temas claro e escuro).
- **Tema escuro**: o pictograma fica numa placa clara, porque o traço do OpenMoji é preto.
- **Modo mesa**, **varredura**, **botões de 72 px** e **modo calmo** mantidos da versão anterior.

## Android
- **Capacitor 9** empacota o mesmo código web num APK. Motivo: um só código para site, pitch e app.
- A **WebView do Android não tem a Web Speech API** (nem voz nem reconhecimento). Por isso o APK usa plugins nativos: `@capacitor-community/text-to-speech`, `@capgo/capacitor-speech-recognition`, `@capacitor/haptics`, `@capacitor-community/keep-awake`, `@capacitor/filesystem`, `@capacitor/share`, `@capacitor/app`.
- O microfone do radar usa `getUserMedia` dentro da WebView; o Capacitor pede a permissão RECORD_AUDIO.
- APK gerado no GitHub Actions (não precisa de Android Studio). Chave de teste fixa no repositório para permitir atualizar sem desinstalar.

## Não feito (de propósito, nesta versão)
- Radar com a tela apagada (serviço em primeiro plano em Kotlin).
- Publicação na Play Store (exige chave própria, política de privacidade e conta de desenvolvedor).
- Teste com usuários reais.
