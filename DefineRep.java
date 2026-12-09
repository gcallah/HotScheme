

class DefineRep extends SyntacticalForm
{
    protected DefineRep(String s) { super(s); }


    public final SchemeObject Apply(SchemeObject args, Environment env)
        throws SchemeException
    {
// Defining a name that already exists replaces it, as in standard
//   Scheme (it used to be an error).
        return LispInterpreter.getGlobalEnv().Define(
            (args.first()).Write(), (args.second()).Eval(env));
    }
}
