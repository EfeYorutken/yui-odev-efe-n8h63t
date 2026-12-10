# requirements
+ [-] create users
+ [-] assign different users to multiple accounts
+ [-] queries
    + [-] money
    + [-] account details (q1)
    + [-] account active or not (q2)
    + [-] account activities(q7)
    + [-] action history
        + [-] filtering
            + [-] date
            + [-] range of dates
            + [-] by money moved
        + [-] paging
            + page1, page2 etc
        + [-] action details (q3)

+ [-] account operations
    + [-] unique id per operation
    + [-] operation state
        + waiting, successfull, failed(becaues) etc
        > how will state transition work
    + [-] put money in
    + [-] pull money out
    + [-] send money
    + [-] payment
        + [-] does the account have enough money
        + [-] take money out

+ [-] reporting
    + [-] money IO
        + [-] monthly, weekly, daily
    + [-] financial behavior (q4)
    + [-] statistics on successfull/unsuccessful actions

## techstack
+ [ ] backend
    + [ ] java
    + [ ] c#
    + [x] node

+ [ ] database
    + [ ] oracle
    + [ ] mysql
    + [ ] postgres
+ [ ] restful api

## important
+ [ ] database design must reflect the actual db schema
+ [ ] financial operations should be safe
    + dont loose data
+ [ ] operation history must be such that no records will be deleted
+ [ ] validation and error handling
+ [ ] codebase : readable, modular, extensible
+ [ ] unit & integration tests
+ [ ] api documantation
+ [ ] the project should be docker composed
+ [ ] README for setup and running
+ [ ] docs, describing the technical desicions and achitecture

# questions i have
+ [ ] q1 : what are the account details
    + nothing specic
    + it is more so about your interpretation and how you implement it
+ [ ] q2 : what is an 'active' or 'passive' account
    + 
+ [ ] q3 : what are these details
+ [ ] q4 : what does this mean
+ [ ] q5 : should there be a default account created along with a user
+ [ ] q6 : what are the account details that should be submitted at user creation
+ [ ] q7 : what are the account acitivies that need to be listed

# questions i they will have
+ why this architecture
+ which architectures did you eliminate and why
+ how do different functionalities behave under load

# assumptions
- [ ] same user can not create different accounts using the same *account detail*s
+ [ ] many different accounts with no name can exist
+ [ ] the 'type' of a transaction is one of the following (q)
    + deposit
    + sending
    + withdrawl

# my notes
+ in [backend](backend.md), most of the endpoints which have overloads can be re-written
    to differantiate their implementation based on http methods. makes the api cleaner
    and more idiomatic
    > [DEP]
    + eg, `handle_money_io`: post for withdraw, put for send, etc
    + [TODO]
+ in [backend](backend.md), `handle_money_io` has a problematic flow. determine
    the payload to be sent dependin
+ each db operation (not all probably but you will understand) will have an effect
    of type `transaction`. add that in [TODO]
+ determine the state change paradigma for requests (send money, deposite etc) [TODO]
+ skipping over report creation flow in [user story](user_story.md) for now, implement that in [backend](backend.md)
+ in [user story](user_story.md) some actions result in request-state-changes, which
    i skipped over for the time being. make the appropriate changes depending on
    the state change mechanism you decide on [TODO]

# dev cycle
+ [story](user_story.md)
