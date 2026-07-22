CollabBoard

CollabBoard este un board de task-uri colaborativ, stil mini-Trello. Mai mulți useri pot lucra simultan pe același board, iar orice schimbare (card nou, editare, schimbare de status) apare instant la toată lumea, prin WebSocket — fără refresh, fără polling.

Proiect realizat ca parte a unui internship, cu accent pe: autentificare JWT, CRUD validat, actualizări live, import în masă (CSV) cu progres live, sincronizare cu GitHub Issues (idempotentă), notificări prin email (pattern outbox) și procesare asincronă prin cozi (BullMQ + Redis, cu retry și dead-letter queue).

Arhitectură pe scurt:
Backend: NestJS (TypeScript), cu module separate pentru auth, boards, cards, websocket, import, github (sincronizare), notifications și queue.
Frontend: React (Vite), cu un client Socket.IO care se conectează autentificat și ține board-ul curent sincronizat live.
Bază de date: Prisma ORM peste MySQL .
Coadă / broker: Redis + BullMQ, cu cozi separate pentru import CSV și sincronizare GitHub, fiecare cu propria coadă de dead-letter.
Entități principale: User, Board, Card (cu status: TODO / IN_PROGRESS / DONE), ImportJob, InboxEvent (pentru sincronizarea din GitHub) și OutboxEvent (pentru emailuri).

Cerințe preliminare:

Ai nevoie, instalate local, de:
 - Node.js 20+ și npm
 - Redis (rulează local, pe portul implicit 6379) — necesar pentru BullMQ
 - O bază de date MySQL accesibilă 
 - Un cont SendGrid (sau alt provider de email) dacă vrei să testezi trimiterea reală de emailuri
 - Opțional, un token GitHub (personal access token)

Instalare

Clonează repo-ul și instalează dependențele pentru backend și frontend separat:
-git clone <url-repo>
-cd CollabBoard

-cd backend
-npm install

-cd ../frontend
-npm install

Rulare:
1. Pornește Redis (dacă nu rulează deja): redis-server
2. Aplică migrațiile Prisma și generează clientul: 
cd backend
npx prisma migrate deploy
npx prisma generate
3. Pornește backend-ul:
npm run start:dev 
 - Backend-ul pornește pe http://localhost:3000.
4. Pornește frontend-ul, într-un terminal separat:
cd frontend
npm run dev
- Frontend-ul pornește pe http://localhost:5173.
5. Deschide aplicația în browser la http:/localhost:5173, creează un cont (register) și autentifică-te.

Testare:
 - Testele unitare: npm run test:all
 - Real-time: deschide aceeași aplicație în două tab-uri/browsere diferite, autentificat cu useri diferiți, pe același board — creează/editează un card într-un tab și vezi update-ul instant în celălalt.
 - Import bulk CSV: din pagina board-ului, încarcă un fișier CSV cu coloanele title, description, assigneeEmail (sute de rânduri) — vei vedea o bară de progres live, alimentată prin WebSocket, nu un simplu "loading".
 - Sincronizare GitHub: poller-ul rulează automat o dată pe minut (@Cron(CronExpression.EVERY_MINUTE)), dar poate fi declanșat manual și prin POST /github-sync/run (necesită JWT). Rulează-l de două ori consecutiv și verifică în GET /github-sync/inbox-events sau direct pe board că nu apar carduri duplicate.
 - Email la schimbare status: schimbă statusul sau titlul unui card care are un assignee — assignee-ul va primi un email real prin SendGrid. Editează doar descrierea sau schimbă statusul unui card fără assignee — nu se trimite niciun email.