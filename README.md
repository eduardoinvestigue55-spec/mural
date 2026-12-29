# Mural

App web instalável para iPhone: colagem, efeitos de um toque e bronzeado só na pele.
As fotos são processadas no aparelho; não há servidor nem envio de imagem.

- `docs/`: o app inteiro, publicado pelo GitHub Pages (arquivos estáticos, sem etapa de compilação).
- `servidor/servidor.cs`: só para testar no PC: `dotnet run servidor/servidor.cs`, depois http://127.0.0.1:8123

## Partes
- `js/colagem.js`: gera os modelos para 1 a 12 fotos e ordena pelos que menos cortam.
- `js/efeitos.js`: a lista de efeitos. Cada um mede a foto e decide os ajustes.
- `js/motor.js`: desenha efeitos e bronzeado na placa de vídeo (WebGL2).
- `js/pele.js`: acha a pele, separa as partes do corpo, pincel, toque, voltar e avançar.
- `js/rosto.js`: acha os rostos; opções de retoque, maquiagem, cabelo e brincadeiras.
- `js/fotos.js`: abre e salva no tamanho original (até 24 MP), em Display P3 quando o aparelho aceita, e leva data e câmera sem a localização.

## Cuidados
- MediaPipe preso na versão 0.10.21: a 1.5.0 tem endereço de registro de uso do Google. Conferir antes de atualizar.
- A IA fica em `docs/ia/`. A regra de segurança (CSP) no `index.html` só deixa o app falar com o próprio site.
- Ao mudar qualquer arquivo em `docs/`, aumentar `VERSAO` em `sw.js` (e `IA` se mudar `docs/ia/`), senão o iPhone segue com a versão guardada.
- Para instalar e compartilhar no iPhone, o endereço precisa ser HTTPS.
