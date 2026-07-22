import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';

import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';


describe('CollabBoard flows (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const createdUserIds: number[] = [];
  const createdBoardIds: number[] = [];

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

   
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );

    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    // Delete children before parents (cards -> outbox is FK-free so no
    // ordering needed there; boards -> users last).
    await prisma.card.deleteMany({ where: { boardId: { in: createdBoardIds } } });
    await prisma.board.deleteMany({ where: { id: { in: createdBoardIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await app.close();
  });

  async function registerAndLogin(emailPrefix: string) {
    const email = `${emailPrefix}-${Date.now()}@test.com`;

    const registerRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ name: 'Test User', email, password: 'parola123' })
      .expect(201);

    createdUserIds.push(registerRes.body.id);

    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: 'parola123' })
      .expect(201);

    return { token: loginRes.body.access_token as string, userId: registerRes.body.id as number };
  }

  
  it('creeaza un card prin API si il regaseste pe board', async () => {
    const { token } = await registerAndLogin('e2e-crud');

    const boardRes = await request(app.getHttpServer())
      .post('/boards')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Board e2e' })
      .expect(201);

    createdBoardIds.push(boardRes.body.id);

    const cardRes = await request(app.getHttpServer())
      .post('/cards')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Card creat din test', status: 'TODO', boardId: boardRes.body.id })
      .expect(201);

    expect(cardRes.body.title).toBe('Card creat din test');

    const listRes = await request(app.getHttpServer())
      .get(`/cards/board/${boardRes.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(listRes.body).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: cardRes.body.id })]),
    );
  });

  
  it('scrie in outbox_events doar cand statusul se schimba SI cardul are assignee', async () => {
    const { token } = await registerAndLogin('e2e-outbox');
    const assignee = await registerAndLogin('e2e-outbox-assignee');

    const boardRes = await request(app.getHttpServer())
      .post('/boards')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Board outbox e2e' })
      .expect(201);

    createdBoardIds.push(boardRes.body.id);

    // Card fara assignee -> schimbarea statusului nu trebuie sa scrie in outbox.
    const cardNoAssignee = await request(app.getHttpServer())
      .post('/cards')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Card fara assignee', status: 'TODO', boardId: boardRes.body.id })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/cards/${cardNoAssignee.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'DONE' })
      .expect(200);

    const outboxForCardWithoutAssignee = await prisma.outboxEvent.findMany({
      where: { payload: { path: ['cardId'], equals: cardNoAssignee.body.id } },
    });
    expect(outboxForCardWithoutAssignee).toHaveLength(0);

    // Card CU assignee -> schimbarea statusului trebuie sa scrie exact un
    // eveniment in outbox.
    const cardWithAssignee = await request(app.getHttpServer())
      .post('/cards')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Card cu assignee',
        status: 'TODO',
        boardId: boardRes.body.id,
        assigneeId: assignee.userId,
      })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/cards/${cardWithAssignee.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'DONE' })
      .expect(200);

    const outboxForCardWithAssignee = await prisma.outboxEvent.findMany({
      where: { payload: { path: ['cardId'], equals: cardWithAssignee.body.id } },
    });
    expect(outboxForCardWithAssignee).toHaveLength(1);
    expect(outboxForCardWithAssignee[0].status).toBe('PENDING');
  });
});