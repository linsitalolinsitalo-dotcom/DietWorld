
# DietWorld PRO 🥗

Ferramenta web profissional para nutricionistas para gestão de planos alimentares, pacientes, avaliações físicas e agenda.

## Tecnologias
- **Frontend**: React 19, TypeScript, Tailwind CSS
- **Backend/DB**: Firebase Auth & Realtime Database
- **Gráficos**: Recharts
- **Relatórios**: jsPDF, html2canvas

## Setup do Ambiente
1. Clone o repositório.
2. Crie um arquivo `.env` baseado no `.env.example`.
3. Preencha as chaves do seu projeto Firebase.
4. Execute `npm install` e `npm run dev`.

## Estrutura do Banco de Dados (RTDB)
O projeto utiliza uma estrutura plana para garantir performance em índices:
- `/pacientes/$uid`: Cadastros de pacientes por nutricionista.
- `/planos`: Planos alimentares (indexados por `idProfissional`).
- `/avaliacoes`: Avaliações antropométricas.
- `/agendamentos`: Consultas marcadas.
- `/alimentos`: Base nutricional global (TACO).

## Segurança
As regras do Firebase garantem que cada profissional acesse apenas seus próprios dados (`auth.uid === data.idProfissional`).
