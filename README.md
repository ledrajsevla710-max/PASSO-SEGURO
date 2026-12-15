# PASSO SEGURO

**Tecnologia digital de apoio ao autocuidado na fase de remissão de úlceras nos pés em pessoas com diabetes.**

[Acessar o aplicativo](https://ledrajsevla710-max.github.io/PASSO-SEGURO/)

## Desenvolvimento e suporte

- **Desenvolvedor responsável:** Jardel Alves Vieira.
- **Suporte técnico:** jardelalves@id.uff.br.
- Desenvolvimento com auxílio de ferramentas de inteligência artificial.
- Protótipo de pesquisa acadêmica; o contato de suporte é técnico, não um canal de atendimento clínico ou de emergência. Não envie dados clínicos, fotografias de pacientes ou senhas por e-mail.

## Objetivo e público-alvo

O Passo Seguro apoia pessoas com diabetes e histórico de úlcera nos pés já cicatrizada (fase de remissão), especialmente no contexto do serviço público de estomaterapia. Busca integrar inspeção regular, identificação de alterações, orientação segura, registro da resposta e continuidade do acompanhamento, com linguagem acessível.

A proposta não reivindica ineditismo de funcionalidades isoladas. Seu diferencial pretendido é a integração desse ciclo de cuidado.

> O aplicativo não substitui avaliação, diagnóstico, tratamento ou acompanhamento profissional. A efetividade clínica na prevenção de recidivas ainda precisa ser demonstrada.

## Funcionalidades atuais

| Área | Recursos implementados no código |
|---|---|
| Paciente | Cadastro, autenticação, perfil, inspeção guiada por regiões, registros, fotografias opcionais, histórico e calendário |
| Educação | Jornada do Cuidado com a Sandrinha, seis módulos, doze perguntas, feedback, poses individuais, narração e progresso local por conta |
| Profissional | Cadastro, validação administrativa, catálogo consentido, busca de pacientes, solicitações de vínculo e acompanhamento |
| Compartilhamento | Vínculos bidirecionais, autorização e revogação do compartilhamento de inspeções |
| Relatórios | Filtros por paciente e período, seleção de inspeções e impressão individual em A4 |
| Comunicação | Orientações profissionais vinculadas ao acompanhamento |
| Administração | Validação e gestão do status profissional |
| Acessibilidade | Texto ampliado, alto contraste, narração quando suportada e redução de movimento |

## Arquitetura

- Front-end: HTML5, CSS3 e JavaScript sem framework.
- Backend: Supabase (PostgreSQL, Auth, Storage e funções RPC).
- Hospedagem: GitHub Pages.
- Controle de versão: GitHub, branch principal `main`.

### Estrutura principal

```text
PASSO-SEGURO/
  index.html
  login.html
  cadastro.html
  dashboard.html
  profissional.html
  css/
  js/
  assets/
  docs/
  README.md
```

As imagens individuais da Sandrinha são referenciadas diretamente em `assets/`. A jornada educativa é mantida em `js/sandrinha.js`.

## Privacidade e segurança

O projeto utiliza autenticação, políticas de segurança em nível de linha (RLS), funções de acesso restrito, validação profissional e autorização de compartilhamento. A consulta profissional deve respeitar o vínculo ativo e a autorização aplicável. Fotografias não integram o compartilhamento de histórico implementado atualmente.

Esses mecanismos não equivalem a certificação de segurança ou conformidade integral com a LGPD. Antes do uso institucional, são necessárias revisão de segurança, governança de dados, validação clínica e definição de responsabilidades.

## Estado do desenvolvimento

Revisão de interface 40 — 15/12/2026.

O código das funcionalidades acima foi desenvolvido e publicado no repositório. Parte dos fluxos foi exercitada durante testes do protótipo; não há validação integral documentada de todos os recursos, navegadores e dispositivos.

### Próximas etapas

- Testes de regressão, acessibilidade, impressão e responsividade.
- Conferência dos arquivos de imagem e das animações.
- Sincronização do progresso educativo com o Supabase.
- Revisão pedagógica e clínica dos conteúdos.
- Modo cuidador autorizado e fluxos de encaminhamento conforme pactuação local.
- Revisão de segurança, privacidade e documentação das migrações.
- Avaliação de usabilidade e efetividade clínica.

### Fora do escopo atual

Diagnóstico automatizado, análise clínica automática de fotografias, termografia, mensuração automática de lesões, previsão individual de recidiva e integração com sensores.

## Manutenção

As alterações devem ser registradas em commits, preservar os dados existentes e respeitar as políticas de acesso. Testar mudanças antes do uso com dados reais. Não incluir credenciais privadas, chaves administrativas ou dados de pacientes no repositório.

O responsável pelo projeto mantém a decisão final sobre alterações, publicação e acesso administrativo.

## Documentação complementar

- [Histórico](CHANGELOG.md)
- [Planejamento](ROADMAP.md)
- [Manutenção](docs/MANUTENCAO.md)
- [Preparação INPI](docs/REGISTRO-INPI.md)
- [Sobre e suporte](https://ledrajsevla710-max.github.io/PASSO-SEGURO/sobre.html)
