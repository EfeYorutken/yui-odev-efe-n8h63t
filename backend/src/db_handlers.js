import { drizzle } from 'drizzle-orm/node-postgres';
import { users, accounts } from './db/schema.ts';
import { eq, count } from 'drizzle-orm';
const db = drizzle(process.env.DATABASE_URL);
export const withdraw_money_from = (self, amount) => {
    console.log(`[db handler] withdrawing ${amount} from ${JSON.stringify(self)}`);
};
export const create_user = (username, password) => {
    console.log(`[db handler] creating user name ${username} with pass ${password}`);
};
export const send_money_to = (from, to, amount) => {
    console.log(`[db handler] transferring money between ${JSON.stringify(from)} and ${JSON.stringify(to)}`);
};
export const can_reduce_by_amount = (account, amount) => {
    console.log(`[db handler] checking if ${JSON.stringify(account)} has funds to reduce ${amount}`);
};
export const get_account_details = (account_id) => {
    console.log(`[db handler] getting account details for account id ${account_id}`);
};
export const get_user_balance = (user_id) => {
    console.log(`[db handler] getting balance for user id ${user_id}`);
};
export const get_action_history_all = (user_id) => {
    console.log(`[db handler] getting the entire history of user id ${user_id}`);
};
export const get_action_history_by_balance_change = (user_id, delta_bal) => {
    console.log(`[db handler] getting history of user id ${user_id} sorted by delta balance ${delta_bal}`);
};
export const get_action_history_of_type = (user_id, type) => {
    console.log(`[db handler] getting history of user id ${user_id} filtered with type ${type}`);
};
export const get_action_history_between_date = (user_id, begin_date, end_date) => {
    console.log(`[db handler] getting history of user id ${user_id} filtered date range [${begin_date}, ${end_date}]`);
};
export const user_exists = async (user_name) => {
    return db.select({ count: count() })
        .from(users)
        .where(eq(users.username, user_name))
        .then(x => { return x.at(0)?.count != 0; })
        .catch(err => { throw new Error(`selection from users errored ${err}`); });
};
export const account_exists = async (account) => {
    if (account.account_name == null) {
        return false;
    } //many different accounts with no name can exist
    return db.select({ count: count() })
        .from(users)
        .where(eq(accounts.account_name, account.account_name))
        .then(x => { return x.at(0)?.count != 0; })
        .catch(err => { throw new Error(`selection from accounts errored ${err}`); });
};
export const create_account = async (account) => {
    await db.insert(accounts).values({
        account_name: account.account_name,
        owner: account.owner,
        balance: '0'
    });
};
export const add_account_to_user = (user_id, account) => {
    console.log(`[db handler] conneting ${JSON.stringify(account)} to user id ${user_id}`);
};
