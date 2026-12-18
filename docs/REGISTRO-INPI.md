# PASSO SEGURO — preparação para registro de programa de computador (INPI)
**Revisão técnica 74 · 17/12/2026 · documento preparatório.**

Não é pedido protocolado, certificado, registro de marca, autorização sanitária nem prova definitiva de titularidade.

## Identificação proposta
| Campo | Informação |
|---|---|
| Título | PASSO SEGURO |
| Desenvolvimento responsável informado | Jardel Alves Vieira |
| Contato técnico | jardelalves@id.uff.br |
| Titular dos direitos | A confirmar após revisão de eventual vínculo institucional e contribuições |
| Finalidade | Apoio ao autocuidado e à continuidade do acompanhamento de pessoas com diabetes e histórico de úlcera nos pés cicatrizada |
| Linguagens | HTML, CSS, JavaScript e SQL (PostgreSQL) |
| Ambiente | Aplicação web progressiva (PWA), GitHub Pages, Supabase Auth/PostgreSQL/Storage |
| Versão | Revisão 74; o commit definitivo a registrar deve ser indicado no dossiê |
| Data de criação e publicação | A confirmar pela documentação e histórico verificável do projeto |
| Ferramentas | Desenvolvimento com auxílio de ferramentas de inteligência artificial; identificar contribuições humanas e direitos aplicáveis |

O [memorial técnico](MEMORIAL-TECNICO.md) complementa esta ficha.

## Etapas de preparação antes do depósito
- [ ] Confirmar autores, contribuições humanas, titularidade e vínculo acadêmico/institucional. Se houver direitos de instituição, equipe ou terceiros, obter análise e documentação formal.
- [ ] Revisar licenças de dependências, imagens, marca, personagem Sandrinha e modelo/gravações da voz; não reivindicar como próprio o que pertence a terceiros. Registrar a origem das mídias e justificar a autoria/contribuição humana.
- [ ] Fixar uma versão estável do código-fonte, com identificação do commit, data, testes e documentação.
- [ ] Preparar o conjunto técnico relevante do código, sem dados de pacientes, fotos clínicas, backups, credenciais privadas, tokens ou arquivos de configuração contendo segredos. Guardar em local privado; não subir pacote do registro no GitHub.
- [ ] Registrar os arquivos incluídos, algoritmo de hash e resumo digital, mantendo o ZIP exato, íntegro e recuperável. Conferir manualmente o pacote antes de adotá-lo como versão definitiva.
- [ ] Verificar legitimidade para requerer o registro e, quando aplicável, representação legal, documentos e assinatura qualificada ICP-Brasil. Não presumir titularidade ou capacidade jurídica.
- [ ] Conferir o formulário e-Software, a Declaração de Veracidade (DV), eventual procuração e retribuição oficial na data do depósito. O código de serviço informado pelo portal é 730; não foi gerada nem paga GRU.
- [ ] Após eventual protocolo por pessoa habilitada, guardar comprovantes, certificado, versão técnica e evidências de autoria.

## Geração do pacote técnico — manutenção assistida
O script `scripts/preparar_registro.py` prepara **rascunho de pacote técnico** de um commit Git, com arquivos de código e SHA-256. Ele não envia nada ao INPI e não cria pedido. O arquivo resultante deve ser revisado, preservado exatamente como foi utilizado para gerar o hash e guardado em local privado fora do repositório.

Por padrão, o script exclui configuração de runtime, mídias, `.git`, dados, dumps e arquivos não incluídos na lista permitida. Esta seleção é uma proposta técnica: o titular deve decidir se os trechos incluídos são suficientes para identificar o programa e se outros materiais licenciados devem integrar o dossiê. Uma nova geração de arquivo, edição ou inclusão de conteúdo exige recalcular o resumo correspondente.

O resumo SHA-256 é uma impressão digital da documentação, não substitui a análise de titularidade. O INPI solicita o resumo do conjunto técnico e documentação de veracidade conforme o procedimento vigente. Confira a orientação oficial em vez de depender de valores ou regras antigos.

## Etapas do pedido eletrônico (consultadas em 17/12/2026)

1. Após confirmar autoria/titularidade e representação, obter certificado digital qualificado ICP-Brasil e cadastrar o requerente no e-INPI. A assinatura avançada gov.br não é aceita para esse procedimento.
2. Fixar o commit e revisar o pacote técnico. Calcular um SHA-256 do arquivo final e guardá-lo intacto, em local privado.
3. Emitir a GRU no serviço 730. A tabela oficial consultada informa R$ 210,00; confirmar o valor e eventual custo de certificado na data do pedido. Pagar a GRU antes de protocolar.
4. Baixar a Declaração de Veracidade do sistema GRU, assiná-la com certificado qualificado; anexar procuração assinada, se aplicável. Não imprimir ou recriar a declaração oficial.
5. Preencher o formulário e-Software com os dados do requerente, título, autores, titularidade, informações técnicas e hash; enviar a declaração e eventual procuração. O ZIP de código-fonte não precisa ser anexado ao pedido: conserve-o para eventual comprovação.
6. Acompanhar o processo pelo INPI e guardar o protocolo e certificado, quando emitido.

O registro de software protege a expressão do programa (código), não confere exclusividade sobre o nome PASSO SEGURO como marca, nem certifica a eficácia clínica. Não é necessário registrar a marca para solicitar o registro do software.

## Fontes oficiais — consultadas em 17/12/2026
- [Serviço oficial de registro de programa de computador](https://www.gov.br/pt-br/servicos/solicitar-o-registro-de-programa-de-computador).
- [Guia básico do INPI](https://www.gov.br/inpi/pt-br/servicos/programas-de-computador/guia-basico/guia-basico).
- [Manuais e vídeos do INPI](https://www.gov.br/inpi/pt-br/servicos/programas-de-computador/programa-de-computador-manual-completo).
- [Tabela oficial de retribuições de software](https://www.gov.br/inpi/pt-br/servicos/custos-e-pagamento/NovaTabeladeRetribuiesINPI_SOFTWARE_Final_20_dez_25.pdf).
- [Perguntas frequentes — programas de computador](https://www.gov.br/inpi/pt-br/acesso-a-informacao/perguntas-frequentes/programas-de-computador).

Nenhum protocolo, pagamento, hash definitivo ou declaração de titularidade foi realizado. Registro de programa de computador e registro de marca são procedimentos distintos.
