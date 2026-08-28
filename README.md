# KeyControl SENAI — docentes e programação diária

Sistema com cadastro de docentes, importação do relatório diário SENAI, reservas, controle de chaves e cronograma individual para consulta em telas de celular.

**Este pacote executa o sistema, mas não cria um endereço na internet. Para acesso dos docentes pelo celular, a TI precisa instalar o servidor e configurar HTTPS. Não há publicação online validada nesta entrega.**

## Começar no Windows

1. Extraia **todo** o ZIP. Instale Node.js 24 ou superior, caso ainda não tenha.
2. Abra **INICIAR_WINDOWS.cmd** e mantenha a janela aberta.
3. Abra **http://localhost:4317** no navegador desse computador.
4. Na primeira configuração, copie o código exibido no terminal e crie o administrador com seu e-mail e uma senha de pelo menos 12 caracteres. O código expira em 30 minutos; reinicie o servidor para gerar outro, se necessário.
5. Em **Equipe e acessos**, cadastre os docentes: nome completo, e-mail real, nome que aparece no relatório e senha temporária.
6. Cadastre os ambientes, sua capacidade e a identificação real de cada chave.
7. Acesse **Importar programação**, escolha o arquivo, confira os dados e só então confirme a criação das reservas.

O pacote já está compilado. Para executá-lo, não é necessário `npm install`, PostgreSQL, Docker ou senha de banco. O Node precisa estar instalado previamente. O primeiro carregamento pode levar alguns segundos.

## Atualizar uma instalação anterior sem perder dados

1. Encerre a versão anterior com **Ctrl+C**.
2. Faça uma cópia de segurança de **toda a pasta `data`**. Guarde essa cópia separadamente.
3. Extraia esta versão em uma **nova pasta**, sem sobrescrever o backup.
4. Copie a pasta `data` da instalação anterior para a nova pasta.
5. Inicie somente a nova versão. As novas tabelas e colunas serão acrescentadas automaticamente.
6. Configure o administrador. A conta administrativa antiga mantém seu identificador e histórico, mas passa a exigir o e-mail e a senha definidos na configuração.

Não execute duas versões sobre o mesmo banco. Depois da atualização, não abra o banco atualizado com uma versão antiga. Para voltar, restaure o backup anterior com o servidor parado.

## Cadastro e acesso dos docentes

- Use o e-mail verdadeiro informado pelo docente. A planilha não contém e-mails; o sistema não os adivinha.
- **Nome no relatório SENAI** permite associar o nome da planilha ao cadastro. A comparação ignora acentos, maiúsculas e espaços repetidos; não usa aproximação de nomes.
- Se dois cadastros corresponderem ao mesmo nome, o administrativo deve selecionar a pessoa correta na importação.
- Entregue a senha temporária por um canal seguro. O docente precisará alterá-la no primeiro acesso.
- Não é necessária conta no ChatGPT para o pacote instalado no servidor.
- Senha esquecida: o administrativo abre o cadastro e define outra senha temporária. Isso encerra as sessões existentes.
- Contas desativadas perdem o acesso. Não existe cadastro público, envio de convite ou recuperação por e-mail.
- As senhas não ficam em texto simples. O servidor usa scrypt com salt individual e sessões com cookies HttpOnly, SameSite e Secure em HTTPS. Sessões expiram em 8 horas.

## Importar o relatório diário SENAI

Formato: `.xls` legado ou `.xlsx`, até 2 MB e 500 linhas, uma programação por arquivo. O modelo é reconhecido pelos cabeçalhos SALA, CURSO e PROFESSOR, com TURMA, DISCIPLINA e os horários complementares.

1. Selecione o arquivo. A data original e o turno aparecem na tela.
2. Defina os horários padrão para os campos vazios. Ajuste horários específicos nas linhas necessárias.
3. Se necessário, informe **Usar outra data** explicitamente. O sistema não troca a data do relatório por hoje e não cria reservas no passado.
4. Informe o total real de participantes por turma, **incluindo o docente**, pois esse número não consta no modelo. Pode definir um padrão e ajustar cada linha.
5. Confira os docentes e ambientes. Cadastros faltantes podem ser criados pelos botões da própria revisão. Não há criação automática de contas a partir de nomes.
6. Para turmas simultâneas do mesmo docente, sala, curso, disciplina e horário, marque a confirmação de agrupamento **somente se realmente for uma aula conjunta**. O total soma os alunos e conta o docente uma vez. Se forem atividades separadas, ajuste os horários.
7. Desmarque linhas que não devem entrar neste lote.
8. Clique **Conferir no servidor**. Resolva todas as pendências.
9. Clique **Criar reservas**. A disponibilidade será verificada novamente e o lote será salvo em uma transação: se uma reserva falhar, nenhuma nova reserva do lote será criada.

O relatório fornecido como referência contém 14 registros de 13/07/2026, turno vespertino, sem horários, e duas turmas na mesma sala com o mesmo docente. O sistema preserva turma e disciplina ausentes como “Não informada”. O arquivo e os nomes dos docentes não são incluídos neste pacote nem pré-carregados no banco.

Reimportar dados idênticos não cria novas reservas. Registros já importados, inclusive cancelados, são preservados. **A importação não sincroniza alterações nem substitui reservas existentes**: para mudanças na programação já salva, use reagendamento ou cancelamento antes de importar um novo horário. Ao agrupar, mantenha a mesma seleção de turmas nas reimportações. A confirmação de capacidade é responsabilidade do administrativo.

## Cronograma no celular

Depois de configurar o servidor HTTPS, o docente abre o endereço informado pela TI, entra com e-mail e senha e acessa **Meu cronograma**. A tela mostra horário, curso, disciplina, turma, ambiente, situação e comprovante. É possível navegar entre datas. A consulta atualiza a cada minuto enquanto a tela estiver aberta, ou pelo botão Atualizar.

A API limita o docente às suas próprias reservas. Programações importadas só podem ser alteradas pelo administrativo. Reservas manuais próprias continuam disponíveis conforme o perfil. Não há aplicativo nativo, notificações push ou funcionamento offline do cronograma.

**`localhost` no celular aponta para o próprio celular e não para o computador do administrativo.** Veja `docs/SERVIDOR_HTTPS.md` para a configuração necessária. O QR Code usa o endereço de acesso: em execução local ele também só funciona no computador; no servidor HTTPS usa o endereço compartilhado.

## Perfis

| Perfil | Acesso |
|---|---|
| Administrador | Equipe, senhas temporárias, ambientes, importações, reservas e chaves |
| Gestor | Cadastro e senhas de docentes, ambientes, importações, reservas e chaves; não promove administradores |
| Atendimento de chaves | Consulta, reservas manuais, retirada e devolução |
| Docente / reservante | Seu cronograma e suas reservas; não altera programação importada |
| Auditor | Consulta sem alterações |

## Banco, backup e operação

- Banco: `data/keycontrol.sqlite`. O caminho aparece no terminal.
- Faça backup regularmente: **pare o servidor e copie toda a pasta `data`** para um local protegido. Restaure somente com o servidor parado.
- Não coloque o banco, certificados, chaves privadas ou senhas em pastas públicas ou repositórios.
- Use uma única instância do servidor por banco; não use SQLite em pasta de rede.
- Desativar um docente bloqueia acesso, mas não cancela suas reservas; o administrativo deve tratar a agenda.
- Uma reserva não é encerrada automaticamente: a recepção registra devolução ou o administrativo cancela o que não foi utilizado.
- Capacidade, conflitos de ambiente e docente, estados da chave e auditoria são protegidos no banco.
- Uma chave principal por ambiente, uma unidade e até 24 horas por reserva manual. Importações usam intervalos no mesmo dia.
- Até 2.000 reservas por consulta e 200 eventos recentes; consulte períodos menores para históricos grandes.
- Comprovantes são registros operacionais, não assinatura digital ou certificação institucional.
- Homologue com a recepção e com a TI antes de usar dados institucionais em produção. Defina responsáveis por acesso, backup, retenção e atualização do servidor.

## Desenvolvimento e publicação

React/Vinext, API TypeScript/Zod, SQLite nativo com Node 24 no servidor. A origem mantém suporte ao modo Sites com autenticação da plataforma, separado do login próprio deste pacote. A publicação Sites anterior permanece bloqueada por falha ao aplicar migrações remotas; não há endereço publicado confirmado.

No checkout de desenvolvimento, com dependências instaladas: `npm run check`, `npm run test:api`, `npm run build` e `node --test tests/*.test.mjs`. `npm test` compila e executa todos os testes. A compilação usa Bash e GNU timeout, portanto no Windows precisa de WSL para reconstruir; executar este pacote pronto não precisa de WSL.

O servidor local remove cabeçalhos de identidade recebidos e injeta apenas a identidade da sessão validada. Não exponha diretamente o Worker compilado sem esse servidor ou sem a autenticação confiável da plataforma. Não existe sincronização entre bancos local e hospedado.

Consulte `docs/TESTES.md` para o que foi verificado e os limites da verificação.
