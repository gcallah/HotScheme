import java.io.File;
import java.lang.reflect.Method;
import java.net.URL;
import java.net.URLClassLoader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Vector;

/**
 * Test runner for the HotScheme interpreter.
 *
 * Usage: java -cp build/test-classes SchemeTests [-v] file.scm ...
 *
 * A test file is ordinary Scheme with expectation comments:
 *
 *   ;; Section heading (used in failure reports)
 *   (define sq (lambda (x) (* x x)))
 *   (sq 4)
 *   ;=> 16                  last result must print exactly this
 *
 *   (car 5)
 *   ;error: Arg not a list  last result must be an error containing this
 *
 *   ;bug: eq? should be #t for the same symbol
 *   (eq? 'a 'a)
 *   ;=> #t                  a known bug: reported, but doesn't fail the run
 *
 * Every line of code since the previous expectation belongs to the case, and
 * only the last result is checked; an error from an earlier line fails it.
 * Each file runs in its own class loader, so it starts with a fresh global
 * environment, and cases within a file share definitions, top to bottom.
 */
public class SchemeTests
{
    // per file; override with -Dschemetests.timeout=SECONDS
    private static final int TIMEOUT_SECONDS =
        Integer.getInteger("schemetests.timeout", 60);

    // ------------------------------------------------------------ driver

    public static void main(String[] args) throws Exception
    {
        boolean verbose = false;
        List<String> files = new ArrayList<>();
        for(String a : args)
        {
            if(a.equals("-v")) verbose = true;
            else files.add(a);
        }
        if(files.isEmpty())
        {
            System.err.println("usage: SchemeTests [-v] file.scm ...");
            System.exit(2);
        }

        URL classes = SchemeTests.class.getProtectionDomain().getCodeSource().getLocation();
        int[] total = new int[4];   // pass, fail, known bug, bug now passing

        for(String file : files)
        {
            // A fresh loader per file gives the interpreter fresh static state.
            try(URLClassLoader loader = new URLClassLoader(new URL[] { classes },
                    ClassLoader.getPlatformClassLoader()))
            {
                Class<?> isolated = loader.loadClass("SchemeTests");
                Method run = isolated.getMethod("runFileWithTimeout", String.class, boolean.class);
                int[] r = (int[])run.invoke(null, file, verbose);
                for(int i = 0; i < 4; i++) total[i] += r[i];
            }
        }

        System.out.println();
        System.out.println(total[0] + " passed, " + total[1] + " failed, "
            + total[2] + " known bugs"
            + (total[3] > 0 ? ", " + total[3] + " known bugs now pass (remove their ;bug: line)" : "")
            + " in " + files.size() + " file" + (files.size() == 1 ? "" : "s"));
        System.exit(total[1] > 0 ? 1 : 0);
    }


    // Runs one file on a thread with a large stack, giving up after a timeout
    // (a runaway test would otherwise hang the build).
    public static int[] runFileWithTimeout(String file, boolean verbose) throws Exception
    {
        final int[][] result = new int[1][];
        final Throwable[] crash = new Throwable[1];
        Thread t = new Thread(null, () -> {
            try { result[0] = runFile(file, verbose); }
            catch(Throwable e) { crash[0] = e; }
        }, "scheme-tests", 256L * 1024 * 1024);
        t.setDaemon(true);
        t.start();
        t.join(TIMEOUT_SECONDS * 1000L);
        if(t.isAlive())
        {
            System.out.println("TIMEOUT " + file + ": still running after "
                + TIMEOUT_SECONDS + "s (infinite loop?)");
            System.exit(1);
        }
        if(crash[0] != null)
        {
            System.out.println("ERROR " + file + ": " + crash[0]);
            return new int[] { 0, 1, 0, 0 };
        }
        return result[0];
    }


    // ------------------------------------------------------------ one file

    static int[] runFile(String file, boolean verbose) throws Exception
    {
        List<Case> cases = parse(file);

        GUILispTerminal term = new GUILispTerminal();
        LispInterpreter interp = LispInterpreter.makeCore(term);

        int pass = 0, fail = 0, bug = 0, fixed = 0;
        StringBuilder report = new StringBuilder();

        for(Case c : cases)
        {
            List<String> out = eval(interp, term, c.code);
            boolean ok = c.check(out);

            if(c.bug != null)
            {
                if(ok)
                {
                    fixed++;
                    report.append("  NOW PASSES ").append(c.where(file))
                        .append(" (known bug: ").append(c.bug).append(")\n");
                }
                else
                {
                    bug++;
                    if(verbose)
                        report.append("  known bug  ").append(c.where(file))
                            .append(": ").append(c.bug).append("\n");
                }
            }
            else if(ok)
            {
                pass++;
                if(verbose) report.append("  ok         ").append(c.where(file)).append("\n");
            }
            else
            {
                fail++;
                report.append("  FAIL       ").append(c.where(file)).append("\n")
                    .append(indent(c.code, "      | "))
                    .append("      expected ").append(c.describe()).append("\n")
                    .append("      got      ").append(String.join("\n               ", out))
                    .append("\n");
            }
        }

        System.out.println((fail > 0 ? "FAIL " : "ok   ") + new File(file).getName() + "  ("
            + pass + " passed" + (fail > 0 ? ", " + fail + " failed" : "")
            + (bug > 0 ? ", " + bug + " known bugs" : "") + ")");
        System.out.print(report);
        return new int[] { pass, fail, bug, fixed };
    }


    // Feed the source to the interpreter the way the applet and web page do,
    // and return one line per result.
    static List<String> eval(LispInterpreter interp, GUILispTerminal term, String code)
    {
        term.setInput(code);
        try
        {
            interp.read_eval_print_loop(term);
        }
        catch(Throwable t)
        {
            term.println("HotScheme internal error: "
                + (t instanceof StackOverflowError ? "stack overflow" : t.toString()));
        }
        StringBuilder sb = new StringBuilder();
        Vector out = term.getOutput();
        for(int i = 0; i < out.size(); i++) sb.append(out.elementAt(i));

        List<String> lines = new ArrayList<>(Arrays.asList(sb.toString().split("\n", -1)));
        while(!lines.isEmpty() && lines.get(lines.size() - 1).isEmpty())
            lines.remove(lines.size() - 1);
        return lines;
    }


    static boolean isError(String line)
    {
        return line.startsWith("HotScheme error") || line.startsWith("HotScheme internal error");
    }


    // ------------------------------------------------------------ parsing

    static class Case
    {
        int line;            // line number of the expectation
        String section;
        String code;
        String bug;          // non-null for a known bug
        boolean wantError;
        String expected;

        boolean check(List<String> out)
        {
            String last = out.isEmpty() ? "" : out.get(out.size() - 1);
            for(int i = 0; i < out.size() - 1; i++)
                if(isError(out.get(i))) return false;
            if(wantError) return isError(last) && last.contains(expected);
            return !isError(last) && last.equals(expected);
        }

        String describe()
        {
            return wantError ? "an error containing \"" + expected + "\"" : expected;
        }

        String where(String file)
        {
            String first = code.trim().split("\n")[0];
            if(first.length() > 60) first = first.substring(0, 57) + "...";
            return new File(file).getName() + ":" + line
                + (section != null ? " [" + section + "]" : "") + " " + first;
        }
    }


    static List<Case> parse(String file) throws Exception
    {
        List<String> lines = Files.readAllLines(new File(file).toPath(), StandardCharsets.UTF_8);
        List<Case> cases = new ArrayList<>();
        StringBuilder code = new StringBuilder();
        String section = null, bug = null;

        for(int i = 0; i < lines.size(); i++)
        {
            String raw = lines.get(i);
            String s = raw.trim();
            boolean expect = s.startsWith(";=>"), error = s.startsWith(";error:");

            if(expect || error)
            {
                if(code.toString().trim().isEmpty())
                    throw new IllegalArgumentException(file + ":" + (i + 1)
                        + ": expectation with no code before it");
                Case c = new Case();
                c.line = i + 1;
                c.section = section;
                c.code = code.toString();
                c.bug = bug;
                c.wantError = error;
                c.expected = s.substring(error ? 7 : 3).trim();
                cases.add(c);
                code.setLength(0);
                bug = null;
            }
            else if(s.startsWith(";bug:"))
                bug = s.substring(5).trim();
            else if(s.startsWith(";;"))
            {
                if(code.toString().trim().isEmpty()) section = s.replaceFirst("^;+", "").trim();
            }
            else if(!s.isEmpty() && !s.startsWith(";"))
                code.append(raw).append("\n");
        }
        if(!code.toString().trim().isEmpty())
            throw new IllegalArgumentException(file + ": code at the end with no expectation after it");
        return cases;
    }


    static String indent(String text, String prefix)
    {
        StringBuilder sb = new StringBuilder();
        for(String l : text.split("\n")) if(!l.trim().isEmpty()) sb.append(prefix).append(l).append("\n");
        return sb.toString();
    }
}
