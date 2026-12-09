import java.util.Vector;

import org.teavm.jso.JSBody;
import org.teavm.jso.JSFunctor;
import org.teavm.jso.JSObject;

/**
 * Browser entry point for HotScheme, compiled to JavaScript by TeaVM.
 *
 * It drives the interpreter exactly as the old applet's TopPanel did: one
 * GUILispTerminal, fed a chunk of source per submission, with the output
 * collected afterwards. main() publishes globalThis.hotschemeEval(src) so the
 * page (or node) can call it.
 */
public class WebScheme
{
    @JSFunctor
    public interface EvalFunction extends JSObject
    {
        String eval(String source);
    }

    private static GUILispTerminal term;
    private static LispInterpreter interp;

    public static void main(String[] args)
    {
        init();
        // An anonymous class rather than WebScheme::eval: TeaVM 0.14 fails on
        // lambdas that implement a @JSFunctor interface.
        publish(new EvalFunction()
        {
            public String eval(String source)
            {
                return WebScheme.eval(source);
            }
        });
    }

    static void init()
    {
        term = new GUILispTerminal();
        try
        {
            interp = LispInterpreter.makeCore(term);
        }
        catch(SchemeException e)
        {
            term.println("HotScheme failed to start: " + e.Print());
        }
    }

    public static String eval(String source)
    {
        term.setInput(source);
        try
        {
            interp.read_eval_print_loop(term);
        }
        catch(Throwable t)
        {
            // Bugs the 1998 interpreter never caught (e.g. dotted pairs, or
            // printing a self-referencing environment, which overflows the
            // stack) would otherwise surface as raw JavaScript exceptions.
            term.println("HotScheme internal error: "
                + (t instanceof StackOverflowError ? "stack overflow" : t.toString()));
        }
        StringBuilder out = new StringBuilder();
        Vector lines = term.getOutput();
        for(int i = 0; i < lines.size(); i++)
            out.append(lines.elementAt(i));
        return out.toString();
    }

    @JSBody(params = { "f" }, script = "globalThis.hotschemeEval = f;")
    private static native void publish(EvalFunction f);
}
