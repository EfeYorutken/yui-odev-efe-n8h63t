# legend
+ `text`! => the endpoind/function text might error
+ > text : text is required by some other component
+ +u : function/endpoint requires user information (like session id or smt)
    implicitly
+ [OH] : on hold, becuase implementation requires the answer to some question

# public api
+ `create_user`!
    + [EXPECTS] user_name, passowrd, some _account details_(q6)
    + calls `user_exists` of db handler with user_name, 
        + if `error_code`
            + if error_code_user_name_exists
                + return error & 'user by this name exists'
            + if error_code_user_details_exists
                + return error & 'user with ${details} exits exists'
        + else
            + calls on `insert_user` of db handler
            + return ok

+ `create_account`!+u
    + [EXPECTS] *account details*, *passive or not*
    > db needs M:1 relation between account and user
    + if `account_exist`
        + return error 'account exists'
    + else
        + new_account = call `create_account` with *account details*, *passive or not*
        + call `add_account_w_user` with user and new_account

+ `get_account_details`+u
    + [WOULD_LIKE] filter option
        > can be a date range, price range or type of action
        + if filter == date range
        + [TODO] check the user_stroy for `get_account_details`, not sure what to do here

+ `handle_money_io`!+u
    + [EXPECTS] amount, self_account
    + [WOULD_LIKE] reciever_account amount

    + send
        + [EXPECTS] self_account, reciever_account, amount, reciever_account_details
        + if not `can_reduce_by_amount` amount self_account
            + error_insufficient_funds
        + if not `account_exist` reciever_account and not `account_exist` self_account
            + error_account_not_found
        + call `send_money_to` self_account, reciever_account, amount
        + return OK

    + withdraw
        + [EXPECTS] self_account, amount
        + if not `can_reduce_by_amount` amount self_account
            + error_insufficient_funds
        + if not `account_exist` reciever_account and not `account_exist` self_account
            + error_account_not_found
        + call `withdraw_money_from` self_account, amount
        + return OK

    + deposite
        + same thing as withdraw, just the other way around

# internal functionality

# db handler

+ `withdraw_money_from`+u
    + [EXPECTS] self_account, amount
    + check account existence, check funds, substract

+  `send_money_to`+u
    + [EXPECTS] reciever_account, self_account, amount
    + insert into transactions values (u, reciever_account, amount)
    + alter table accounts balance -= amount where account.id = u.account
    + alter table accounts balance += amount where account.id = reciever_account

+ `can_reduce_by_amount`+u
    + [EXPECTS] amount, self_account
    + return ${select balance from accounts 
        where account_id = self_account and where balance >= amount}
        .length > 0
    + probably a significantly better way to do this. this versions delivers the point

+ `get_account_details`+u

+ `get_user_balance`+u
    > return ${select `balance` from users where user.id = u.id}

+ `get_account_activness`+u
    + [OH]

+ `get_action_history_all`+u
    + return ${select * from actions where participant1 == u or where participant2 == u}

+ `get_action_history_by_balance_change`+u
    + [EXPECTS] lower, higher (inclusive) amounts
    + select and return

+ `get_action_history_of_type`+u
    + [EXPECTS] type
    + select and return

+ `get_action_history_between_date`
    + [EXPECTS] lower, higher (inclusive) dates
    + select and return

+ `insert_user`
    + [EXPECTS] user_name, passowrd, some _account details_(q6)
    + insert into users <user>

+ `user_exists`
    + [EXPECTS] user_name, some _account details_(q6)
    + if ${select * from users where user_name == u.user_name}.lenght != 0
        + return error_code_user_name_exists
    + if ${select * from users where user_details == u.user_details}.lenght != 0
        + return error_code_user_details_exists
    + return `false`

+ `account_exist`+u
    + [EXPECTS] account_name, some _account details_(q6)
    + return ${select * from account2user where user = user}.length != 0

+ `create_account`
    + [EXPECTS] *account details*
    + instert into `accounts` *account details*
    + return new_account.id

+ `add_account_w_user`+u
    + [EXPECTS] account_id
    + insert into `acctoun2user` account, user
