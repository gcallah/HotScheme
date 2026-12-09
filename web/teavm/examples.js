// Example programs for the HotScheme browser REPL.
// Each one runs as written; `expect` is the last line it prints, checked by
// web/teavm/test-examples.js.
globalThis.HOTSCHEME_EXAMPLES = [
  // ------------------------------------------------------------ numbers
  {
    title: 'Fibonacci, two ways', tag: 'Numbers',
    blurb: 'Tree recursion is short but slow; a do loop carrying two numbers is fast.',
    code: `(define fib (lambda (n)
  (if (< n 2)
      n
      (+ (fib (- n 1)) (fib (- n 2))))))

(define fast-fib (lambda (n)
  (do ((i 0 (+ i 1))
       (a 0 b)
       (b 1 (+ a b)))
      ((> i (- n 1)) a))))

(fib 15)
(fast-fib 50)`,
    expect: '12586269025'
  },
  {
    title: 'Greatest common divisor', tag: 'Numbers',
    blurb: "Euclid's algorithm, using subtraction: the gcd doesn't change when you take the smaller number from the larger.",
    code: `(define gcd (lambda (a b)
  (cond ((< a b) (gcd b a))
        ((< b 1) a)
        (else (gcd (- a b) b)))))

(gcd 1071 462)`,
    expect: '21'
  },
  {
    title: 'Fast powers', tag: 'Numbers',
    blurb: 'Square the half power when the exponent is even: 2⁴⁰ takes a handful of steps instead of forty.',
    code: `(define even? (lambda (n) (integer? (/ n 2))))
(define square (lambda (x) (* x x)))

(define power (lambda (b e)
  (cond ((< e 1) 1)
        ((even? e) (square (power b (/ e 2))))
        (else (* b (power b (- e 1)))))))

(power 2 40)`,
    expect: '1099511627776'
  },
  {
    title: 'Primes below 60', tag: 'Numbers',
    blurb: 'Build a range, then keep the numbers with no divisors: filter does the work.',
    code: `(define range (lambda (a b)
  (if (> a b) '() (cons a (range (+ a 1) b)))))

(define filter (lambda (keep? lst)
  (cond ((null? lst) '())
        ((keep? (car lst)) (cons (car lst) (filter keep? (cdr lst))))
        (else (filter keep? (cdr lst))))))

(define divides? (lambda (d n) (integer? (/ n d))))

(define prime? (lambda (n)
  (null? (filter (lambda (d) (divides? d n))
                 (range 2 (- n 1))))))

(filter prime? (range 2 60))`,
    expect: '( 2 3 5 7 11 13 17 19 23 29 31 37 41 43 47 53 59 )'
  },
  {
    title: 'Collatz sequence', tag: 'Numbers',
    blurb: 'Halve even numbers, triple-and-add-one odd ones. Nobody has proved it always reaches 1.',
    code: `(define even? (lambda (n) (integer? (/ n 2))))

(define collatz (lambda (n)
  (cond ((< n 2) '(1))
        ((even? n) (cons n (collatz (/ n 2))))
        (else (cons n (collatz (+ (* 3 n) 1)))))))

(collatz 6)
(length (collatz 27))`,
    expect: '112'
  },

  // ------------------------------------------------------------ lists
  {
    title: 'Biggest in a list', tag: 'Lists',
    blurb: 'Compare the first item with the biggest of the rest. let names the recursive result.',
    code: `(define biggest (lambda (lst)
  (if (null? (cdr lst))
      (car lst)
      (let ((rest-max (biggest (cdr lst))))
        (if (> (car lst) rest-max) (car lst) rest-max)))))

(biggest '(3 41 7 19 26))`,
    expect: '41'
  },
  {
    title: 'Insertion sort', tag: 'Lists',
    blurb: 'Sort the rest of the list, then slot the first item into place.',
    code: `(define insert (lambda (x sorted)
  (cond ((null? sorted) (cons x '()))
        ((< x (car sorted)) (cons x sorted))
        (else (cons (car sorted) (insert x (cdr sorted)))))))

(define insertion-sort (lambda (lst)
  (if (null? lst)
      '()
      (insert (car lst) (insertion-sort (cdr lst))))))

(insertion-sort '(31 4 15 9 26 5 3))`,
    expect: '( 3 4 5 9 15 26 31 )'
  },
  {
    title: 'Quicksort', tag: 'Lists',
    blurb: 'Pick a pivot, sort the smaller and larger items separately, and append the pieces.',
    code: `(define filter (lambda (keep? lst)
  (cond ((null? lst) '())
        ((keep? (car lst)) (cons (car lst) (filter keep? (cdr lst))))
        (else (filter keep? (cdr lst))))))

(define quicksort (lambda (lst)
  (if (null? lst)
      '()
      (let ((pivot (car lst)) (rest (cdr lst)))
        (append (quicksort (filter (lambda (x) (< x pivot)) rest))
                (cons pivot
                      (quicksort (filter (lambda (x) (> x pivot)) rest))))))))

(quicksort '(33 4 15 8 42 16 23))`,
    expect: '( 4 8 15 16 23 33 42 )'
  },
  {
    title: 'Flatten a tree', tag: 'Lists',
    blurb: 'A nested list is a tree. Flatten the car and the cdr, then append them.',
    code: `(define flatten (lambda (x)
  (cond ((null? x) '())
        ((list? x) (append (flatten (car x)) (flatten (cdr x))))
        (else (cons x '())))))

(flatten '(1 (2 (3 4)) ((5)) 6))`,
    expect: '( 1 2 3 4 5 6 )'
  },
  {
    title: 'Phone book', tag: 'Lists',
    blurb: 'An association list pairs keys with values; lookup walks it until the key matches.',
    code: `(define phone-book
  '((alice 5551234) (bob 5559876) (carol 5550000)))

(define lookup (lambda (key alist)
  (cond ((null? alist) #f)
        ((equal? key (caar alist)) (cadr (car alist)))
        (else (lookup key (cdr alist))))))

(lookup 'bob phone-book)`,
    expect: '5559876'
  },

  // ------------------------------------------------------------ higher-order
  {
    title: 'Fold', tag: 'Higher-order',
    blurb: 'One procedure, many uses: fold combines a list into a single value with any operator.',
    code: `(define fold (lambda (f acc lst)
  (if (null? lst)
      acc
      (fold f (f acc (car lst)) (cdr lst)))))

(fold + 0 '(1 2 3 4 5))
(fold * 1 '(1 2 3 4 5))`,
    expect: '120'
  },
  {
    title: 'Making adders', tag: 'Higher-order',
    blurb: 'A procedure that returns procedures. Each adder remembers its own n.',
    code: `(define adder (lambda (n)
  (lambda (x) (+ x n))))

(define add10 (adder 10))
(define add100 (adder 100))

(add10 5)
(map add100 '(1 2 3))`,
    expect: '( 101 102 103 )'
  },
  {
    title: 'Repeat a procedure', tag: 'Higher-order',
    blurb: 'Compose a procedure with itself n times. Doubling ten times turns 1 into 1024.',
    code: `(define compose (lambda (f g)
  (lambda (x) (f (g x)))))

(define repeated (lambda (f n)
  (if (< n 1)
      (lambda (x) x)
      (compose f (repeated f (- n 1))))))

(define double (lambda (x) (* 2 x)))

((repeated double 10) 1)`,
    expect: '1024'
  },
  {
    title: 'Derivatives', tag: 'Higher-order',
    blurb: 'deriv takes a function and returns its (approximate) derivative, another function.',
    code: `(define dx 0.00001)

(define deriv (lambda (f)
  (lambda (x) (/ (- (f (+ x dx)) (f x)) dx))))

(define cube (lambda (x) (* x x x)))

((deriv cube) 5)`,
    expect: /^75\.000/
  },

  // ------------------------------------------------------------ state
  {
    title: 'Bank account', tag: 'State',
    blurb: 'An object made from a closure: the balance is private, and messages change it.',
    code: `(define make-account (lambda (balance)
  (lambda (op amount)
    (cond ((equal? op 'deposit)
           (begin (set! balance (+ balance amount)) balance))
          ((equal? op 'withdraw)
           (if (> amount balance)
               'insufficient-funds
               (begin (set! balance (- balance amount)) balance)))
          (else 'unknown-operation)))))

(define account (make-account 100))
(account 'deposit 50)
(account 'withdraw 30)
(account 'withdraw 500)`,
    expect: 'insufficient-funds'
  },
  {
    title: 'Running average', tag: 'State',
    blurb: 'Each averager keeps its own total and count between calls.',
    code: `(define make-averager (lambda ()
  (let ((total 0) (count 0))
    (lambda (x)
      (begin (set! total (+ total x))
             (set! count (+ count 1))
             (/ total count))))))

(define avg (make-averager))
(avg 10)
(avg 20)
(avg 60)`,
    expect: '30'
  },

  // ------------------------------------------------------------ text & data
  {
    title: 'Palindromes', tag: 'Text & data',
    blurb: 'A word is a palindrome if its list of characters equals its reverse.',
    code: `(define palindrome? (lambda (s)
  (equal? (string->list s) (reverse (string->list s)))))

(palindrome? "racecar")
(palindrome? "scheme")`,
    expect: '#f'
  },
  {
    title: 'Vectors', tag: 'Text & data',
    blurb: 'Vectors have numbered slots you can read and overwrite in place.',
    code: `(define v #(10 20 30 40))

(vector-ref v 2)
(vector-set! v 2 99)
(vector-length v)
(vector-ref v 2)`,
    expect: '99'
  },

  // ------------------------------------------------------------ classics
  {
    title: 'Towers of Hanoi', tag: 'Classics',
    blurb: 'Move n−1 discs out of the way, move the big one, move n−1 back on top. Here are the moves for 3 discs.',
    code: `(define hanoi (lambda (n from to via)
  (if (< n 1)
      '()
      (append (hanoi (- n 1) from via to)
              (cons (cons from (cons to '()))
                    (hanoi (- n 1) via to from))))))

(hanoi 3 'a 'c 'b)`,
    expect: '( ( a c ) ( a b ) ( c b ) ( a c ) ( b a ) ( b c ) ( a c ) )'
  },
  {
    title: 'Even and odd, together', tag: 'Classics',
    blurb: 'letrec lets two local procedures call each other.',
    code: `(letrec ((my-even? (lambda (n) (if (< n 1) #t (my-odd? (- n 1)))))
         (my-odd?  (lambda (n) (if (< n 1) #f (my-even? (- n 1))))))
  (my-even? 100))`,
    expect: '#t'
  },
  {
    title: 'Ackermann function', tag: 'Classics',
    blurb: 'A famous function that grows faster than any loop-based one. Keep the inputs small!',
    code: `(define ack (lambda (m n)
  (cond ((< m 1) (+ n 1))
        ((< n 1) (ack (- m 1) 1))
        (else (ack (- m 1) (ack m (- n 1)))))))

(ack 2 3)`,
    expect: '9'
  }
];
if (typeof module === 'object') module.exports = globalThis.HOTSCHEME_EXAMPLES;
