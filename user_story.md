> legend
    + **text** => an action
    + _text_(qx) => answer needed, question of which is in the notes qx
    + `text`state => something technical, like a codeblock or an endpoint
        + state : if X, in the not user_story
    + __text__(relation) => conditional, relations state determines if this portion is done
    + *text*(relation) => relation determines the content of the text
    + > text(relation) => text determines some quality of relation
    + !!(`text`state) => needs an api named text
        + state : if X, in the not user_story
    + *text* => work on this
    + <text> => requeires a type named text
    + [EXPECTS] => the endpoind expects some value

+ user **engages** with !!(`create_user`)
    + submits
        + user name
        + password
        + create default user account(q5)
        + some of the _account details_(q6)
    + if `create_user` throws
        + if `ok` returns
            + 'wellcome to hire me inc, you can log in now'
        + else
            + 'you have made a mistake ${error_text}'

+ __user creates an account__(if q5 is no) !!(`create_account`)
    (needs *account details*, *passive or not*)
    + *account details*(q6)
        + *passive or not*(q2)
        > attributes of the account (database schema)
    > can create multiple accounts (db needs mapping from user to accounts)

+ use checks account details !!(`get_account_details`)
    + balance
    + _account details_(q6)
    + account activities
    + _account activeness_(q2)
    + action history
        + filtering by date, range of dates and delta balance
        + pages
        + _action details_(q3)

+ backend gets `get_account_details`
    + [WOULD_LIKE] filter option
        + returns all details filtered if the filter is applicable to the detail

> user **does** an action !!(`handle_money_io`)
    (what needs to be done with the money(send, withdraw etc), amount, recipient optional)
    + send money
        > needs the account id for the recipient (!!(`handle_money_io`))
    + deposite money
        > !!(`handle_money_io` amount needed)
    + withdraw money
        > !!(`handle_money_io` amount needed)

+ user pays for something
    + call on `handle_money_io` with `send money`
        + store this differently

+ back end gets the request !!(`handle_money_io`)
    + [EXPECTS] amount
    + [WOULD_LIKE] account id, for sending money
    + if send money
        + checks `is_viable_spending`
        + if ok
            + *create request for transaction in wait* with 
                `move_money_between` (needs from, to, amount)
    + if deposite money
        + *moves money into db*
    + withdraw
        + calls `is_viable_spending`, if ok, *request created in waiting*

    + if op ok, send appropirate responce
    + if op not ok, send reason and error code

> user asks for report !!(`get_report`) (requires type of the report <report_type>)
    + report type
        > calls `get_money_report` [TODO] (<requires monthly_weekly_dail>)
    + _financial behavior_(q4) [TODO]
    + success/fail statistics

+ backend gets the request !!(`get_report`)
    + if report type
        + [EXPECTS] <report_type> report_type
            + calls `get_money_report` with rt
                + `get_money_report`
                    + if rt : monthly => *db section queries money input output for the month*
                    + if rt : weekly => *db section queries money input output for the week*
                    + if rt : daily => *db section queries money input output for the day*
    + if *financial behavior*
        + [TODO]
    + if success_fail
        + calls `get_success_fail`
            + `get_success_fail`
                + *db section queries all the transactions and returns fail/success stuff*

> [backend](backend.md)
