# Confra Benenutri: sorteio de mesas

A pessoa lê o QR, informa nome e CPF e recebe a mesa na hora. São 12 mesas
de 8 lugares (96 pessoas).

| Endereço | Para quem | O que faz |
|---|---|---|
| `/` | convidados, pelo QR | nome e CPF, sorteio e mesa |
| `/telao` | projetor | QR e as 12 mesas enchendo ao vivo, sem dado pessoal |
| `/cartaz` | impressão | cartaz A4 com o QR |
| `/painel` | organização, com senha | o controle da festa |

No painel dá para:

- ver as 12 mesas enchendo e quem está em cada uma;
- adicionar alguém à mão, sorteando ou escolhendo a mesa (vale com o cadastro encerrado);
- corrigir o nome, mudar de mesa ou trocar de lugar com alguém de uma mesa cheia;
- reservar uma mesa: ela sai do sorteio e só a organização põe gente nela;
- abrir e encerrar o cadastro, baixar a lista e zerar depois dos testes.

## Como o sorteio distribui

Cada pessoa é sorteada entre as mesas com **menos gente naquele momento**. É
aleatório, mas nenhuma mesa fica mais de uma pessoa à frente de outra. Só uma
mudança feita no painel abre diferença maior, e os próximos sorteios a
preenchem. Cada CPF é sorteado uma vez só: quem tenta de novo vê a mesa que já tinha. Para sortear alguém outra vez, a organização remove a pessoa no painel. Depois da 96ª pessoa, o
sistema avisa que acabou.

O nome das mesas e a quantidade de lugares ficam em
[`compartilhado/mesas.ts`](compartilhado/mesas.ts).

## Publicar na Vercel

A Vercel não guarda arquivos, então os cadastros ficam num banco Postgres (Neon)
ligado ao projeto. As tabelas se criam sozinhas no primeiro acesso.

1. Ponha esta pasta num repositório **privado** do GitHub.
2. Na Vercel, **Add New > Project**, escolha o repositório. Em **Environment
   Variables**, crie `ADMIN_SENHA` com a senha do painel (8 caracteres ou mais;
   o painel fica na internet e tem CPF, use uma senha longa). **Deploy**.
3. No projeto, aba **Storage**: crie um banco **Neon** na região **São Paulo** e
   conecte ao projeto. Isso cria a variável `DATABASE_URL`.
4. Aba **Deployments**, no último: **Redeploy**, para ele enxergar o banco.
5. Abra `https://<projeto>.vercel.app/painel` e entre.

O resto já está configurado: [`vercel.json`](vercel.json) diz como montar e
[`scripts/vercel.ts`](scripts/vercel.ts) monta. A API é uma função só, em São Paulo.

### Publicar uma mudança

O site é publicado direto do computador; enviar para o GitHub não publica nada.
O CLI mais novo da Vercel falha no Windows, por isso a versão 48:

```bash
npm run build:vercel
npx -y vercel@48 deploy --prebuilt --prod --yes
```

### No dia

1. Abra `/telao` no endereço público (`https://<projeto>.vercel.app`) e leia o QR
   com um celular. O QR aponta para o endereço em que o telão foi aberto: os
   endereços de teste que a Vercel cria a cada publicação pedem login.
2. Faça um ou dois sorteios de teste.
3. Em `/painel`, use **Zerar sorteio**.
4. Imprima o `/cartaz` para a entrada.

### Depois da festa

Baixe a lista, se precisar, e apague os CPFs: **Zerar sorteio** no painel, ou
apague o banco na aba Storage da Vercel.

## Rodar no computador

Node 24 ou mais novo.

```bash
npm install
cp .env.example .env   # preencha ADMIN_SENHA
npm run build
npm start              # http://localhost:3080
```

Sem `DATABASE_URL`, o banco é um Postgres embutido, na pasta `dados`.

`npm test` confere o sorteio e o servidor. Para mexer nas telas, deixe
`npm run dev:api` e `npm run dev` abertos.

Para testar com o celular antes de publicar, ponha `HOST=0.0.0.0` no `.env` e abra o
telão pelo IP do computador na rede (por exemplo `http://192.168.0.10:3080/telao`).

## Design

Segue [`docs/design.md`](docs/design.md), com três acréscimos:

- tokens `--palco*` e `--qr-*` em `src/index.css`, nos dois temas;
- `src/components/confra.tsx`, o vocabulário da festa (a peça BN, a mesa redonda do telão, campos grandes para celular), e `src/components/painel.tsx`, o do painel no celular;
- a animação do sorteio: o BN gira, passa pelos números e para no da mesa, com confete (`src/components/confete.tsx`). Respeita "reduzir movimento".

O design.md (§11.1) só deixa a marca se mexer no menu e no carregamento. Aqui ela
também se anima, na entrada e no sorteio: foi pedido para a festa.
