# Conformidade legal

Referências consultadas no acervo [ctresb/leis](https://github.com/ctresb/leis):

- `federal/leis-ordinarias/2018/lei-13709-2018-08-14.md` – **LGPD** (Lei 13.709/2018)
- `federal/leis-ordinarias/2012/lei-12592-2012-01-18.md` – profissões de beleza e **salão-parceiro** (Lei 12.592/2012)
- `federal/leis-ordinarias/2016/lei-13352-2016-10-27.md` – **Lei do Salão-Parceiro** (Lei 13.352/2016)

> Este documento descreve decisões de software. Não é parecer jurídico nem contábil.

## LGPD – dados das clientes

| Princípio / direito | Como o sistema atende |
|---|---|
| Finalidade e necessidade (art. 6º, I e III) | Só nome, telefone, aniversário e observações do atendimento. Sem CPF, endereço ou documentos. |
| Base legal (art. 7º, V) | Os dados são usados para executar o serviço pedido pela cliente (agendamento e histórico). |
| Consentimento para mensagens (art. 7º, I e art. 8º) | Campo “autorizou receber lembretes e promoções”, com data; pode ser retirado a qualquer momento. |
| Dados sensíveis (art. 11) | Aviso no campo de observações para não registrar dados de saúde além do necessário à segurança do atendimento. |
| Acesso e portabilidade (art. 18, II e V) | Botão **Exportar dados** na ficha da cliente (arquivo JSON). |
| Correção (art. 18, III) | Edição do cadastro. |
| Eliminação (art. 18, IV e VI) | Botão **Excluir dados pessoais**: apaga nome, telefone, aniversário e observações e cancela horários futuros. |
| Conservação (art. 16, I e IV) | Os valores dos atendimentos passados continuam, sem identificar a cliente, para a contabilidade. |
| Segurança (art. 46) | Acesso só com login; senha com bcrypt; bloqueio após 5 tentativas; cookies `httpOnly`/`secure`; HTTPS; cabeçalhos de segurança; RLS ligado no Supabase bloqueando a API pública; site fora dos buscadores. |

## Lei do Salão-Parceiro (Lei 12.592/2012, arts. 1º-A a 1º-D)

O modelo do estúdio (profissionais que pagam uma taxa por atendimento) se aproxima da
parceria prevista em lei. Pontos que o sistema considera:

- **Taxa por profissional, congelada no atendimento.** A lei fala em “cota-parte percentual”
  (art. 1º-A, §3º e §10, I). Por isso o cadastro aceita **taxa fixa (R$)**, como pedido, **ou percentual**.
- **Centralização dos recebimentos** (art. 1º-A, §2º): o sistema registra todo o valor do serviço
  e separa a parte da proprietária e a do profissional.
- **Receita bruta** (art. 1º-A, §5º): a parte do profissional fica separada da receita própria
  da proprietária nos indicadores.
- **Contrato escrito** (art. 1º-A, §8º e art. 1º-C): o cadastro do profissional tem a data de assinatura
  do contrato e observações (ex.: homologação no sindicato). Sem contrato formal, a lei presume vínculo
  de emprego — vale confirmar com um contador.

Pontos para conversar com um contador:
- se o estúdio é pessoa jurídica (a parceria da lei é entre salão PJ e profissional);
- retenção de tributos sobre a cota-parte do profissional (art. 1º-A, §3º);
- emissão de nota fiscal.
