# ParabóLá

Jogo festivo de adivinhação musical, pensado primeiro para jogar offline em um único celular.

## Requisitos

- Node.js 22 LTS
- npm 10 ou mais recente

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

## Contribuir

Cada commit deve deixar o projeto instalável, testável e executável; não inclua
estados intermediários com testes falhando ou build quebrado. Antes de criar um
commit, execute `npm ci` e `npm run check`. Mudanças de comportamento devem
incluir testes para o comportamento novo.

## Solução de problemas

- Se as dependências estiverem ausentes ou inconsistentes, execute `npm ci` novamente.
- Se a porta padrão estiver ocupada, execute `npm run dev -- --port 5174` e abra o endereço que o Vite informar.
- Use `node --version` e `npm --version` para conferir os requisitos acima.
