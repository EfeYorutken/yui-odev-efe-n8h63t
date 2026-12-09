import { varchar, serial, numeric, integer, pgTable } from 'drizzle-orm/pg-core';
export const users = pgTable('users', {
    id: serial().primaryKey(),
    username: varchar('username', { length: 80 }).notNull(),
    password: varchar('password', { length: 80 }).notNull(),
});
export const accounts = pgTable('accounts', {
    id: serial('id').primaryKey(),
    account_name: varchar('account_name', { length: 80 }),
    balance: numeric('balance').notNull().default('0'),
    owner: integer('owner').references(() => { return users.id; })
});
export const transactions = pgTable('accounts', {
    id: serial('id').primaryKey(),
    from: serial('from').references(() => { return accounts.id; }),
    to: serial('to').references(() => { return accounts.id; }),
    amount: numeric('amount')
});
