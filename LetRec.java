

class LetRec extends LetFamily
{
    protected LetRec(LispTerminal lisp_term, Environment penv)
        throws SchemeException
    {
        super(lisp_term, penv, LispInterpreter.LETREC_NAME);

        SchemeObject args =
            SchemeObject.make(lisp_term, LIST_REST, local_env);

        lambda_exp   =
            SchemeObject.Lambda(
                list_of_nth_items(SchemeObject.False, args.first(), 0),
                args.second(),
                local_env);
        actuals = list_of_nth_items(SchemeObject.False, args.first(), 1);
        formals = list_of_nth_items(SchemeObject.False, args.first(), 0);
        body    = args.second();
    }


// letrec's initial values are evaluated in the new frame, so the
//   procedures being defined can refer to each other.
    public SchemeObject Eval(Environment env)
        throws SchemeException
    {
        Environment frame = new Environment(env, LispInterpreter.LETREC_NAME);
        frame.AddList(formals);
        frame.AssignList(formals, actuals.Evargs(frame));

        return body.Eval(frame);
    }


    private SchemeObject formals = null;
    private SchemeObject body    = null;
}
