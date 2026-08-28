# Acesso pelo celular — configuração pela TI

Esta entrega não contratou hospedagem, não registrou domínio e não publicou dados na internet. A aplicação está pronta para ser executada em um servidor, mas o acesso dos docentes depende dessa instalação.

## Requisitos

Um computador/servidor gerenciado, Node.js 24+, endereço DNS, certificado HTTPS válido para os celulares, conectividade dos docentes e rotina de backup. Pode ser um serviço interno acessível pelo Wi-Fi/VPN institucional ou um servidor autorizado na internet. Defina esse alcance com a TI; não use um túnel público improvisado para dados de docentes.

## Opção A — proxy HTTPS no mesmo servidor

Use um proxy como Caddy ou o padrão já adotado pela instituição. O proxy recebe HTTPS na porta 443 e encaminha para o Node em `127.0.0.1:4317`. Somente as portas do proxy devem ser acessíveis aos usuários.

No ambiente do processo Node configure:

```text
KEYCONTROL_PUBLIC_URL=https://keycontrol.DOMINIO_REAL
KEYCONTROL_TRUST_PROXY=1
KEYCONTROL_BIND=127.0.0.1
KEYCONTROL_PORT=4317
```

Substitua `keycontrol.DOMINIO_REAL` pelo endereço real autorizado. Inicie `node local/start.mjs`. O proxy deve preservar o cabeçalho Host e enviar `X-Forwarded-Proto: https`. Não aceite clientes diretamente na porta interna e não exponha o modo de proxy sem firewall. O servidor não confia em cabeçalhos de e-mail enviados por clientes.

O arquivo `deploy/Caddyfile` é um exemplo para o Caddy no mesmo host. Defina `KEYCONTROL_DOMAIN` no ambiente do Caddy com o domínio real e configure DNS/portas/certificados conforme as regras da rede. O uso de certificado automático depende da validação do domínio pelo Caddy; para domínio interno use a infraestrutura de certificados da instituição. O exemplo não foi implantado nesta entrega.

## Opção B — certificado direto no Node

Configure:

```text
KEYCONTROL_PUBLIC_URL=https://DOMINIO_REAL:4317
KEYCONTROL_PORT=4317
KEYCONTROL_TLS_CERT=CAMINHO_DO_CERTIFICADO_PEM
KEYCONTROL_TLS_KEY=CAMINHO_DA_CHAVE_PRIVADA_PEM
```

Use caminhos absolutos reais e certificado confiável com cadeia completa. O servidor HTTPS escutará na rede; permita a porta apenas ao público autorizado. Proteja a chave privada por permissões de arquivo. O Node não emite nem renova certificados automaticamente. Certificados autossinados sem confiança instalada nos aparelhos não oferecem uma experiência adequada para docentes.

## Configuração inicial e dados

No primeiro início, o terminal mostra um código de configuração que expira em 30 minutos. Somente o responsável pela instalação deve usá-lo para criar o administrador. Não envie esse código aos docentes. Se a conta do administrador precisar de recuperação, envolva a TI; não existe senha padrão nem mecanismo público de reset.

`KEYCONTROL_DATA_DIR` pode definir um diretório de dados persistente separado da aplicação. Proteja esse diretório; os logs do processo também devem ser restritos. Execute como usuário de serviço com acesso apenas aos arquivos necessários. Não use várias instâncias apontando ao mesmo arquivo SQLite e não coloque o banco em compartilhamento de rede.

Configure início automático, atualização do Node, reinício em falhas, renovação do HTTPS e backups consistentes. O limitador de login protege e-mail e origem; atrás de proxy, a origem de rede é compartilhada, portanto muitas falhas podem temporariamente limitar outros usuários. Não há testes de carga em escala nesta entrega.

## Homologação antes de divulgar o endereço

1. Abra o endereço HTTPS em um celular real conectado à rede pretendida.
2. Crie dois docentes com e-mails de teste e senhas temporárias diferentes.
3. Faça o primeiro login, troque as senhas e confirme que cada um vê apenas seu cronograma.
4. Importe uma programação futura, repita a importação e confira que não duplicou.
5. Teste conflito de sala e docente, agrupamento de turmas e capacidade.
6. Desative uma conta e confirme o bloqueio. Redefina uma senha e confirme a invalidação das sessões antigas.
7. Confira retirada/devolução com a recepção e a consulta do QR Code no endereço HTTPS.
8. Teste reinício, backup e restauração em cópia separada antes de inserir dados reais.

Sem essa instalação, o pacote só poderá ser acessado no computador que o executa. Testes automatizados não substituem a homologação de rede, certificado e celulares pela TI.

## Referências técnicas

Configuração do exemplo conforme a documentação oficial do [proxy do Caddy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy) e do [HTTPS automático](https://caddyserver.com/docs/automatic-https). O mecanismo de senha usa a API [scrypt do Node.js](https://nodejs.org/api/crypto.html#cryptoscryptpassword-salt-keylen-options-callback). A TI deve validar a configuração para a rede da instituição.
