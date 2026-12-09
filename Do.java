

// (do ((i 10 (- i 1)) (a 1 (* a i))) ((eqv? i 0) a))
class Do extends LexicalScopeForm
{
    protected Do(LispTerminal lisp_term, Environment penv)
        throws SchemeException
    {
        super(lisp_term, penv, LispInterpreter.DO_NAME);

        SchemeObject VarValUpdate = SchemeObject.make(lisp_term, START, local_env);
        formals   = list_of_nth_items(SchemeObject.False, VarValUpdate, 0);
        init_vals = list_of_nth_items(SchemeObject.False, VarValUpdate, 1);
        local_env.AddList(formals);

        updates   = list_of_nth_items(SchemeObject.False, VarValUpdate, 2);

        SchemeObject TestRes = SchemeObject.make(lisp_term, START, local_env);
        test = TestRes.first();
        res  = SchemeObject.cons(Begin, TestRes.restl());

        exps = SchemeObject.cons(Begin,
                SchemeObject.make(lisp_term, LIST_REST, local_env));
    }


// Each time the loop runs it gets its own frame for its variables, so a
//   do inside a procedure can see that call's parameters.
    public final SchemeObject Eval(Environment env)
        throws SchemeException
    {
        Environment frame = new Environment(env, LispInterpreter.DO_NAME);
        frame.AddList(formals);
        frame.AssignList(formals, eval_vals(False, init_vals, env));

        while((test.Eval(frame)).Nullp())
        {
            if(!exps.Nullp()) exps.Eval(frame);

            frame.AssignList(formals, eval_vals(False, updates, frame));
        }
        return res.Eval(frame);
    }


    private final SchemeObject eval_vals(SchemeObject evaled, SchemeObject raw,
        Environment env)
        throws SchemeException
    {
        if(raw.Nullp())
            return evaled;
        else
        {
            if(evaled.Nullp())
                return eval_vals(
                    SchemeObject.cons((raw.first()).Eval(env),
                            False),
                        raw.restl(), env);
            else
                return eval_vals(
                    my_append(evaled, (raw.first()).Eval(env)),
                        raw.restl(), env);
        }
    }


    private SchemeObject formals;
    private SchemeObject init_vals;
    private SchemeObject updates;
    private SchemeObject test;
    private SchemeObject res;
    private SchemeObject exps;
}
