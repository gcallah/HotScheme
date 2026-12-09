

class LetFamily extends LexicalScopeForm
{
    public LetFamily(LispTerminal lisp_term, Environment penv, String name)
        throws SchemeException
    {
        super(lisp_term, penv, name);
    }


// The initial values are evaluated first (they used to be bound
//   unevaluated, so only constants worked), then the body runs in a new
//   frame, closing over the environment the let is evaluated in.
    public SchemeObject Eval(Environment env)
        throws SchemeException
    {
        return ((Lambda)lambda_exp).closeOver(env).Apply(actuals.Evargs(env), env);
    }


    protected SchemeObject lambda_exp = null;
    protected SchemeObject actuals    = null;
}
