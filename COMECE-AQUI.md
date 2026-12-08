# PRII DOCES — painel separado (DEMONSTRAÇÃO)

Este é um **novo site independente**, criado especialmente para mostrar à dona da PRII DOCES como ficará a administração do cardápio pelo celular. **Não substitua o site público por estes arquivos.**

## O que dá para testar agora

- Visualizar os 15 doces que já existem no cardápio, com seus nomes, preços e fotos.
- Procurar doces pelo nome.
- Clicar em **Alterar preço**, colocar por exemplo `15,50` e tocar em **Salvar novo preço**.
- Usar **Adicionar novo produto** para cadastrar nome, preço, categoria, descrição e foto.
- Usar **Editar** para atualizar um produto e, se necessário, excluí-lo.
- Marcar um doce como **esgotado** e voltar a vendê-lo.
- Simular **abrir ou fechar a loja**.
- Voltar aos dados iniciais ou baixar um arquivo com o cadastro de teste.

## Atenção: o banco de dados ainda NÃO foi conectado

Esta versão salva os testes no `localStorage` do navegador. Portanto:

- As alterações **não vão para o site dos clientes**.
- Os dados **não sincronizam entre celulares ou computadores**.
- Se o navegador limpar seus dados, as alterações podem desaparecer.
- Ainda **não há login nem controle de acesso**. Não use este painel como administração real de preços até conectarmos Firebase Authentication + Firestore com regras que permitam somente à dona editar.

Quando a interface for aprovada, usaremos este mesmo projeto como base e adicionaremos o banco de dados e o login seguro, mantendo o visual.

## Como abrir no computador

1. Extraia o ZIP.
2. Abra `index.html` no navegador (ou use a extensão Live Server no VS Code).
3. Teste os botões. Recomendamos o endereço via GitHub Pages se você quiser que a cliente veja pelo celular.

## Como criar um SEGUNDO endereço no GitHub Pages

**Crie outro repositório**, diferente do repositório do cardápio público. Por exemplo, `prii-doces-painel-demo`.

1. No GitHub, clique em **New repository** e dê o nome `prii-doces-painel-demo`.
2. Crie o repositório e abra **Add file → Upload files**.
3. Envie `index.html`, `css`, `js`, `assets`, `.nojekyll` e `COMECE-AQUI.md` **diretamente para a raiz** do novo repositório (não envie o ZIP fechado e não crie uma pasta adicional).
4. Clique em **Commit changes**.
5. Abra **Settings → Pages**.
6. Em **Build and deployment**, escolha **Deploy from a branch**, `main` e `/(root)`, depois **Save**.
7. O GitHub mostrará o endereço publicado do novo repositório. O padrão é:

   `https://SEU-USUARIO.github.io/prii-doces-painel-demo/`

Esse endereço acima é **somente um exemplo de formato**, ainda não é um link publicado. O site público da PRII DOCES permanece no repositório original.

**Aviso de privacidade:** o endereço de uma página publicada no GitHub Pages não é uma senha nem uma proteção de acesso. A segurança real do futuro painel deverá ser implementada no Firebase.

## Onde estão os arquivos

- `index.html`: estrutura da página e dos formulários.
- `css/painel.css`: cores, botões e layout para celular/computador.
- `js/produtos-iniciais.js`: 15 produtos usados na demonstração.
- `js/painel.js`: funções de teste (edita preços, cadastra produtos, marca esgotado etc.).
- `assets/`: logo e fotos leves para carregar mais rápido no celular.

*Projeto de demonstração preparado para evoluir para Firebase na próxima etapa.*
