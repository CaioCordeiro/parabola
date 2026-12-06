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
Durante a rodada, **Pular** registra uma música pulada e **Não conheço** registra
uma música desconhecida; ambas usam o limite de pulos e aparecem separadamente
no resumo e nas estatísticas da partida.

As cartas incluem metadados, sem letras ou gravações. Verifique os direitos de
qualquer letra ou gravação antes de adicioná-la ao catálogo.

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

O APK não declara permissão de acesso à internet e desativa o backup Android
dos dados locais do jogo. O app usa somente os arquivos empacotados para jogar.
O build e a publicação do APK ainda usam a rede do GitHub Actions para baixar
dependências e ferramentas; isso acontece durante a compilação, não dentro do
app instalado. A versão web pode precisar da conexão com o mesmo site para
carregar ou atualizar os arquivos do app; depois de carregada, não envia dados
de jogo a serviços online. O service worker pode verificar atualizações no
mesmo site; essa verificação só baixa arquivos do app e não transmite dados
da partida.

## Contribuir

Cada commit deve deixar o projeto instalável, testável e executável; não inclua
estados intermediários com testes falhando ou build quebrado. Antes de criar um
commit, execute `npm ci` e `npm run check`. Mudanças de comportamento devem
incluir testes para o comportamento novo.

## Solução de problemas

- Se as dependências estiverem ausentes ou inconsistentes, execute `npm ci` novamente.
- Se a porta padrão estiver ocupada, execute `npm run dev -- --port 5174` e abra o endereço que o Vite informar.
- Use `node --version` e `npm --version` para conferir os requisitos acima.
