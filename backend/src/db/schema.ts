//make sure the endpoints check for 2 decimals
import {varchar, serial, integer, timestamp,
	pgTable, pgEnum,doublePrecision
    } from 'drizzle-orm/pg-core';

import {and, eq, isNotNull, isNull} from 'drizzle-orm';

export const transaction_state = pgEnum('transaction_state', [
	'WAITING',
	'SUCCESSFULL',
	'FAILED'
]);

export const users = pgTable('users', {
	id : serial().primaryKey(),
	username : varchar('username', { length : 80 }).notNull(),
	password : varchar('password', { length : 80 }).notNull(),
});

//commonalities can be implemented via db inheritance
export const accounts = pgTable('accounts', {
	id : serial('id').primaryKey(),
	account_name : varchar('account_name', { length : 80 }).default('').notNull(),
	balance : doublePrecision('balance').notNull().default(0),
	owner : integer('owner').references(()=>{ return users.id })
});

export const sendings = pgTable('sendings', {
	id : serial('id').primaryKey(),
	from : serial('from').references(()=>{ return accounts.id; }),
	to : serial('to').references(()=>{ return accounts.id; }),
	amount : doublePrecision('amount').notNull(),
	state : transaction_state('state').notNull().default('WAITING'),
	date : timestamp().defaultNow().notNull()
})

export const withdrawls = pgTable('withdrawls', {
	id : serial('id').primaryKey(),
	account : serial('account').references(()=>{ return accounts.id }),
	amount : doublePrecision('amount').notNull(),
	state : transaction_state('state').notNull().default('WAITING'),
	date : timestamp('date').defaultNow().notNull()
})

export const deposits = pgTable('deposits', {
	id : serial('id').primaryKey(),
	account : serial('account').references(()=>{ return accounts.id }),
	amount : doublePrecision('amount').notNull(),
	state : transaction_state('state').notNull().default('WAITING'),
	date : timestamp('date').defaultNow().notNull()
})
