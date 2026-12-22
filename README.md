# Amigos de Merda (versão com servidor)

Jogo de festa de votação para 3 a 22 jogadores. Cada rodada tem uma carta ("Quem é mais capaz de…?"),
todos votam num amigo, quem tem mais votos leva a carta e o primeiro a juntar 5 é o Amigo de Merda.
Empate: todos os empatados levam a carta.

## Como funciona
- `server.js` entrega o `index.html` e repassa mensagens entre anfitrião e convidados. Não conhece as regras.
- As regras rodam no navegador do anfitrião (precisa manter a aba aberta).
- Os jogadores precisam abrir o site pelo **link** (não pelo arquivo baixado).

## Rodar no seu PC
```
npm install
npm start
```
Abra `http://localhost:3000`. Amigos na mesma rede Wi-Fi abrem `http://IP-DO-SEU-PC:3000`.

## Colocar na internet (ex.: Render, plano gratuito)
1. Suba esta pasta para um repositório no GitHub.
2. No Render: New → Web Service → escolha o repositório.
3. Build Command: `npm install` · Start Command: `npm start` · Plan: Free.
4. O link `https://nome.onrender.com` é o que você manda no grupo.
   No plano gratuito o servidor dorme depois de uns 15 min parado; a primeira visita demora cerca de 1 minuto.

## Status
Testado: partida completa com 4 jogadores simulados (lobby, votos, empate, fim, jogar de novo, encerrar sala).
Não testado: celular real, hospedagem real.
