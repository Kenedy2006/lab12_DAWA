import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  try {
    const author = await prisma.author.create({
      data: {
        name: 'Autor de Prueba',
        email: 'autor@test.com',
        bio: 'Bio de prueba'
      }
    })
    console.log('Autor creado:', author)
  } catch (error) {
    console.error('Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

main()