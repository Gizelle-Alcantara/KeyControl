# Verificação técnica — docentes e programação

## Verificações da atualização

As suítes de serviço, autenticação e leitor de planilhas cobrem:

- Leitura de `.xls` legado e `.xlsx`, datas Excel 1900/1904 e preservação de códigos de turma.
- Horários ausentes, datas passadas ou inválidas, dados obrigatórios e capacidade.
- Correspondência por nome e nome do relatório; nomes ambíguos exigem seleção explícita.
- Agrupamento somente com confirmação; contagem do docente uma vez por aula conjunta.
- Reimportação idêntica sem duplicação e preservação de registros anteriores.
- Bloqueio de conflito de sala e docente, inclusive no banco de dados.
- Importação em transação: falha posterior desfaz reservas, lote e auditoria do lote.
- Docente consulta somente suas reservas e não altera programação importada.
- Gestor cadastra docentes, mas não promove administradores.
- Código protegido para configurar o primeiro administrador; preservação do identificador da conta local anterior.
- Hash de senha, cookie de sessão, login inválido, logout, troca obrigatória de senha temporária, reset e desativação.
- Rejeição de origens externas em mutações e limitação de tentativas de autenticação.

Também são mantidos os testes das reservas, idempotência, retirada/devolução, comprovantes, auditoria imutável e concorrência real entre duas conexões SQLite independentes.

## Arquivo real fornecido

O leitor da aplicação foi executado sobre `RptReport.xls`: 14 linhas, 13 docentes, 13 ambientes, data 13/07/2026, turno vespertino, 14 linhas sem horários e uma linha sem turma/disciplina.

Em um banco **temporário em memória**, uma importação de teste com data futura, horários, e-mails, capacidades e quantidades de participantes sintéticos produziu 13 reservas após o agrupamento confirmado. Repetir o lote produziu zero novas reservas. Nenhum docente, senha, ambiente ou reserva de teste foi salvo na instalação do usuário, no código distribuído ou em um serviço externo.

## Aplicação compilada

As suítes `rendered-html` e `local-runtime` executam as rotas compiladas com banco temporário, sem navegador. A suíte local usa uma cópia extraída **sem `node_modules`**, verifica a tela de entrada, a configuração de senha, a identidade da sessão, o bloqueio de cabeçalhos forjados, hosts externos e os arquivos CSS. A suíte de componentes verifica os contratos do catálogo de interface.

## Como repetir no checkout de desenvolvimento

```bash
npm run check
npm run test:api
npm test
```

`npm test` inclui compilação e todas as suítes. Node.js 24+, dependências instaladas e Bash/GNU timeout são necessários para compilar. O pacote de execução não contém as dependências de desenvolvimento.

## Limites da verificação

Os testes usam Node.js/SQLite em Linux e não equivalem à execução em Cloudflare. Não houve inspeção visual em navegador, teste físico em Windows ou celular, implantação do proxy HTTPS, teste de carga prolongada ou auditoria externa de segurança. A responsividade foi implementada no código; a TI deve homologar a apresentação nos aparelhos utilizados.

A publicação online anterior permanece bloqueada por falha na aplicação de migrações remotas (`incomplete input: SQLITE_ERROR`). Não foi feita nova tentativa sem esclarecer o estado das migrações aplicadas. Não há endereço online validado para divulgar aos docentes.

## Homologação operacional

Antes de usar dados institucionais, execute a lista de `SERVIDOR_HTTPS.md`: dois docentes distintos, importação de programação futura, conferência da privacidade, conflito, agrupamento, troca de senha, desativação, retirada/devolução, backup e restauração. Os testes automáticos não substituem essa validação com a recepção e a TI.
