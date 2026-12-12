# ParabóLá

Jogo festivo de adivinhação musical, pensado primeiro para jogar offline em um único celular.

## Requisitos

- Node.js 22 LTS
- npm 10 ou mais recente
- Para gerar APK localmente: JDK 17 e Android SDK (API 35 e Build Tools 35.0.0)

Use a versão indicada em `.nvmrc`. Com `nvm`, instale e selecione-a com:

```sh
nvm install
nvm use
```

Se não usa `nvm`, instale Node.js 22 LTS pelo site oficial: <https://nodejs.org/>.

Neste workspace, Node.js está instalado no diretório do usuário. Se `node` não
estiver no `PATH` do terminal, habilite-o para a sessão:

```sh
export PATH="$HOME/.local/node-v22.22.1/bin:$PATH"
```

## Rodar localmente

Na primeira execução, instale as dependências a partir do lockfile:

```sh
npm ci
```

Inicie o servidor de desenvolvimento:

```sh
npm run dev
```

Abra no navegador o endereço informado pelo Vite (por padrão, <http://localhost:5173>).

## Catálogo inicial

Os pacotes são incluídos no app para uso offline: **Manguebeat & Recife** e
**Clássicos em domínio público**, com dez músicas cada. Durante a rodada, o
cantarolador vê apenas o título da música e o compositor. O app não toca música
nem efeitos sonoros e não inicia buscas; jogadores podem pesquisar por conta
própria, se quiserem.
Durante a rodada, **Pular** vale +0,5 ponto e usa o limite de pulos (4 por padrão);
**Não conheço** vale 0 e não tem limite. As duas opções aparecem separadamente no
resumo e nas estatísticas. A partida pode ser encerrada a qualquer momento; se
houver uma rodada em andamento ou aguardando confirmação, seus pontos são
contabilizados antes de mostrar a classificação final.
O estado da partida é salvo localmente; ao recarregar a página, o app reabre a
tela correspondente ao estado salvo para continuar o jogo.

As cartas incluem metadados, sem letras ou gravações. Verifique os direitos de
qualquer letra ou gravação antes de adicioná-la ao catálogo.

## Pool opcional do YouTube

No lobby, o grupo pode adicionar links de vídeos individuais e informar título,
compositor, dificuldade e o início do trecho em segundos para montar um pool
personalizado da partida. Todas as amostras têm duração fixa de
5 segundos; o fim é calculado automaticamente a partir do início. Marque
**Samples do YouTube** na criação da partida para carregar automaticamente o
player oficial antes de cada música com vídeo vinculado. O título e compositor
continuam visíveis. Links de
playlists ainda não são importados; para usar músicas de uma playlist, adicione os vídeos
individualmente. O app guarda o ID do vídeo e os dados informados, mas não baixa
nem copia áudio ou vídeo. Não é necessário entrar em uma conta ou configurar
chave de API.

Os dois pacotes predefinidos incluem links de vídeos do YouTube para cada música.
Para ver o player durante a partida, marque **Samples do YouTube** no lobby. Também
é possível criar um pool próprio com links individuais; se uma música não tiver
link, a rodada informa isso em vez de mostrar um player vazio. As gravações são
mantidas no YouTube e dependem da disponibilidade e das configurações de cada vídeo.
Partidas salvas são atualizadas ao abrir para usar os metadados e links atuais dos
pacotes predefinidos, preservando o progresso.

Use **Salvar pacote reutilizável** para manter um pool com nome no armazenamento
local do dispositivo. O pacote e os tempos dos samples ficam disponíveis em
partidas futuras nesse mesmo dispositivo; não são sincronizados nem enviados a
um servidor.

O player aparece com seus controles e exige conexão à internet quando a opção
está marcada e a música tem um vídeo vinculado. Ao carregá-lo, o dispositivo se
conecta ao YouTube, que pode receber dados como IP e informações do player
conforme suas políticas. O recurso é opcional; com a opção desmarcada, nenhuma
amostra é carregada e as cartas locais funcionam offline. Veja os
[Termos de Serviço das APIs do YouTube](https://developers.google.com/youtube/terms/api-services-terms-of-service)
e as [políticas para desenvolvedores](https://developers.google.com/youtube/terms/developer-policies).
Consulte também os [Termos do YouTube](https://www.youtube.com/t/terms) e a
[Política de Privacidade do Google](https://policies.google.com/privacy).

## Verificações

```sh
npm test       # testes unitários
npm run typecheck
npm run build  # typecheck e build de produção
npm run check  # executa testes, typecheck e build
npm run test:e2e # testes de fluxo no Chromium (requer navegador Playwright)
npm run preview
```

Na primeira execução dos testes de navegador, instale o Chromium do Playwright:

```sh
npx playwright install chromium
```

O teste E2E gera o build de produção e inicia o preview automaticamente para
validar também o service worker e o uso offline. Em ambientes Linux de CI,
instale também as dependências do navegador com `npx playwright install --with-deps chromium`.

## Gerar APK Android

Instale JDK 17 e Android SDK Platform 35 / Build Tools 35.0.0. Configure
`ANDROID_HOME` ou `ANDROID_SDK_ROOT` para o diretório do SDK e aceite as
licenças com `sdkmanager --licenses`. Depois, gere o APK de depuração:

```sh
npm ci
npm run android:apk
```

O arquivo instalável fica em
`android/app/build/outputs/apk/debug/app-debug.apk`. Para abrir o projeto no
Android Studio, execute `npm run android:sync` e abra a pasta `android/`.

## Publicar APK no GitHub

Cada tag `v*` executa os testes web e Android e cria um GitHub Release anexando
o APK. Por exemplo:

```sh
git tag v0.1.0
git push origin v0.1.0
```

O APK publicado é assinado com a chave de depuração do runner e serve para
testes e instalação manual (talvez seja necessário permitir instalações da
fonte usada para baixar o arquivo). Como essa chave é temporária, APKs de
execuções diferentes não podem atualizar uns aos outros: desinstale a versão
anterior antes de instalar uma nova. Para releases com atualização sobre a
versão anterior, configure uma chave Android persistente e os segredos do
GitHub Actions antes de habilitar assinatura de release. Nunca versione uma
chave privada ou senha no repositório.

O APK permite acesso à internet para o player oficial do YouTube, mas desativa o
backup Android dos dados locais do jogo. A partida e os pacotes internos
continuam locais; nenhuma música ou ação do jogo é enviada a um backend do
ParabóLá. O build e a publicação do APK também usam a rede do GitHub Actions
para baixar dependências e ferramentas. A versão web pode verificar atualizações
no mesmo site de hospedagem.

## Contribuir

Cada commit deve deixar o projeto instalável, testável e executável; não inclua
estados intermediários com testes falhando ou build quebrado. Antes de criar um
commit, execute `npm ci` e `npm run check`. Mudanças de comportamento devem
incluir testes para o comportamento novo.

## Solução de problemas

- Se as dependências estiverem ausentes ou inconsistentes, execute `npm ci` novamente.
- Se a porta padrão estiver ocupada, execute `npm run dev -- --port 5174` e abra o endereço que o Vite informar.
- Use `node --version` e `npm --version` para conferir os requisitos acima.
