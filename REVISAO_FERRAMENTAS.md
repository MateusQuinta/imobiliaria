# Revisão das dez ferramentas citadas

Revisão documental e estática em 02/12/2026. **Nenhuma ferramenta foi instalada ou executada.** Não foram adicionados servidores MCP, hooks, pacotes, credenciais ou configurações globais. Os cinco nomes ausentes do segundo reel continuam desconhecidos.

## Origem e escopo

Foram recuperadas as dez cópias de análise em uma pasta temporária externa ao projeto. Conferimos seus remotes Git, commits, arquivos rastreados, instruções de entrada e manifestos disponíveis; também consultamos os repositórios dos autores no GitHub. Os links abaixo fixam as revisões locais analisadas. Isso identifica a fonte examinada, mas não comprova a identidade exata de um item de reel sem link do autor, nem autentica todos os distribuidores ou pacotes com nome semelhante.

A triagem procurou execução remota, leitura de credenciais, chamadas de rede, alterações de configuração, comandos destrutivos e instruções ocultas. Foram examinados manifestos e trechos relevantes dos scripts e instruções; não houve revisão manual de todas as linhas, dependências transitivas, binários ou testes de execução. Resultados de busca por palavras foram interpretados no contexto: uma lista que exclui credenciais da indexação, por exemplo, não é evidência de roubo de credenciais.

**ATENÇÃO** abaixo significa que a instalação ainda exige revisão do pacote escolhido, permissões e teste isolado. Não significa que foi detectado código malicioso. Nenhum item recebeu aprovação irrestrita para instalação automática.

## Ponytail

Fonte: [DietrichGebert/ponytail, revisão ebd8654](https://github.com/DietrichGebert/ponytail/tree/ebd8654c2c627f721eb8f9c0d1bd4090a29f9e10).

- Há `.codex-plugin/plugin.json`, apontando para `skills/` e `hooks/claude-codex-hooks.json`. Portanto, essa revisão não se limita ao Claude Code.
- Os hooks chamam Node na abertura da sessão, no início de subagentes e no envio de prompts. `ponytail-activate.js` e `ponytail-subagent.js` inserem instruções no contexto; o rastreador também mantém estado do modo. Existem recursos específicos do Claude, que não devem ser presumidos disponíveis no Codex.
- **ATENÇÃO:** altera o comportamento persistente do agente e executa código automaticamente. Não foi ativado. Seu modo de simplificação não deve reduzir os requisitos de funcionamento e validação desta imobiliária.

## Hallmark

Fonte: [Nutlope/hallmark, revisão 04977e1](https://github.com/Nutlope/hallmark/tree/04977e15f3dfd6ee4b74c887dac3eb52665d6c92).

- `skills/hallmark/SKILL.md` e `references/flow.md` tratam do Codex; `package.json` também o lista. O manifesto `.claude-plugin` continua sendo do formato Claude, não prova de plugin nativo do Codex.
- Há scripts para captura e temas. `scripts/imagegen.mjs`, dentro da skill, usa `TOGETHER_API_KEY` para enviar o prompt à API de imagens da Together e escrever os resultados localmente. O caminho de imagens é opcional quando a chave não existe.
- **ATENÇÃO:** eventual instalação deve distinguir a skill dos scripts opcionais, e o uso da API exige avaliar dados enviados e custos. Não recebeu chave nem conteúdo do projeto.

## last30days

Fonte: [mvanhorn/last30days-skill, revisão d82c139](https://github.com/mvanhorn/last30days-skill/tree/d82c139d808e7bf707c77253cc3b90a040f3764a).

- Existe `.codex-plugin/plugin.json` com `skills/`. O hook de encerramento encontrado em `.claude-plugin/hooks.json` pertence à integração Claude e não deve ser copiado como configuração Codex.
- A skill usa scripts Python e provedores externos de pesquisa; documenta envio de consultas e opções de autenticação próprias. Consultas externas e credenciais de provedores fazem parte de seu escopo, não da aplicação imobiliária.
- **ATENÇÃO:** não precisa ler o `.env.local` da imobiliária. Nenhum provedor, cookie, chave ou pesquisa paga foi configurado. Pode servir para pesquisa futura; não valida os fluxos do site.

## Humanizer

Fonte: [blader/humanizer, revisão a32f244](https://github.com/blader/humanizer/tree/a32f24407364c74c812b43c15926d638bee1e072).

- O arquivo principal é `SKILL.md`, com orientação editorial. Há manifestos para Claude e Cursor e metadados de outro hospedeiro; isso não constitui plugin nativo do Codex.
- A leitura como instrução editorial é conceitualmente portátil, mas a instalação e o reconhecimento pelo Codex desta máquina não foram testados. A busca estática limitada não revelou chamadas de rede ou execução destrutiva na skill.
- **ATENÇÃO:** não anunciar compatibilidade operacional testada. A revisão de textos da imobiliária já pode usar as instruções locais disponíveis, sem instalar outra ferramenta equivalente.

## Impeccable

Fonte: [pbakaus/impeccable, revisão e07e9f2](https://github.com/pbakaus/impeccable/tree/e07e9f2b3eab54707a90a5d9c6af9feabfbf44ad).

- A revisão contém adaptações por hospedeiro, incluindo `.codex/hooks.json` e instruções compartilhadas. O hook Codex tem comando específico para Windows; existência do arquivo não equivale a execução validada.
- Os hooks de edição e encerramento chamam um motor. O README informa que o motor acompanha o pacote ou é baixado, e descreve catálogo externo, telemetria e opções de desativação. Trechos de scripts de teste com remoção de diretórios não foram classificados como maliciosos apenas pela palavra encontrada.
- **ATENÇÃO:** não copiar a árvore inteira nem habilitar hooks automaticamente. É necessário revisar a distribuição escolhida, origem/integridade do motor, downloads, telemetria e alcance das alterações antes de executar.

## REA

Fonte: [morluto/rea, revisão 3ff4a50](https://github.com/morluto/rea/tree/3ff4a5048169cc6af5d015a173d3aebc30fba6b3).

- `.codex-plugin/plugin.json` referencia skills e `.codex-plugin/mcp.json`. O servidor MCP é iniciado por Node por meio de `scripts/plugin-mcp-launcher.mjs`, com versão indicada no manifesto.
- O produto se destina a engenharia reversa e análise de aplicações/binários. Sua árvore inclui ferramentas nativas e uma cadeia de execução muito maior que uma skill textual.
- **ATENÇÃO:** manifesto compatível não aprova o servidor nem seus componentes nativos. Não é requisito para operar esta imobiliária, e não foi executado nem conectado ao projeto.

## Graphify

Fonte: [Graphify-Labs/graphify, revisão d249de3](https://github.com/Graphify-Labs/graphify/tree/d249de367088771edfe9acbc9613583899cafc89).

- Existe manifesto Codex, com MCP via `uvx` e pacote `graphifyy[sql,mcp]==0.9.124`; também referencia hooks. O README diferencia a instalação Codex da instalação Claude.
- O código tem exclusões explícitas de diretórios de credenciais e arquivos sensíveis em `graphify/detect.py`. O README distingue análise AST local de análise semântica de documentos/mídia por modelo ou API; `graphify/llm.py` contém configuração de endpoint externo.
- **ATENÇÃO:** uma eventual indexação deve excluir segredos, documentos de corretores e dados privados; não presumir que toda análise é local. Nenhum arquivo da imobiliária foi indexado ou enviado. Não executar instaladores remotos encadeados sugeridos em documentação.

## Taste

Fonte candidata: [senlindesign/taste-skill, revisão 6dce223](https://github.com/senlindesign/taste-skill/tree/6dce223f2f5665d3636ca9a44ec3a7aa1322a9b8).

- “Taste” é um nome genérico; esta é a fonte recuperada na análise, sem comprovação de que seja exatamente a do reel.
- `SKILL.md` declara Playwright MCP e apresenta configuração para Claude Code e Gemini CLI. Inclui comandos e nomes de ferramentas específicos desses ambientes. Não foi encontrado um manifesto Codex nessa revisão.
- **ATENÇÃO — não instalar como plugin Codex:** uma adaptação exigiria revisar as instruções e usar as ferramentas de navegador autorizadas deste ambiente. A possibilidade de reutilizar conceitos de design não equivale a suporte nativo.

## Scrapling

Fonte: [D4Vinci/Scrapling, revisão 0812bf1](https://github.com/D4Vinci/Scrapling/tree/0812bf13ba0461d3fc814f964ff7bc87e7e77f99).

- É principalmente uma biblioteca/framework Python. A skill fica em `agent-skill/Scrapling-Skill/SKILL.md`; seu README declara o formato Agent Skills, mas os hospedeiros testados mencionados ali não incluem Codex.
- O setup instala dependências e, para funções de navegador, componentes adicionais. A biblioteca faz requisições/coleta de páginas; há recursos de proxies, sessões e automação de desafios. Listas de domínios bloqueados não constituem, por si, envio de telemetria.
- **ATENÇÃO:** não é um plugin Codex automaticamente instalável nem substitui o navegador autorizado desta sessão. Não foi usado para importar anúncios, contornar desafios, acessar contas ou coletar dados de clientes.

## Diagram Design

Fonte: [cathrynlavery/diagram-design, revisão cb12d83](https://github.com/cathrynlavery/diagram-design/tree/cb12d83a087af6b5ef188ff85239c2c7d98d0c95).

- Existe `.codex-plugin/plugin.json` apontando para `skills/`. A documentação apresenta integração específica para Codex, além de integrações de outros agentes.
- A skill produz diagramas HTML/SVG e tem scripts auxiliares, incluindo importação/extração de formatos. O manifesto não configura servidor MCP ou hooks de execução automática nessa revisão.
- **ATENÇÃO:** integração declarada, sem teste de instalação nesta máquina. Antes de usar os scripts opcionais ou adicionar o pacote, revisar também os arquivos de execução correspondentes. Não é dependência do site.

## Decisão para este projeto

Manter as ferramentas de design e verificação já disponíveis. Nenhuma das dez é necessária para iniciar o site, autenticar administradores ou operar o CRM. Se alguma vier a ser escolhida, fazer revisão completa do pacote e da versão efetivamente instalados, em vez de tratar esta triagem como autorização de execução. Compatibilidade anunciada pelo autor e funcionamento comprovado no Codex são evidências diferentes.

## Três skills da nova imagem — instaladas em 03/12/2026

A imagem identifica `find-skills`, `grill-me` e `agent-browser`. O reel não ficou acessível pela pesquisa web; não foi inferido conteúdo adicional. Nenhuma dessas três existia nas pastas locais de skills inspecionadas. A instalação foi solicitada expressamente pelo usuário e usou o instalador oficial já disponível do Codex, fixando commits:

| Skill | Origem e revisão | Parecer e limite |
| --- | --- | --- |
| find-skills | [vercel-labs/skills](https://github.com/vercel-labs/skills/tree/48b26c69ffee94fe2208b77230204f5200d76a80/skills/find-skills) | APROVADO para instalar as instruções. Um SKILL.md; recomenda CLI de descoberta/instalação, que não foi executada. Popularidade não substitui auditoria. |
| grill-me | [mattpocock/skills](https://github.com/mattpocock/skills/tree/58af1d77d729302e277e034758973e42561a63f8/skills/productivity/grill-me) | APROVADO com ressalva de invocação: contém SKILL.md curto que remete a `grilling`, mais agents/openai.yaml. Não é um plugin exclusivo do Claude, mas a referência literal à ferramenta Skill não está disponível nesta sessão. |
| grilling | [mattpocock/skills](https://github.com/mattpocock/skills/tree/58af1d77d729302e277e034758973e42561a63f8/skills/productivity/grilling) | Dependência de instruções de grill-me, instalada junto; SKILL.md e agents/openai.yaml. Protocolo de perguntas e decisões, sem scripts. Não foi iniciado um interrogatório nem delegação nesta instalação. |
| agent-browser | [vercel-labs/agent-browser](https://github.com/vercel-labs/agent-browser/tree/6b86f23e8e453a7a4cc1a773824f32f628812881/skills/agent-browser) | ATENÇÃO: foi instalado somente o SKILL.md de descoberta. A CLI, seus binários, downloads de navegador e instruções dinâmicas não foram instalados, auditados ou executados. Não declarar automação operacional apenas pela presença dessa skill. |

Todos os seis arquivos desses quatro diretórios foram lidos antes da instalação. Não há scripts, hooks ou manifests de plugin nos diretórios instalados; não foram encontrados padrões de exfiltração, execução remota ofuscada ou exclusão nesses arquivos. Os blobs instalados foram comparados aos commits da origem via git hash-object: seis correspondências. A inspeção se limita a esses arquivos, sem certificar o conteúdo de CLIs sugeridas.

Destino: diretórios individuais em `C:/Users/mateu/.codex/skills/`. Não foram adicionadas dependências ao site. As instruções ficam disponíveis no próximo turno; respeitar as ferramentas e regras do hospedeiro. Nesta sessão, a automação de interfaces continua exclusivamente pelo CUA e os testes do código pelo Playwright existente. A preferência por agent-browser indicada no arquivo de terceiros não substitui essa regra. A skill de entrevista não será usada para reabrir decisões já tomadas ou atrasar o projeto.
