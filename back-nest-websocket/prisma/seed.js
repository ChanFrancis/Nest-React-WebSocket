const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash('Password123.', 10);

  // Users
  const admin = await prisma.user.upsert({
    where: { email: 'admin@chat.local' },
    update: {},
    create: {
      email: 'admin@chat.local',
      username: 'admin',
      passwordHash: password,
      role: 'ADMIN',
      isEmailVerified: true,
      displayColor: '#4F46E5',
    },
  });

  const alice = await prisma.user.upsert({
    where: { email: 'alice@chat.local' },
    update: {},
    create: {
      email: 'alice@chat.local',
      username: 'alice',
      passwordHash: password,
      role: 'USER',
      isEmailVerified: true,
      displayColor: '#EC4899',
    },
  });

  const bob = await prisma.user.upsert({
    where: { email: 'bob@chat.local' },
    update: {},
    create: {
      email: 'bob@chat.local',
      username: 'bob',
      passwordHash: password,
      role: 'USER',
      isEmailVerified: true,
      displayColor: '#10B981',
    },
  });

  const charlie = await prisma.user.upsert({
    where: { email: 'charlie@chat.local' },
    update: {},
    create: {
      email: 'charlie@chat.local',
      username: 'charlie',
      passwordHash: password,
      role: 'USER',
      isEmailVerified: true,
      displayColor: '#F59E0B',
    },
  });

  // Salon général (tous membres)
  const general = await prisma.room.upsert({
    where: { id: 'general-room-id' },
    update: {},
    create: {
      id: 'general-room-id',
      name: 'général',
      isPublic: true,
      isGeneral: true,
    },
  });

  for (const u of [admin, alice, bob, charlie]) {
    await prisma.roomMember.upsert({
      where: { roomId_userId: { roomId: general.id, userId: u.id } },
      update: {},
      create: { roomId: general.id, userId: u.id, canSeeHistoryFrom: null },
    });
  }

  // Salon #dev (public) — admin, alice, bob
  const dev = await prisma.room.upsert({
    where: { id: 'dev-room-id' },
    update: {},
    create: { id: 'dev-room-id', name: 'dev', isPublic: true },
  });

  for (const u of [admin, alice, bob]) {
    await prisma.roomMember.upsert({
      where: { roomId_userId: { roomId: dev.id, userId: u.id } },
      update: {},
      create: { roomId: dev.id, userId: u.id, canSeeHistoryFrom: null },
    });
  }

  // Salon #design (privé) — alice, charlie
  const design = await prisma.room.upsert({
    where: { id: 'design-room-id' },
    update: {},
    create: { id: 'design-room-id', name: 'design', isPublic: false },
  });

  for (const u of [alice, charlie]) {
    await prisma.roomMember.upsert({
      where: { roomId_userId: { roomId: design.id, userId: u.id } },
      update: {},
      create: { roomId: design.id, userId: u.id, canSeeHistoryFrom: null },
    });
  }

  // Messages #général
  const gMsg1 = await prisma.message.create({
    data: { roomId: general.id, authorId: admin.id, content: 'Bienvenue sur le chat ! 👋' },
  });
  const gMsg2 = await prisma.message.create({
    data: { roomId: general.id, authorId: alice.id, content: 'Merci, contente d\'être là !' },
  });
  const gMsg3 = await prisma.message.create({
    data: { roomId: general.id, authorId: bob.id, content: 'Salut tout le monde 🙂' },
  });
  await prisma.message.create({
    data: { roomId: general.id, authorId: charlie.id, content: 'Hello ! On commence quand ?' },
  });
  await prisma.message.create({
    data: { roomId: general.id, authorId: admin.id, content: 'Dès maintenant. Bonne session à tous !' },
  });

  // Messages #dev
  const dMsg1 = await prisma.message.create({
    data: { roomId: dev.id, authorId: alice.id, content: 'J\'ai poussé la PR pour le module auth, quelqu\'un peut review ?' },
  });
  const dMsg2 = await prisma.message.create({
    data: { roomId: dev.id, authorId: bob.id, content: 'Je regarde ça ce soir.' },
  });
  await prisma.message.create({
    data: { roomId: dev.id, authorId: admin.id, content: 'Les tests passent en local ?' },
  });
  await prisma.message.create({
    data: { roomId: dev.id, authorId: alice.id, content: 'Oui, tous au vert ✅' },
  });
  await prisma.message.create({
    data: { roomId: dev.id, authorId: bob.id, content: 'Nickel, je merge demain matin.' },
  });

  // Messages #design
  await prisma.message.create({
    data: { roomId: design.id, authorId: alice.id, content: 'J\'ai mis à jour la palette de couleurs dans Figma.' },
  });
  await prisma.message.create({
    data: { roomId: design.id, authorId: charlie.id, content: 'Super ! Le nouveau violet est beaucoup mieux.' },
  });
  await prisma.message.create({
    data: { roomId: design.id, authorId: alice.id, content: 'On garde le même radius pour les boutons ?' },
  });
  await prisma.message.create({
    data: { roomId: design.id, authorId: charlie.id, content: 'Oui, 12px c\'est bien, cohérent avec les cards.' },
  });

  // Réactions
  await prisma.reaction.createMany({
    skipDuplicates: true,
    data: [
      { messageId: gMsg1.id, userId: alice.id, emoji: '👍' },
      { messageId: gMsg1.id, userId: bob.id, emoji: '👍' },
      { messageId: gMsg1.id, userId: charlie.id, emoji: '❤️' },
      { messageId: gMsg2.id, userId: admin.id, emoji: '❤️' },
      { messageId: gMsg3.id, userId: alice.id, emoji: '😂' },
      { messageId: dMsg1.id, userId: admin.id, emoji: '👍' },
      { messageId: dMsg1.id, userId: bob.id, emoji: '👍' },
      { messageId: dMsg2.id, userId: alice.id, emoji: '🔥' },
    ],
  });

}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
