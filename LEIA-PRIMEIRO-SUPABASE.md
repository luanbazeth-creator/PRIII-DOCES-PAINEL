# PRII DOCES — Painel conectado ao Supabase

**Esta versão substitui o salvamento local pelo banco do Supabase, mas ainda NÃO atualiza o cardápio público.** Não substitua os arquivos da loja `PRIII-DOCES` — somente os do repositório `PRIII-DOCES-PAINEL`.

## Configuração, na ordem

1. No Supabase, abra **Editor SQL** e execute todo o arquivo `SUPABASE-CRIAR-BANCO.sql`. Isso cria duas tabelas novas (`painel_catalogo`, `painel_administradores`), popula os 15 doces e ativa RLS. Não remove a tabela `produtos` criada anteriormente.
2. Em **Autenticação > Usuários**, escolha o usuário que vai administrar e copie o **UUID** (ID do usuário). No Editor SQL rode: `insert into public.painel_administradores(usuario_id) values ('UUID_DO_USUARIO');` com o UUID real. A conta deve ter e-mail confirmado e senha válida. Não insira nomes de usuários não autorizados.
3. Em `js/supabase-config.js`, substitua os valores de `url` (URL do projeto, em API de Dados) e `publishableKey` (chave publicável). **Nunca** use chave secreta, service_role ou senha do banco. A chave publicável pode ficar no GitHub; o controle real está no RLS.
4. Suba o conteúdo desta pasta para o repositório **PRIII-DOCES-PAINEL**, com `index.html` na raiz (sem colocar esta pasta inteira dentro de outra). Aguarde a publicação.
5. No Supabase, em **Autenticação > Configuração de URL**, use `https://luanbazeth-creator.github.io/PRIII-DOCES-PAINEL/` como URL do site e também como URL adicional permitida para redirecionamentos. Para convite antigo expirado ou página de erro, informe o e-mail na tela do painel e clique **Criar ou recuperar minha senha**. Se o e-mail de recuperação não for entregue, confira as restrições de envio de e-mail do Supabase e configure SMTP, se necessário.
6. Entre no painel, altere um preço e recarregue a página para confirmar que permanece. Teste sair e entrar. Sem login autorizado não é possível salvar, mesmo chamando a API diretamente.

## Segurança e limites

- O login não depende de uma senha compartilhada. Só UUIDs cadastrados em `painel_administradores` podem alterar os preços.
- O banco tem uma linha `painel_catalogo` com a lista de produtos em JSONB, incluindo fotos pequenas. Fotos muito grandes são bloqueadas; solução futura recomendada: Supabase Storage.
- O painel não permite a visitantes ver/alterar produtos pelo painel sem login, mas **a leitura da tabela do catálogo é pública**, para futura integração do cardápio. Não armazene dados pessoais nessa tabela.
- O site público de clientes ainda usa seus dados antigos. Para sincronizar preços, a próxima etapa será adaptar o código desse site para ler `painel_catalogo` (por ID do produto), sem expor permissões de escrita.
- Faça backup usando o botão **Baixar meus produtos** e/ou exportação no Supabase.
- Não exclua tabelas antigas nem reutilize a conta do Supabase Dashboard como credencial de login do painel.


## Atualização de recuperação de senha (v3)

- Ao solicitar a recuperação pelo painel, o link retorna ao mesmo endereço com `?recovery=1`; a tela permite digitar e confirmar a nova senha.
- Em **Supabase → Authentication → URL Configuration**, deixe o **Site URL** como `https://luanbazeth-creator.github.io/PRIII-DOCES-PAINEL/` e adicione às **Redirect URLs** o mesmo endereço e `https://luanbazeth-creator.github.io/PRIII-DOCES-PAINEL/**` (confirme o caminho real do repositório). O endereço precisa corresponder EXATAMENTE ao endereço publicado.
- **Atenção:** este ZIP original enviado tinha os valores `COLE_AQUI...` em `js/supabase-config.js`. Preencha novamente a URL e a chave **publicável** do projeto antes de publicar. Nunca use service_role/secret.
- Faça um novo pedido de recuperação no painel atualizado; links antigos podem apontar para a versão anterior. Não rode novamente o SQL de criação do banco para atualizar o site.
- Os dados permanecem no Supabase, e o site público de pedidos ainda não é sincronizado com este painel.
