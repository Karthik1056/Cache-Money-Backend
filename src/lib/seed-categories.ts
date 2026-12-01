import { prisma } from '@/lib/prisma';

const DEFAULT_CATEGORIES = [
  { name: 'Salary', icon: 'wallet', color: '#10B981', isIncome: true },
  { name: 'Food & Dining', icon: 'utensils', color: '#F59E0B', isIncome: false },
  { name: 'Groceries', icon: 'shopping-bag', color: '#10B981', isIncome: false },
  { name: 'Transport', icon: 'car', color: '#06B6D4', isIncome: false },
  { name: 'Utilities', icon: 'zap', color: '#8B5CF6', isIncome: false },
  { name: 'Rent & PG', icon: 'home', color: '#2F56FF', isIncome: false },
  { name: 'Shopping', icon: 'shopping-bag', color: '#F43F5E', isIncome: false },
  { name: 'Subscriptions', icon: 'film', color: '#8B5CF6', isIncome: false },
  { name: 'Health & Fitness', icon: 'heart', color: '#10B981', isIncome: false },
];

export async function seedUserCategories(userId: string) {
  await prisma.category.createMany({
    data: DEFAULT_CATEGORIES.map((c) => ({ ...c, userId })),
    skipDuplicates: true,
  });
}
