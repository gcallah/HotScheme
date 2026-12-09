

class Lambda extends FuncRep
{
    Lambda(LispTerminal lisp_term, Environment penv)
        throws SchemeException
    {
        local_env = new Environment(penv, "lambda");

        formals = SchemeObject.make(lisp_term, START, local_env);

        local_env.AddList(formals);
        func_body = SchemeObject.make(lisp_term, START, local_env);
    }


    Lambda(SchemeObject frmls, SchemeObject func, Environment lenv)
        throws SchemeException
    {
        local_env = lenv;

        local_env.AddList(formals = frmls);

        func_body = func;
    }


// a closure: the same procedure text, remembering where it was created
    private Lambda(Lambda proc, Environment env)
    {
        local_env = proc.local_env;
        formals   = proc.formals;
        func_body = proc.func_body;
        closure_env = env;
    }


// Evaluating a lambda expression makes a closure over the environment
//   it is evaluated in, so the procedure can see those variables later.
    public SchemeObject Eval(Environment env)
    {
        return closeOver(env);
    }


    public Lambda closeOver(Environment env)
    {
        return new Lambda(this, env);
    }


// Each call gets a fresh frame for its parameters. (Calls used to share
//   one environment per lambda, so a recursive call clobbered its
//   caller's parameters.)
    public SchemeObject Apply(SchemeObject actuals, Environment env)
        throws SchemeException
    {
        Environment frame = new Environment(
            (closure_env != null) ? closure_env : env, "lambda");
        frame.AddList(formals);
        frame.AssignList(formals, actuals);

        return func_body.Eval(frame);
    }


    public void SetEnv(Environment old_env, Environment new_env)
        throws SchemeException
    {
        if(local_env.GetParentEnv() == old_env) local_env.SetParentEnv(new_env);
    }


// private data:
    private Environment  local_env  = null;

    private SchemeObject formals    = null;
    private SchemeObject func_body  = null;
    private Environment  closure_env = null;
}
